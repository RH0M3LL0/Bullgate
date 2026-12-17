import { supabaseAdmin } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

export const TOKENS = {
  USDT: { coingeckoId: "tether", decimals: 6 },
  USDC: { coingeckoId: "usd-coin", decimals: 6 },
  ETH: { coingeckoId: "ethereum", decimals: 18 },
} as const;
export type TokenSymbol = keyof typeof TOKENS;

const PRICE_TTL_MS = 30_000; // fresh window
const STALE_MAX_MS = 5 * 60_000; // never serve anything older than this

type PriceMap = Record<string, number>;
let cache: { prices: PriceMap; at: number } | null = null;
let inflight: Promise<PriceMap> | null = null;

async function fetchPrices(): Promise<PriceMap> {
  const e = env();
  const ids = Object.values(TOKENS).map((t) => t.coingeckoId).join(",");
  const cur = e.FIAT_CURRENCY.toLowerCase();
  const base = e.COINGECKO_API_KEY
    ? "https://pro-api.coingecko.com/api/v3"
    : "https://api.coingecko.com/api/v3";
  const res = await fetch(`${base}/simple/price?ids=${ids}&vs_currencies=${cur}`, {
    headers: e.COINGECKO_API_KEY ? { "x-cg-pro-api-key": e.COINGECKO_API_KEY } : {},
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  const json = (await res.json()) as Record<string, Record<string, number>>;

  const out: PriceMap = {};
  for (const [sym, t] of Object.entries(TOKENS)) {
    const p = json[t.coingeckoId]?.[cur];
    if (typeof p === "number" && p > 0) out[sym] = p;
  }
  return out;
}

/** Cached spot prices (fiat per 1 token). Deduplicates concurrent refreshes and falls back to stale data on upstream errors. */
export async function getSpotPrices(): Promise<PriceMap> {
  const now = Date.now();
  if (cache && now - cache.at < PRICE_TTL_MS) return cache.prices;

  if (!inflight) {
    inflight = fetchPrices()
      .then((p) => {
        cache = { prices: p, at: Date.now() };
        return p;
      })
      .finally(() => {
        inflight = null;
      });
  }
  try {
    return await inflight;
  } catch (err) {
    if (cache && Date.now() - cache.at < STALE_MAX_MS) return cache.prices;
    throw err;
  }
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const { data } = await supabaseAdmin().from("settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? fallback;
}

/** A problem the customer can fix (shown to them as-is). */
export class QuoteError extends Error {}

export type Quote = {
  token: TokenSymbol;
  cryptoAmount: string; // what the customer receives
  fiatAmount: number; // final total the customer pays (whole naira, all costs and margin included)
  exchangeRate: number; // internal record: spot * (1 + markup)
  markupPercent: number;
  networkFeeNgn: number; // internal record of the gas fee; included in fiatAmount
  gasFeePercent: number; // the only fee figure shown to the customer
  ttlSeconds: number;
};

/** Customer enters the coins they want. Total = coins at spot, plus margin, plus the gas fee percentage. Rounded up to whole naira. */
export async function buildQuote(token: TokenSymbol, rawAmount: number): Promise<Quote> {
  const [prices, markupPercent, ttlSeconds, gasFee, minSwap] = await Promise.all([
    getSpotPrices(),
    getSetting<number>("markup_percent", 2.5),
    getSetting<number>("quote_ttl_seconds", 120),
    getSetting<number>("gas_fee_percent", 1.5),
    getSetting<number>("min_swap_ngn", 0),
  ]);
  const spot = prices[token];
  if (!spot) throw new Error(`No price available for ${token}`);

  const dp = Math.min(TOKENS[token].decimals, token === "ETH" ? 6 : 2);
  const factor = 10 ** dp;
  const coins = Math.floor(rawAmount * factor) / factor;
  if (!(coins > 0)) throw new QuoteError("Enter an amount");

  const coinValue = coins * spot;
  if (coinValue < Number(minSwap)) {
    throw new QuoteError("That amount is below the minimum swap");
  }
  const gasFeePercent = Math.max(0, Number(gasFee) || 0);
  const markup = Number(markupPercent);
  const beforeGas = coinValue * (1 + markup / 100);
  const fiatAmount = Math.ceil(beforeGas * (1 + gasFeePercent / 100));
  const networkFeeNgn = Math.round((fiatAmount - beforeGas) * 100) / 100;
  if (fiatAmount > 5_000_000) throw new QuoteError("That amount is above the maximum for one swap");

  return {
    token,
    cryptoAmount: coins.toFixed(dp),
    fiatAmount,
    exchangeRate: Math.round(spot * (1 + markup / 100) * 1e6) / 1e6,
    markupPercent: markup,
    networkFeeNgn,
    gasFeePercent,
    ttlSeconds: Number(ttlSeconds),
  };
}
