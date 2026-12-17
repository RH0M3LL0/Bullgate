import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { getUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { checkoutInput } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { env } from "@/lib/env";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, "checkout", 10, 60_000);
  if (limited) return limited;

  const user = await getUser();
  if (!user || !user.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = checkoutInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const sb = supabaseAdmin();

  // Atomically claim the quote: must belong to user, unused, and unexpired.
  const { data: quote } = await sb
    .from("quotes")
    .update({ used: true })
    .eq("id", parsed.data.quoteId)
    .eq("user_id", user.id)
    .eq("used", false)
    .gt("expires_at", new Date().toISOString())
    .select("*")
    .maybeSingle();

  if (!quote) {
    return NextResponse.json({ error: "Quote expired or already used. Request a new quote." }, { status: 409 });
  }

  const reference = `sx_${randomBytes(12).toString("hex")}`;
  const { data: tx, error: txErr } = await sb
    .from("transactions")
    .insert({
      user_id: user.id,
      quote_id: quote.id,
      fiat_amount: quote.fiat_amount,
      crypto_amount: quote.crypto_amount,
      token: quote.token,
      exchange_rate: quote.exchange_rate,
      network_fee_ngn: quote.network_fee_ngn,
      wallet_address: quote.wallet_address,
      paystack_reference: reference,
      status: "pending",
    })
    .select("id")
    .single();
  if (txErr) {
    console.error("[checkout] insert tx", txErr);
    return NextResponse.json({ error: "Could not start checkout" }, { status: 500 });
  }

  const e = env();
  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${e.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: user.email,
      amount: Math.round(Number(quote.fiat_amount) * 100), // kobo
      currency: "NGN",
      reference,
      callback_url: e.APP_URL ? `${e.APP_URL}/history` : undefined,
      metadata: { transaction_id: tx.id, token: quote.token },
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);

  const json = res ? await res.json().catch(() => null) : null;
  if (!res?.ok || !json?.status) {
    await sb
      .from("transactions")
      .update({ status: "failed", failure_reason: "paystack_initialize_failed" })
      .eq("id", tx.id);
    await audit({
      actorId: user.id,
      actorType: "user",
      category: "payment",
      action: "paystack_initialize_failed",
      metadata: { transaction_id: tx.id },
    });
    return NextResponse.json({ error: "Payment provider unavailable" }, { status: 502 });
  }

  return NextResponse.json({
    transactionId: tx.id,
    reference,
    authorizationUrl: json.data.authorization_url,
  });
}
