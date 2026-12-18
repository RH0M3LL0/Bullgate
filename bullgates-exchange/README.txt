Bullgates Exchange
==================
Run the site from the site/ folder only (any static host, or `npx serve site`). Never serve or upload backend/.env.

WHAT IS LIVE
- site/            the app. app.js = design, auth.js = Supabase sign-in and data, live.js = rates, swap, payment, profile, reports, alerts, leads.
- supabase/functions/api/index.ts   the server (already deployed to project rhxfogdralaarvsxwuhy as function "api").
    GET  /rates, /history        live Naira prices from CoinGecko (markup included), real 30-day history
    POST /quote                  locks a rate (checks limits, profile, network, address)
    POST /checkout               starts a Paystack payment
    POST /verify                 checks a payment with Paystack when the customer returns
    POST /webhook/paystack       Paystack tells us a payment succeeded (signature checked)
    POST /jobs/run               sends queued crypto payouts (runs every minute by cron)
- Database: tables, RLS, limits, refunds, notifications and referrals were already in Supabase. Added: price_cache, price_ticks, gas_fee_percent setting, my_referral_stats().
- Cron (pg_cron): refreshes rates every 5 min (also fires rate alerts) and retries payouts every minute.

SECRETS (Supabase > Edge Functions > Secrets; never put these in site/)
  PAYSTACK_SECRET_KEY, RPC_URL, HOT_WALLET_PRIVATE_KEY      required for payment and payout
  USDT_CONTRACT, USDC_CONTRACT                              must be token addresses ON THE SAME CHAIN as RPC_URL
  COINGECKO_API_KEY (optional), CHAIN_ID (default 11155111), CONFIRMATIONS (default 1), MAX_GAS_PRICE_GWEI (default 80)

PAYSTACK: Settings > API Keys & Webhooks > Webhook URL:
  https://rhxfogdralaarvsxwuhy.supabase.co/functions/v1/api/webhook/paystack

NOT WIRED YET: admin screens (#alogin and the admin pages still show sample data), email sending, push notifications,
identity (KYC) submission, Tron and BNB payouts, legal-page editing.

backend/ is the original Next.js draft. It is superseded by supabase/functions/api and kept only for reference.

STAFF / ADMIN
- Staff sign in at the site's "Staff sign in" page (admin.js). Access = email listed in the admins table + Supabase two-step login (authenticator app). First sign-in asks you to set it up.
- Change the starter password after first sign-in (Settings > Your sign-in).
- Admin pages read real data only: orders, customers, reports, leads, settings, hot-wallet balances.
- Refund and wallet balance use the edge function routes /admin/refund and /admin/wallet.
- To deploy: upload the whole site/ folder (index.html, app.js, auth.js, live.js, admin.js, manifest.webmanifest, sw.js) to Vercel with root = site.
