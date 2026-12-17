import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { calcMonthStats } from "@/lib/utils/monthStats";
import { loadLohnMonth } from "@/lib/company/lohnData";
import { GET } from "../route";

/** Kettenbarer Supabase-Mock: `await` / maybeSingle / single liefern resolve(table, ops) */
type Op = { op: string; args: unknown[] };
function fakeAdmin(resolve: (table: string, ops: Op[]) => { data?: unknown; error?: unknown }) {
  return {
    from(table: string) {
      const ops: Op[] = [];
      const chain: Record<string, unknown> = {};
      for (const name of ["select", "eq", "in", "is", "not", "gt", "gte", "lte", "order"]) {
        chain[name] = (...args: unknown[]) => { ops.push({ op: name, args }); return chain; };
      }
      chain.maybeSingle = () => Promise.resolve(resolve(table, ops));
      chain.single = () => Promise.resolve(resolve(table, ops));
      chain.then = (ok: (v: unknown) => unknown) => Promise.resolve(resolve(table, ops)).then(ok);
      return chain;
    },
  } as unknown as SupabaseClient;
}

// Dezember 2026 (23 Werktage): Max ganzer Monat · Neu beigetreten 10.12. · Lena gelöscht 16.12.
const admin = fakeAdmin((table, ops) => {
  if (table === "companies") return { data: { name: "Test GmbH", notdienst_pauschale: null } };
  if (table === "profiles") return { data: [
    { user_id: "max",  full_name: "Max",  is_active: true,  deleted_at: null, role: "employee", bundesland: "NI" },
    { user_id: "neu",  full_name: "Neu",  is_active: true,  deleted_at: null, role: "employee", bundesland: "NI" },
    { user_id: "lena", full_name: "Lena", is_active: false, deleted_at: "2026-12-16T09:00:00Z", role: "employee", bundesland: "NI" },
  ] };
  if (table === "company_memberships") {
    if (ops.some((o) => o.op === "not") || ops.some((o) => o.op === "is")) return { data: [] };
    return { data: [
      { user_id: "max",  visible_from: null, left_at: null, joined_at: "2026-01-05" },
      { user_id: "neu",  visible_from: null, left_at: null, joined_at: "2026-12-10" },
      { user_id: "lena", visible_from: null, left_at: null, joined_at: "2026-01-05" },
    ] };
  }
  return { data: [] };
});

vi.mock("@/lib/company/admin", () => ({ getCompanyAdminContext: async () => ({ admin, companyId: "co" }) }));

type Emp = { profile: { user_id: string }; targetHoursPerMonth: number; settings: { monthly_target_hours: number }; feiertage: Record<string, string> };

describe("reports/data (DATEV/PDF): Soll wie Lohn-Vorbereitung", () => {
  it("Eintritt/Löschung mitten im Monat → anteilig; DATEV-Einstellung gleich; Soll = Lohn", async () => {
    const res = await GET(new NextRequest("http://l/api/company/reports/data?year=2026&month=12"));
    const body = await res.json() as { employees: Emp[] };
    const by = new Map(body.employees.map((e) => [e.profile.user_id, e]));

    expect(by.get("max")!.targetHoursPerMonth).toBe(174);
    expect(by.get("neu")!.targetHoursPerMonth).toBeCloseTo(174 * 16 / 23);
    expect(by.get("lena")!.targetHoursPerMonth).toBeCloseTo(174 * 12 / 23);
    for (const e of body.employees) expect(e.settings.monthly_target_hours).toBe(e.targetHoursPerMonth);
    expect(Object.keys(by.get("lena")!.feiertage).some((d) => d === "2026-12-25")).toBe(false);   // nach der Löschung

    const { rows } = await loadLohnMonth(admin, "co", 2026, 12);
    expect(rows).toHaveLength(3);
    for (const r of rows) {
      const e = by.get(r.user_id)!;
      const soll = calcMonthStats({ entries: [], ndEntries: [], feiertage: e.feiertage, year: 2026, month: 12, targetHoursPerMonth: e.targetHoursPerMonth });
      expect(Math.round(soll.targetMin)).toBe(r.sollMin);
    }
  });
});
