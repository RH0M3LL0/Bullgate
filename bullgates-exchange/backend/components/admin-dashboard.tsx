"use client";
import { useCallback, useEffect, useState } from "react";

type Stats = {
  last24h: { byStatus: Record<string, number>; completedVolumeNgn: number };
  deadPayouts: number;
  hotWallet: { value: { address: string; balances: Record<string, string> }; updated_at: string } | null;
  recent: {
    id: string; fiat_amount: number; crypto_amount: number; token: string; status: string;
    paystack_reference: string; blockchain_tx_hash: string | null; failure_reason: string | null; created_at: string;
  }[];
};
type Log = { id: string; actor_type: string; category: string; action: string; metadata: unknown; created_at: string };

const CATS = ["", "auth", "admin", "pricing", "payout", "payment", "security"] as const;

export function AdminDashboard({ email }: { email: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [cat, setCat] = useState<string>("");
  const [markup, setMarkup] = useState("");
  const [netFee, setNetFee] = useState("");
  const [minSwap, setMinSwap] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    const r = await fetch("/api/admin/stats");
    if (r.status === 401) return (window.location.href = "/admin/login");
    if (r.ok) setStats(await r.json());
  }, []);
  const loadLogs = useCallback(async () => {
    const r = await fetch(`/api/admin/audit${cat ? `?category=${cat}` : ""}`);
    if (r.ok) setLogs((await r.json()).logs);
  }, [cat]);
  const loadSettings = useCallback(async () => {
    const r = await fetch("/api/admin/settings");
    if (r.ok) {
      const s = (await r.json()).settings as { key: string; value: unknown }[];
      setMarkup(String(s.find((x) => x.key === "markup_percent")?.value ?? ""));
      setNetFee(String(s.find((x) => x.key === "gas_fee_percent")?.value ?? ""));
      setMinSwap(String(s.find((x) => x.key === "min_swap_ngn")?.value ?? ""));
    }
  }, []);

  useEffect(() => { loadStats(); loadSettings(); const t = setInterval(loadStats, 15_000); return () => clearInterval(t); }, [loadStats, loadSettings]);
  useEffect(() => { loadLogs(); }, [loadLogs]);

  async function saveMarkup() {
    setMsg(null);
    const r = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markupPercent: Number(markup) }),
    });
    setMsg(r.ok ? "Margin updated. New quotes use it immediately." : "Update failed (must be 0–25).");
    loadLogs();
  }

  async function saveFees() {
    setMsg(null);
    const r = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gasFeePercent: Number(netFee), minSwapNgn: Number(minSwap) }),
    });
    setMsg(r.ok ? "Gas fee and minimum updated. New quotes use them immediately." : "Update failed (check the numbers).");
    loadLogs();
  }

  async function override(id: string, action: "retry" | "mark_failed") {
    const reason = window.prompt(`Reason for "${action === "retry" ? "retry payout" : "mark failed"}" (min 5 chars):`);
    if (!reason) return;
    const r = await fetch(`/api/admin/payouts/${id}/override`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Override applied." : j.error ?? "Override failed");
    loadStats(); loadLogs();
  }

  const bs = stats?.last24h.byStatus ?? {};
  const kpis = [
    ["Completed (24h)", bs.completed ?? 0],
    ["Processing", (bs.paid ?? 0) + (bs.processing ?? 0)],
    ["Failed (24h)", bs.failed ?? 0],
    ["Needs attention", stats?.deadPayouts ?? 0],
  ] as const;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">Signed in as {email}</p>
      {msg && <p role="status" className="rounded-xl bg-brand-soft px-4 py-2 text-sm">{msg}</p>}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map(([label, n]) => (
          <div key={label} className="card !p-4">
            <div className="text-xs text-muted">{label}</div>
            <div className="mt-1 text-2xl font-bold tabular-nums">{n}</div>
          </div>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-3">
          <h2 className="font-semibold">Liquidity (hot wallet)</h2>
          {stats?.hotWallet ? (
            <>
              <ul className="space-y-1 text-sm">
                {Object.entries(stats.hotWallet.value.balances).map(([k, v]) => (
                  <li key={k} className="flex justify-between"><span className="text-muted">{k}</span><span className="tabular-nums">{Number(v).toLocaleString(undefined, { maximumFractionDigits: 6 })}</span></li>
                ))}
              </ul>
              <p className="truncate font-mono text-xs text-muted">{stats.hotWallet.value.address}</p>
              <p className="text-xs text-muted">Updated {new Date(stats.hotWallet.updated_at).toLocaleTimeString()}</p>
            </>
          ) : <p className="text-sm text-muted">No snapshot yet. Start the worker.</p>}
        </div>

        <div className="card space-y-3">
          <h2 className="font-semibold">Profit margin</h2>
          <div className="flex gap-2">
            <input className="input" inputMode="decimal" value={markup} onChange={(e) => setMarkup(e.target.value)} aria-label="Markup percent" />
            <span className="self-center text-muted">%</span>
            <button className="btn-primary" onClick={saveMarkup}>Save</button>
          </div>
          <p className="text-xs text-muted">Added on top of the coin price before the gas fee. Customers never see it. Every change is audit-logged.</p>
        </div>

        <div className="card space-y-3">
          <h2 className="font-semibold">Gas fee and minimum</h2>
          <label className="block text-sm"><span className="text-muted">Gas fee in % (0–10). Customers see this percentage</span>
            <input className="input mt-1" inputMode="decimal" value={netFee} onChange={(e) => setNetFee(e.target.value)} aria-label="Gas fee percent" /></label>
          <label className="block text-sm"><span className="text-muted">Smallest swap, as the ₦ value of the coins</span>
            <input className="input mt-1" inputMode="decimal" value={minSwap} onChange={(e) => setMinSwap(e.target.value)} aria-label="Minimum swap in naira" /></label>
          <button className="btn-primary" onClick={saveFees}>Save</button>
          <p className="text-xs text-muted">The gas fee is added after your margin. Check it covers the real cost of a transfer, especially on small swaps.</p>
        </div>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="mb-3 font-semibold">Recent transactions</h2>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs text-muted"><tr><th className="pb-2">Time</th><th>Amount</th><th>Status</th><th>Reference</th><th /></tr></thead>
          <tbody>
            {stats?.recent.map((t) => (
              <tr key={t.id} className="border-t border-line">
                <td className="py-2">{new Date(t.created_at).toLocaleString()}</td>
                <td>₦{Number(t.fiat_amount).toLocaleString()} → {Number(t.crypto_amount)} {t.token}</td>
                <td><span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs">{t.status}</span></td>
                <td className="font-mono text-xs">{t.paystack_reference}</td>
                <td className="space-x-2 text-right">
                  {(t.status === "failed" || t.status === "processing" || t.status === "paid") && (
                    <>
                      <button className="text-xs text-brand hover:underline" onClick={() => override(t.id, "retry")}>Retry</button>
                      <button className="text-xs text-red-500 hover:underline" onClick={() => override(t.id, "mark_failed")}>Mark failed</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Audit log</h2>
          <select className="input !w-auto !py-1.5 text-sm" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
            {CATS.map((c) => <option key={c} value={c}>{c || "All categories"}</option>)}
          </select>
        </div>
        <ul className="divide-y divide-line text-sm">
          {logs.map((l) => (
            <li key={l.id} className="py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs">{l.category}</span>
                <span className="font-medium">{l.action}</span>
                <span className="ml-auto text-xs text-muted">{new Date(l.created_at).toLocaleString()}</span>
              </div>
              <pre className="mt-1 overflow-x-auto text-xs text-muted">{JSON.stringify(l.metadata)}</pre>
            </li>
          ))}
          {logs.length === 0 && <li className="py-4 text-muted">No events.</li>}
        </ul>
      </section>
    </div>
  );
}
