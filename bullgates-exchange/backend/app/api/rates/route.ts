import { NextRequest, NextResponse } from "next/server";
import { getSpotPrices, getSetting } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";

/** Indicative rates for the calculator (fiat per token, markup included). The locked quote is what you pay. */
export async function GET(req: NextRequest) {
  const limited = rateLimit(req, "rates", 60, 60_000);
  if (limited) return limited;
  try {
    const [prices, markup] = await Promise.all([getSpotPrices(), getSetting<number>("markup_percent", 2.5)]);
    const rates = Object.fromEntries(
      Object.entries(prices).map(([k, v]) => [k, Math.round(v * (1 + Number(markup) / 100) * 100) / 100])
    );
    return NextResponse.json({ rates });
  } catch {
    return NextResponse.json({ error: "Rates unavailable" }, { status: 503 });
  }
}
