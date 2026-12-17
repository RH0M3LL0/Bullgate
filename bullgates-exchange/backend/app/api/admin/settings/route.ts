import { NextResponse } from "next/server";
import { z } from "zod";
import { withAdmin } from "@/lib/with-admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";

export const GET = withAdmin(async () => {
  const { data } = await supabaseAdmin().from("settings").select("key, value, updated_at");
  return NextResponse.json({ settings: data ?? [] });
});

const patch = z.object({
  markupPercent: z.number().min(0).max(25).optional(),
  quoteTtlSeconds: z.number().int().min(30).max(900).optional(),
  gasFeePercent: z.number().min(0).max(10).optional(),
  minSwapNgn: z.number().min(0).max(1_000_000).optional(),
});

export const PATCH = withAdmin(async (req, admin) => {
  const parsed = patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const sb = supabaseAdmin();
  const { data: before } = await sb.from("settings").select("key, value");
  const prev = Object.fromEntries((before ?? []).map((r) => [r.key, r.value]));

  const rows: { key: string; value: number; updated_at: string }[] = [];
  const now = new Date().toISOString();
  if (parsed.data.markupPercent !== undefined)
    rows.push({ key: "markup_percent", value: parsed.data.markupPercent, updated_at: now });
  if (parsed.data.quoteTtlSeconds !== undefined)
    rows.push({ key: "quote_ttl_seconds", value: parsed.data.quoteTtlSeconds, updated_at: now });

  if (parsed.data.gasFeePercent !== undefined)
    rows.push({ key: "gas_fee_percent", value: parsed.data.gasFeePercent, updated_at: now });
  if (parsed.data.minSwapNgn !== undefined)
    rows.push({ key: "min_swap_ngn", value: parsed.data.minSwapNgn, updated_at: now });

  const { error } = await sb.from("settings").upsert(rows, { onConflict: "key" });
  if (error) return NextResponse.json({ error: "Update failed" }, { status: 500 });

  await audit({
    actorId: admin.id,
    actorType: "admin",
    category: "pricing",
    action: "settings_updated",
    metadata: {
      changes: rows.map((r) => ({ key: r.key, from: prev[r.key] ?? null, to: r.value })),
    },
  });
  return NextResponse.json({ ok: true });
});
