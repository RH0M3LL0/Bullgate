import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { buildQuote, QuoteError } from "@/lib/pricing";
import { quoteInput } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, "quote", 20, 60_000);
  if (limited) return limited;

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = quoteInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }
  const { token, cryptoAmount, walletAddress } = parsed.data;

  try {
    const q = await buildQuote(token, cryptoAmount);
    const expiresAt = new Date(Date.now() + q.ttlSeconds * 1000);

    const { data, error } = await supabaseAdmin()
      .from("quotes")
      .insert({
        user_id: user.id,
        token,
        fiat_amount: q.fiatAmount,
        crypto_amount: q.cryptoAmount,
        exchange_rate: q.exchangeRate,
        markup_percent: q.markupPercent,
        network_fee_ngn: q.networkFeeNgn,
        wallet_address: walletAddress,
        expires_at: expiresAt.toISOString(),
      })
      .select("id")
      .single();
    if (error) throw error;

    return NextResponse.json({
      quoteId: data.id,
      token,
      fiatAmount: q.fiatAmount,
      cryptoAmount: q.cryptoAmount,
      gasFeePercent: q.gasFeePercent,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (e) {
    if (e instanceof QuoteError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[quote]", e);
    return NextResponse.json({ error: "Pricing unavailable, try again shortly" }, { status: 503 });
  }
}
