"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cradle } from "@/components/cradle";

const TOKENS = ["USDT", "USDC", "ETH"] as const;
type Token = (typeof TOKENS)[number];
type Quote = { quoteId: string; cryptoAmount: string; fiatAmount: number; gasFeePercent: number; expiresAt: string; token: Token };
type Total = { fiatAmount: number; gasFeePercent: number };

const ngn = (n: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);

export function SwapCard() {
  const [token, setToken] = useState<Token>("USDT");
  const [amount, setAmount] = useState("");
  const [wallet, setWallet] = useState("");
  const [total, setTotal] = useState<Total | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numeric = Number(amount);

  // Live total: the server does all the maths and returns only the fee and the final amount.
  useEffect(() => {
    setTotal(null);
    setHint(null);
    if (!numeric || numeric <= 0) return;
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/quote/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, cryptoAmount: numeric }),
        });
        const json = await res.json().catch(() => ({}));
        if (!alive) return;
        if (res.ok) setTotal({ fiatAmount: json.fiatAmount, gasFeePercent: json.gasFeePercent });
        else setHint(typeof json.error === "string" ? json.error : null);
      } catch {
        /* keep quiet; the button still works */
      }
    }, 400);
    return () => { alive = false; clearTimeout(t); };
  }, [token, numeric]);

  // Countdown for the locked quote
  useEffect(() => {
    if (!quote) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((new Date(quote.expiresAt).getTime() - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [quote]);

  const expired = !!quote && left === 0;
  const unit = token === "ETH" ? "ETH" : token;

  async function getQuote() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, cryptoAmount: numeric, walletAddress: wallet.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const e = json.error;
        setError(typeof e === "string" ? e : e ? Object.values(e).flat().join(" ") : "Could not get a quote");
      } else {
        setQuote(json);
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    if (!quote) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quoteId: quote.quoteId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not start payment");
        setBusy(false);
        return;
      }
      window.location.href = json.authorizationUrl;
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="card mx-auto w-full max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Buy crypto</h1>

      <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Token">
        {TOKENS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={token === t}
            onClick={() => { setToken(t); setQuote(null); }}
            className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
              token === t ? "border-brand bg-brand text-white" : "border-line hover:border-brand"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <label className="block">
        <span className="mb-1 block text-sm text-muted">Amount you want ({unit})</span>
        <input
          className="input text-lg"
          inputMode="decimal"
          placeholder={token === "ETH" ? "0.01" : "10"}
          value={amount}
          onChange={(e) => { setAmount(e.target.value.replace(/[^0-9.]/g, "")); setQuote(null); }}
        />
      </label>

      <div className="rounded-xl bg-brand-soft px-4 py-3 text-sm">
        <div className="flex justify-between"><span className="text-muted">Gas fee</span>
          <span>{total ? `${total.gasFeePercent}%` : "—"}</span></div>
        <div className="mt-1 flex justify-between"><span className="text-muted">You pay</span>
          <span className="font-semibold">{total ? ngn(total.fiatAmount) : "—"}</span></div>
      </div>
      {hint && !error && <p className="text-sm text-muted">{hint}</p>}

      <label className="block">
        <span className="mb-1 block text-sm text-muted">Your wallet address (Ethereum network)</span>
        <input className="input font-mono text-sm" placeholder="0x…" value={wallet} onChange={(e) => { setWallet(e.target.value); setQuote(null); }} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      </label>

      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

      <AnimatePresence mode="wait">
        {!quote || expired ? (
          <motion.div key="quote" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {expired && <p className="mb-2 text-sm text-muted">Your price expired. Get a fresh one.</p>}
            <button className="btn-primary w-full" disabled={busy || !total || !wallet} aria-busy={busy} onClick={getQuote}>
              {busy ? <Cradle label="Locking your price" /> : "Lock my price"}
            </button>
          </motion.div>
        ) : (
          <motion.div key="pay" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
            <div className="rounded-xl border border-brand/40 p-4 text-sm">
              <div className="flex justify-between"><span className="text-muted">You receive</span><span className="font-semibold">{quote.cryptoAmount} {quote.token}</span></div>
              <div className="mt-1 flex justify-between"><span className="text-muted">Gas fee</span><span>{`${quote.gasFeePercent}%`}</span></div>
              <div className="mt-1 flex justify-between"><span className="text-muted">Price held for</span><span className="tabular-nums">{left}s</span></div>
            </div>
            <button className="btn-primary w-full" disabled={busy} aria-busy={busy} onClick={pay}>
              {busy ? <Cradle label="Redirecting to payment" /> : `Pay ${ngn(quote.fiatAmount)}`}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <p className="text-center text-xs text-muted">Double-check your address. Crypto transfers can't be reversed.</p>
    </div>
  );
}
