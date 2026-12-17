import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { buildQuote, QuoteError } from "@/lib/pricing";
import { estimateInput } from "@/lib/validation";

/** Live total while the customer types. Nothing is saved. Only the gas fee percentage and the final amount are returned. */
export async function POST(req: NextRequest) {
  const limited = rateLimit(req, "estimate", 40, 60_000);
  if (limited) return limited;
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = estimateInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid amount" }, { status: 400 });

  try {
    const q = await buildQuote(parsed.data.token, parsed.data.cryptoAmount);
    return NextResponse.json({ cryptoAmount: q.cryptoAmount, gasFeePercent: q.gasFeePercent, fiatAmount: q.fiatAmount });
  } catch (e) {
    if (e instanceof QuoteError) return NextResponse.json({ error: e.message }, { status: 400 });
    return NextResponse.json({ error: "Pricing unavailable, try again shortly" }, { status: 503 });
  }
}
