// Bullgates Exchange API (Supabase Edge Function, Deno).
// Routes (all under /functions/v1/api):
//   GET  /rates                public. Live Naira prices (markup included) and service status.
//   POST /quote                signed-in. Locks a quote for a Naira amount.
//   POST /checkout             signed-in. Starts a Paystack payment for a quote.
//   POST /verify               signed-in. Asks Paystack if a payment went through (webhook backup).
//   POST /webhook/paystack     Paystack only (HMAC-SHA512 signed). Marks the swap paid and queues the payout.
//   POST /jobs/run             public and safe. Sends queued payouts (idempotent, row-locked).
import { createClient } from "npm:@supabase/supabase-js@2";
import { ethers } from "npm:ethers@6";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

type Tok = "USDT" | "USDC" | "ETH";
const TOKENS: Record<Tok, { cg: string; dec: number; dp: number }> = {
  USDT: { cg: "tether", dec: 6, dp: 4 },
  USDC: { cg: "usd-coin", dec: 6, dp: 4 },
  ETH: { cg: "ethereum", dec: 18, dp: 6 },
};
const isTok = (t: unknown): t is Tok => typeof t === "string" && t in TOKENS;

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type, apikey, x-client-info",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });
class HttpError extends Error {
  constructor(public status: number, msg: string, public code?: string) { super(msg); }
}
const later = (p: Promise<unknown>) => {
  const safe = p.catch((e) => console.error("[background]", e));
  try { EdgeRuntime?.waitUntil(safe); } catch { /* not available locally */ }
};

async function authUser(req: Request) {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!t) throw new HttpError(401, "Log in to continue");
  const { data, error } = await db.auth.getUser(t);
  if (error || !data.user) throw new HttpError(401, "Your session ended. Log in again.");
  return data.user;
}

async function audit(category: string, action: string, metadata: Record<string, unknown>, actor?: string, type = "system") {
  await db.from("audit_logs").insert({ actor_id: actor ?? null, actor_type: type, category, action, metadata });
}

/* ---------------- settings ---------------- */
async function settings() {
  const { data } = await db.from("settings").select("key, value");
  const m = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  return {
    markup: Number(m.markup_percent ?? 2.5),
    ttl: Number(m.quote_ttl_seconds ?? 120),
    gas: Math.max(0, Number(m.gas_fee_percent ?? 1.5)),
    minSwap: Number(m.min_swap_ngn ?? 0),
    rate: (m.rate ?? { mode: "auto", manual: 1600 }) as { mode: string; manual: number; updated_at?: string | null },
    limits: (m.limits ?? {}) as Record<string, { per_swap: number; daily: number }>,
    referralReward: Number(m.referral_reward_ngn ?? 0),
  };
}

/* ---------------- prices ---------------- */
type Spot = Record<Tok, { ngn: number; usd: number | null; ch: number; at: number }>;
const FRESH_MS = 30_000, STALE_MS = 5 * 60_000;

async function cgGet(path: string): Promise<any> {
  const key = Deno.env.get("COINGECKO_API_KEY");
  const tries: [string, Record<string, string>][] = [];
  if (key) {
    tries.push([`https://api.coingecko.com/api/v3/${path}`, { "x-cg-demo-api-key": key }]);
    tries.push([`https://pro-api.coingecko.com/api/v3/${path}`, { "x-cg-pro-api-key": key }]);
  }
  tries.push([`https://api.coingecko.com/api/v3/${path}`, {}]);
  let last = "";
  for (const [url, headers] of tries) {
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
      if (r.ok) return await r.json();
      last = `CoinGecko ${r.status}`;
    } catch (e) { last = String(e); }
  }
  throw new Error(last || "CoinGecko unavailable");
}
const cgFetch = (): Promise<Record<string, Record<string, number>>> =>
  cgGet(`simple/price?ids=${Object.values(TOKENS).map((t) => t.cg).join(",")}&vs_currencies=ngn,usd&include_24hr_change=true`);

/** One-time backfill so charts show real history from day one. */
async function seedHistory(t: Tok) {
  const { count } = await db.from("price_ticks").select("id", { count: "exact", head: true }).eq("token", t);
  if ((count ?? 0) >= 20) return;
  const j = await cgGet(`coins/${TOKENS[t].cg}/market_chart?vs_currency=ngn&days=30`);
  const rows = (j.prices as [number, number][]).filter(([, p]) => p > 0).map(([ms, p]) => ({ token: t, ngn: p, at: new Date(ms).toISOString() }));
  for (let i = 0; i < rows.length; i += 400) await db.from("price_ticks").insert(rows.slice(i, i + 400));
}

async function spotPrices(): Promise<Spot> {
  const { data: rows } = await db.from("price_cache").select("*");
  const cached = Object.fromEntries((rows ?? []).map((r) => [r.token, r]));
  const now = Date.now();
  const ageOf = (t: Tok) => (cached[t] ? now - new Date(cached[t].updated_at).getTime() : Infinity);
  const stale = (Object.keys(TOKENS) as Tok[]).some((t) => ageOf(t) > FRESH_MS);
  let fresh: Record<string, Record<string, number>> | null = null;
  if (stale) {
    try { fresh = await cgFetch(); } catch (e) { console.error("[prices]", e); }
  }
  const out = {} as Spot;
  for (const t of Object.keys(TOKENS) as Tok[]) {
    const f = fresh?.[TOKENS[t].cg];
    if (f && f.ngn > 0) {
      out[t] = { ngn: f.ngn, usd: f.usd ?? null, ch: f.ngn_24h_change ?? 0, at: now };
    } else if (cached[t] && ageOf(t) < STALE_MS) {
      out[t] = { ngn: Number(cached[t].ngn), usd: cached[t].usd == null ? null : Number(cached[t].usd), ch: Number(cached[t].change_24h), at: new Date(cached[t].updated_at).getTime() };
    } else {
      throw new HttpError(503, "Rates are updating. Try again in a minute.", "rates_stale");
    }
  }
  if (fresh) later(persistPrices(out));
  return out;
}

async function persistPrices(s: Spot) {
  const iso = new Date().toISOString();
  const cfg = await settings();
  await db.from("price_cache").upsert(
    (Object.keys(s) as Tok[]).map((t) => ({ token: t, ngn: s[t].ngn, usd: s[t].usd, change_24h: s[t].ch, updated_at: iso })),
    { onConflict: "token" },
  );
  for (const t of Object.keys(s) as Tok[]) {
    try { await seedHistory(t); } catch (e) { console.error("[seed]", t, e); }
    const { data } = await db.from("price_ticks").select("at").eq("token", t).order("at", { ascending: false }).limit(1);
    if (!data?.length || Date.now() - new Date(data[0].at).getTime() > 4 * 60_000) {
      await db.from("price_ticks").insert({ token: t, ngn: s[t].ngn });
    }
    await db.rpc("fire_rate_alerts", { p_token: t, p_rate: Math.round(customerRate(t, s, cfg) * 100) / 100 });
  }
}

/** Naira per 1 coin, markup included. Manual mode pins the dollar rate. */
function customerRate(t: Tok, s: Spot, cfg: Awaited<ReturnType<typeof settings>>) {
  let ngn = s[t].ngn;
  if (cfg.rate.mode === "manual" && Number(cfg.rate.manual) > 0) {
    const m = Number(cfg.rate.manual);
    ngn = t === "ETH" ? (s.ETH.usd ? s.ETH.usd * m : ngn) : m;
  }
  return ngn * (1 + cfg.markup / 100);
}

/* ---------------- routes: rates ---------------- */
async function rates() {
  const [s, cfg, svc] = await Promise.all([spotPrices(), settings(), db.rpc("service_status")]);
  const out: Record<string, unknown> = {};
  for (const t of Object.keys(TOKENS) as Tok[]) {
    out[t] = { rate: Math.round(customerRate(t, s, cfg) * 100) / 100, change24h: Math.round(s[t].ch * 100) / 100 };
  }
  const at = Math.min(...Object.values(s).map((x) => x.at));
  return json({
    rates: out, updatedAt: new Date(at).toISOString(),
    gasFeePercent: cfg.gas, minSwapNgn: cfg.minSwap, ttlSeconds: cfg.ttl,
    limits: cfg.limits, referralRewardNgn: cfg.referralReward,
    service: svc.data ?? { state: "ok", message: "" },
  });
}


/** Real price history, resampled to the chart sizes the app draws (24 / 28 / 30 points). */
async function history() {
  const cfg = await settings(), mk = 1 + cfg.markup / 100;
  const spec: Record<string, [number, number]> = { "1D": [24, 86400_000], "1W": [28, 7 * 86400_000], "1M": [30, 30 * 86400_000] };
  const out: Record<string, Record<string, number[]>> = {};
  for (const t of Object.keys(TOKENS) as Tok[]) {
    const { data } = await db.from("price_ticks").select("ngn, at").eq("token", t)
      .gte("at", new Date(Date.now() - 31 * 86400_000).toISOString()).order("at").limit(5000);
    const pts = (data ?? []).map((r) => [new Date(r.at).getTime(), Number(r.ngn) * mk] as [number, number]);
    out[t] = {};
    for (const [k, [n, span]] of Object.entries(spec)) {
      const now = Date.now(), series: number[] = [];
      let i = 0, last = pts.length ? pts[0][1] : 0;
      for (let b = 0; b < n; b++) {
        const at = now - span + (span * (b + 1)) / n;
        while (i < pts.length && pts[i][0] <= at) last = pts[i++][1];
        series.push(Math.round(last * 100) / 100);
      }
      out[t][k] = series;
    }
  }
  return json({ history: out });
}

/* ---------------- routes: quote ---------------- */
async function quote(req: Request) {
  const user = await authUser(req);
  const b = await req.json().catch(() => null) as Record<string, unknown> | null;
  const token = b?.token, network = String(b?.network ?? "ethereum"), wallet = String(b?.walletAddress ?? "").trim();
  const fiat = Number(b?.fiatAmount);
  if (!isTok(token)) throw new HttpError(400, "Pick a coin");
  if (!(fiat > 0) || !Number.isFinite(fiat) || fiat > 50_000_000) throw new HttpError(400, "Enter an amount in Naira");

  const { data: net } = await db.from("networks").select("*").eq("key", network).maybeSingle();
  if (!net || !net.enabled || !net.tokens.includes(token)) throw new HttpError(400, "That coin is not available on this network");
  if (!new RegExp(net.address_regex).test(wallet)) throw new HttpError(400, `That does not look like a ${net.label} address. ${net.address_hint}`);

  const [s, cfg] = await Promise.all([spotPrices(), settings()]);
  const rate = customerRate(token, s, cfg);
  const dp = TOKENS[token].dp, f = 10 ** dp;
  const coins = Math.floor((fiat / rate) * f) / f;
  if (!(coins > 0)) throw new HttpError(400, "That amount is too small");
  const beforeGas = coins * rate;
  const total = Math.ceil(beforeGas * (1 + cfg.gas / 100));
  const networkFee = Math.round((total - beforeGas) * 100) / 100;

  const { data: lim } = await db.rpc("swap_limit_check", { p_user: user.id, p_amount: total });
  if (lim && lim.ok === false) throw new HttpError(lim.code === "suspended" ? 403 : 400, lim.message, lim.code);

  const expires = new Date(Date.now() + cfg.ttl * 1000);
  const { data, error } = await db.from("quotes").insert({
    user_id: user.id, token, network, fiat_amount: total, crypto_amount: coins.toFixed(dp),
    exchange_rate: Math.round(rate * 1e6) / 1e6, markup_percent: cfg.markup,
    network_fee_ngn: networkFee, wallet_address: wallet, expires_at: expires.toISOString(),
  }).select("id").single();
  if (error) { console.error("[quote]", error); throw new HttpError(500, "Could not lock the rate. Try again."); }
  return json({
    quoteId: data.id, token, network, fiatAmount: total, cryptoAmount: coins.toFixed(dp),
    rate: Math.round(rate * 100) / 100, gasFeePercent: cfg.gas, ttlSeconds: cfg.ttl, expiresAt: expires.toISOString(),
  });
}

/* ---------------- routes: checkout ---------------- */
const PAYSTACK = "https://api.paystack.co";
const psKey = () => {
  const k = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!k) throw new HttpError(503, "Payments are not switched on yet.", "paystack_unconfigured");
  return k;
};

async function checkout(req: Request) {
  const user = await authUser(req);
  if (!user.email) throw new HttpError(400, "Your account needs an email address");
  const b = await req.json().catch(() => null) as Record<string, unknown> | null;
  const quoteId = String(b?.quoteId ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(quoteId)) throw new HttpError(400, "Invalid request");
  const key = psKey();

  // Claim the quote atomically: it must be this user's, unused and unexpired.
  const { data: q } = await db.from("quotes").update({ used: true })
    .eq("id", quoteId).eq("user_id", user.id).eq("used", false).gt("expires_at", new Date().toISOString())
    .select("*").maybeSingle();
  if (!q) throw new HttpError(409, "That rate expired. Lock a new one.", "quote_expired");

  const { data: lim } = await db.rpc("swap_limit_check", { p_user: user.id, p_amount: Number(q.fiat_amount) });
  if (lim && lim.ok === false) throw new HttpError(400, lim.message, lim.code);

  const ref = "bgx_" + [...crypto.getRandomValues(new Uint8Array(10))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const { data: tx, error } = await db.from("transactions").insert({
    user_id: user.id, quote_id: q.id, fiat_amount: q.fiat_amount, crypto_amount: q.crypto_amount, token: q.token,
    exchange_rate: q.exchange_rate, network_fee_ngn: q.network_fee_ngn, wallet_address: q.wallet_address,
    network: q.network, paystack_reference: ref, status: "pending",
  }).select("id").single();
  if (error) { console.error("[checkout]", error); throw new HttpError(500, "Could not start the payment"); }

  let ret: string | undefined;
  try { const u = new URL(String(b?.returnUrl ?? "")); if (/^https?:$/.test(u.protocol)) ret = u.origin + u.pathname; } catch { /* none */ }

  const res = await fetch(`${PAYSTACK}/transaction/initialize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: user.email, amount: Math.round(Number(q.fiat_amount) * 100), currency: "NGN", reference: ref,
      callback_url: ret, metadata: { transaction_id: tx.id, token: q.token },
    }),
    signal: AbortSignal.timeout(12_000),
  }).catch(() => null);
  const j = res ? await res.json().catch(() => null) : null;
  if (!res?.ok || !j?.status) {
    await db.from("transactions").update({ status: "failed", failure_reason: "paystack_initialize_failed" }).eq("id", tx.id);
    await audit("payment", "paystack_initialize_failed", { tx: tx.id, http: res?.status ?? null, message: j?.message ?? null }, user.id, "user");
    throw new HttpError(502, "The payment provider is not responding. Try again.");
  }
  return json({ transactionId: tx.id, reference: ref, authorizationUrl: j.data.authorization_url });
}

/* ---------------- paid: shared by webhook and verify ---------------- */
async function markPaid(reference: string, paidKobo: number, currency: string) {
  const { data: tx } = await db.from("transactions").select("*").eq("paystack_reference", reference).maybeSingle();
  if (!tx) return { ok: false as const, reason: "unknown_reference" };
  if (tx.status !== "pending") return { ok: true as const, status: tx.status as string, already: true };
  if (currency !== "NGN" || paidKobo !== Math.round(Number(tx.fiat_amount) * 100)) {
    await db.from("transactions").update({ status: "failed", failure_reason: "amount_mismatch" }).eq("id", tx.id).eq("status", "pending");
    await audit("payment", "amount_mismatch", { tx: tx.id, paidKobo, currency, expected: Number(tx.fiat_amount) * 100 });
    return { ok: false as const, reason: "amount_mismatch" };
  }
  const { data: moved } = await db.from("transactions").update({ status: "paid" }).eq("id", tx.id).eq("status", "pending").select("id").maybeSingle();
  if (!moved) return { ok: true as const, status: "paid", already: true };
  await db.from("payout_jobs").upsert({ transaction_id: tx.id }, { onConflict: "transaction_id", ignoreDuplicates: true });
  await audit("payment", "payment_confirmed", { tx: tx.id, reference });
  later(runPayouts());
  return { ok: true as const, status: "paid" };
}

async function verify(req: Request) {
  const user = await authUser(req);
  const b = await req.json().catch(() => null) as Record<string, unknown> | null;
  const ref = String(b?.reference ?? "");
  const { data: tx } = await db.from("transactions").select("id,status,user_id").eq("paystack_reference", ref).maybeSingle();
  if (!tx || tx.user_id !== user.id) throw new HttpError(404, "Swap not found");
  if (tx.status !== "pending") return json({ status: tx.status });
  const r = await fetch(`${PAYSTACK}/transaction/verify/${encodeURIComponent(ref)}`, {
    headers: { Authorization: `Bearer ${psKey()}` }, signal: AbortSignal.timeout(12_000),
  }).catch(() => null);
  const j = r ? await r.json().catch(() => null) : null;
  if (j?.data?.status === "success") {
    const out = await markPaid(ref, Number(j.data.amount), String(j.data.currency));
    return json({ status: out.ok ? out.status : "failed" });
  }
  if (j?.data?.status === "failed") {
    await db.from("transactions").update({ status: "failed", failure_reason: "payment_failed" }).eq("id", tx.id).eq("status", "pending");
    return json({ status: "failed" });
  }
  return json({ status: "pending" });
}

async function paystackWebhook(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-paystack-signature") || "";
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(psKey()), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const mac = [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(raw)))].map((x) => x.toString(16).padStart(2, "0")).join("");
  if (mac.length !== sig.length || ![...mac].every((c, i) => c === sig[i])) return json({ error: "bad signature" }, 401);
  const ev = JSON.parse(raw);
  if (ev.event === "charge.success") {
    const d = ev.data;
    await markPaid(String(d.reference), Number(d.amount), String(d.currency));
  }
  return json({ ok: true });
}

/* ---------------- payouts ---------------- */
const ERC20 = ["function transfer(address to, uint256 amount) returns (bool)", "function balanceOf(address) view returns (uint256)"];
class Permanent extends Error {}

async function wallet() {
  const rpc = Deno.env.get("RPC_URL"), pk = Deno.env.get("HOT_WALLET_PRIVATE_KEY");
  if (!rpc || !pk) throw new Error("Payout wallet is not configured");
  const chain = Number(Deno.env.get("CHAIN_ID") ?? 11155111);
  const provider = new ethers.JsonRpcProvider(rpc, chain, { staticNetwork: true });
  const net = await provider.getNetwork();
  if (Number(net.chainId) !== chain) throw new Error("RPC is on the wrong chain");
  return { w: new ethers.Wallet(pk.startsWith("0x") ? pk : "0x" + pk, provider), provider, chain };
}

async function processJob(job: { id: string; transaction_id: string; attempts: number; max_attempts: number }) {
  const { data: tx } = await db.from("transactions").select("*").eq("id", job.transaction_id).single();
  const done = (patch: Record<string, unknown>, status: string, err?: string) =>
    db.from("payout_jobs").update({ status, last_error: err ?? null, ...patch }).eq("id", job.id);
  if (!tx || !["paid", "processing"].includes(tx.status)) { await done({}, "dead", "transaction not payable"); return; }
  const confirmations = Number(Deno.env.get("CONFIRMATIONS") ?? 1);
  try {
    if (tx.network !== "ethereum") throw new Permanent(`Payouts on ${tx.network} are not supported yet`);
    if (!ethers.isAddress(tx.wallet_address)) throw new Permanent("Invalid wallet address");
    const { w, provider } = await wallet();
    let hash: string | null = tx.blockchain_tx_hash;

    if (!hash) {
      const amount = String(tx.crypto_amount);
      let req: ethers.TransactionRequest;
      if (tx.token === "ETH") {
        req = { to: tx.wallet_address, value: ethers.parseEther(amount) };
        if ((await provider.getBalance(w.address)) < (req.value as bigint)) throw new Error("Hot wallet balance too low");
      } else {
        const addr = Deno.env.get(`${tx.token}_CONTRACT`);
        if (!addr || (await provider.getCode(addr)) === "0x") throw new Permanent(`${tx.token} contract ${addr ?? "(unset)"} does not exist on this chain`);
        const c = new ethers.Contract(addr, ERC20, w);
        const v = ethers.parseUnits(amount, TOKENS[tx.token as Tok].dec);
        if ((await c.balanceOf(w.address)) < v) throw new Error(`Hot wallet ${tx.token} balance too low`);
        req = await c.transfer.populateTransaction(tx.wallet_address, v);
      }
      const fee = await provider.getFeeData();
      const cap = ethers.parseUnits(Deno.env.get("MAX_GAS_PRICE_GWEI") ?? "80", "gwei");
      if ((fee.maxFeePerGas ?? fee.gasPrice ?? 0n) > cap) throw new Error("Gas price above the limit, retrying later");
      await db.from("transactions").update({ status: "processing" }).eq("id", tx.id);
      const sent = await w.sendTransaction(req);
      hash = sent.hash;
      await db.from("transactions").update({ blockchain_tx_hash: hash }).eq("id", tx.id);
    }

    const receipt = await provider.waitForTransaction(hash, confirmations, 45_000).catch(() => null);
    if (!receipt) { // still pending: check again soon without burning an attempt
      await done({ attempts: Math.max(0, job.attempts - 1), run_after: new Date(Date.now() + 30_000).toISOString() }, "queued", "waiting for confirmations");
      return;
    }
    if (receipt.status !== 1) throw new Permanent("Transaction reverted on chain");
    await db.from("transactions").update({ status: "completed" }).eq("id", tx.id);
    await done({}, "done");
    await audit("payout", "payout_completed", { tx: tx.id, hash });
  } catch (e) {
    const msg = String((e as Error).message ?? e).slice(0, 400);
    const dead = e instanceof Permanent || job.attempts >= job.max_attempts;
    console.error("[payout]", tx?.id, msg);
    if (dead) {
      await done({}, "dead", msg);
      if (!tx.blockchain_tx_hash) await db.from("transactions").update({ status: "failed", failure_reason: msg }).eq("id", tx.id);
      await audit("payout", "payout_failed", { tx: tx.id, error: msg });
    } else {
      await done({ run_after: new Date(Date.now() + 60_000 * job.attempts).toISOString() }, "queued", msg);
    }
  }
}

async function runPayouts(max = 3) {
  let n = 0;
  for (; n < max; n++) {
    const { data } = await db.rpc("claim_payout_job");
    const job = Array.isArray(data) ? data[0] : data;
    if (!job) break;
    await processJob(job);
  }
  return n;
}


/* ---------------- staff routes (need a signed-in staff account with two-step login) ---------------- */
async function staff(req: Request) {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data } = await db.auth.getUser(t);
  if (!t || !data.user?.email) throw new HttpError(401, "Log in to continue");
  const asUser = createClient(SB_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: `Bearer ${t}` } }, auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: ok } = await asUser.rpc("is_admin");
  if (ok !== true) throw new HttpError(403, "Staff only. Sign in with two-step login.");
  const { data: a } = await db.from("admins").select("id").ilike("email", data.user.email).maybeSingle();
  return { user: data.user, adminId: a?.id as string | undefined };
}

async function adminWallet(req: Request) {
  await staff(req);
  let ctx: Awaited<ReturnType<typeof wallet>>;
  try { ctx = await wallet(); } catch (e) { throw new HttpError(503, (e as Error).message); }
  const { w, provider, chain } = ctx;
  const out: Record<string, unknown> = { address: w.address, chain, eth: ethers.formatEther(await provider.getBalance(w.address)) };
  for (const t of ["USDT", "USDC"] as const) {
    const addr = Deno.env.get(`${t}_CONTRACT`);
    try {
      if (!addr || (await provider.getCode(addr)) === "0x") { out[t] = null; out[`${t}_note`] = "Token contract not found on this chain"; continue; }
      const c = new ethers.Contract(addr, ERC20, provider);
      out[t] = ethers.formatUnits(await c.balanceOf(w.address), TOKENS[t].dec);
    } catch { out[t] = null; out[`${t}_note`] = "Could not read balance"; }
  }
  return json(out);
}

async function adminRefund(req: Request) {
  const { user, adminId } = await staff(req);
  const b = await req.json().catch(() => null) as Record<string, unknown> | null;
  const txId = String(b?.txId ?? ""), reason = String(b?.reason ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(txId)) throw new HttpError(400, "Invalid request");
  if (reason.length < 3) throw new HttpError(400, "Give a reason for the refund");
  const { data: tx } = await db.from("transactions").select("*").eq("id", txId).maybeSingle();
  if (!tx) throw new HttpError(404, "Swap not found");
  const { data: job } = await db.from("payout_jobs").select("status").eq("transaction_id", txId).maybeSingle();
  if (!job) throw new HttpError(400, "This customer never paid, so there is nothing to refund.");
  if (!(tx.status === "failed" || (["paid", "processing"].includes(tx.status) && job.status === "dead")))
    throw new HttpError(400, `A ${tx.status} swap cannot be refunded`);
  if (tx.blockchain_tx_hash && tx.status !== "failed") throw new HttpError(400, "Crypto was already sent for this swap");
  const r = await fetch(`${PAYSTACK}/refund`, {
    method: "POST", headers: { Authorization: `Bearer ${psKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ transaction: tx.paystack_reference, customer_note: reason, merchant_note: reason }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  const j = r ? await r.json().catch(() => null) : null;
  if (!r?.ok || !j?.status) throw new HttpError(502, `Paystack did not accept the refund: ${j?.message ?? "no answer"}`);
  const { error } = await db.rpc("refund_transaction", { p_tx: txId, p_admin: adminId ?? user.id, p_reason: reason, p_reference: String(j.data?.id ?? "") });
  if (error) throw new HttpError(500, "Paystack refunded the money but the swap was not marked refunded. Check it by hand: " + error.message);
  return json({ ok: true });
}

/* ---------------- router ---------------- */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const path = new URL(req.url).pathname.replace(/^.*\/api(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  try {
    if (req.method === "GET" && path === "/rates") return await rates();
    if (req.method === "GET" && path === "/history") return await history();
    if (req.method === "POST" && path === "/quote") return await quote(req);
    if (req.method === "POST" && path === "/checkout") return await checkout(req);
    if (req.method === "POST" && path === "/verify") return await verify(req);
    if (req.method === "POST" && path === "/webhook/paystack") return await paystackWebhook(req);
    if (req.method === "GET" && path === "/admin/wallet") return await adminWallet(req);
    if (req.method === "POST" && path === "/admin/refund") return await adminRefund(req);
    if (path === "/jobs/run") return json({ processed: await runPayouts() });
    if (path === "/" || path === "/health") return json({ ok: true });
    return json({ error: "Not found" }, 404);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status);
    console.error("[api]", e);
    return json({ error: "Something went wrong. Try again." }, 500);
  }
});
