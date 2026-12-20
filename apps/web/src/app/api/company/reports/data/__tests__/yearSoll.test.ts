import { describe, it, expect, vi, afterEach } from "vitest";
import type { TimeEntry } from "@workly/shared";
import { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { calcMonthStats } from "@/lib/utils/monthStats";
import { calcYearRows } from "@/lib/pdf/yearlyReportPdf";
import { GET } from "../route";

/** Kettenbarer Supabase-Mock: `await` / maybeSingle / single liefern resolve(table, ops, single) */
type Op = { op: string; args: unknown[] };
function fakeAdmin(resolve: (table: string, ops: Op[], single: boolean) => { data?: unknown; error?: unknown }) {
  return {
    from(table: string) {
      const ops: Op[] = [];
      const chain: Record<string, unknown> = {};
      for (const name of ["select", "eq", "in", "is", "not", "gt", "gte", "lte", "order"]) {
        chain[name] = (...args: unknown[]) => { ops.push({ op: name, args }); return chain; };
      }
      chain.maybeSingle = () => Promise.resolve(resolve(table, ops, true));
      chain.single = () => Promise.resolve(resolve(table, ops, true));
      chain.then = (ok: (v: unknown) => unknown) => Promise.resolve(resolve(table, ops, false)).then(ok);
      return chain;
    },
  } as unknown as SupabaseClient;
}

// 2026: Eintritt Mi 11.03., Austritt Di 15.09. (ausgeschieden); zweiter Test: ohne Austritt
let leftAt: string | null = "2026-09-15";
let timeEntries: Record<string, unknown>[] = [];
let weeklyHours: number | null = null;
const profile = { user_id: "jo", full_name: "Jo", is_active: true, deleted_at: null, role: "employee", bundesland: "NI", company_id: "co" };
const admin = fakeAdmin((table, ops, single) => {
  if (table === "companies") return { data: { name: "Test GmbH", notdienst_pauschale: null } };
  if (table === "profiles") { const p = { ...profile, contract_weekly_hours: weeklyHours }; return { data: single ? p : [p] }; }
  if (table === "time_entries") {
    const arg = (op: string) => String(ops.find((o) => o.op === op)!.args[1]);
    return { data: timeEntries.filter((e) => String(e.date) >= arg("gte") && String(e.date) <= arg("lte")) };
  }
  if (table === "company_memberships") return { data: [{ user_id: "jo", visible_from: null, left_at: leftAt, joined_at: "2026-03-11" }] };
  return { data: [] };
});

vi.mock("@/lib/company/admin", () => ({ getCompanyAdminContext: async () => ({ admin, companyId: "co" }) }));

type Soll = { targetHours: number; feiertage: Record<string, string> };
type Emp = { entries: TimeEntry[]; uebertragMins: number | null; targetHoursPerMonth: number; feiertage: Record<string, string>; sollMonate?: Soll[]; sollHeute?: Soll };
const get = async (q: string) => ((await (await GET(new NextRequest(`http://l/api/company/reports/data?${q}`))).json()) as { employees: Emp[] }).employees[0]!;
const sollMin = (s: Soll, month: number) =>
  Math.round(calcMonthStats({ entries: [], ndEntries: [], feiertage: s.feiertage, year: 2026, month, targetHoursPerMonth: s.targetHours }).targetMin);

describe("reports/data Jahresbericht: Soll je Monat wie Monatsbericht (Ein-/Austritt anteilig)", () => {
  it("Jahr = Summe der anteiligen Monats-Solls; Monat und Jahr liefern dieselbe Zahl", async () => {
    const year = await get("year=2026&month=12&userId=jo&scope=year");
    expect(year.sollMonate).toHaveLength(12);

    const monthly: Soll[] = [];
    for (let m = 1; m <= 12; m++) {
      const e = await get(`year=2026&month=${m}&userId=jo`);
      monthly.push({ targetHours: e.targetHoursPerMonth, feiertage: e.feiertage });
      expect(year.sollMonate![m - 1]!.targetHours).toBeCloseTo(e.targetHoursPerMonth);
      expect(year.sollMonate![m - 1]!.feiertage).toEqual(e.feiertage);
    }
    // vor dem Eintritt / nach dem Austritt kein Soll, Eintritts- und Austrittsmonat anteilig
    expect(monthly[0]!.targetHours).toBe(0);
    expect(monthly[1]!.targetHours).toBe(0);
    expect(monthly[2]!.targetHours).toBeCloseTo(174 * 15 / 22);   // März 2026: 22 Werktage, ab 11.03. → 15
    expect(monthly[5]!.targetHours).toBe(174);
    expect(monthly[8]!.targetHours).toBeCloseTo(174 * 11 / 22);   // Sept. 2026: 22 Werktage, bis 15.09. → 11
    expect(monthly[9]!.targetHours).toBe(0);
    expect(monthly[11]!.targetHours).toBe(0);

    // Jahresbericht-PDF: Soll-Summe = Summe der Monatsberichte, Konto = letzter Saldo
    const { rows, totals } = calcYearRows({
      year: 2026, entries: [], notdienst: [], feiertage: year.feiertage,
      targetHoursPerMonth: year.targetHoursPerMonth, sollMonate: year.sollMonate!, today: new Date(2027, 0, 15),
    });
    const sum = monthly.reduce((s, x, i) => s + sollMin(x, i + 1), 0);
    expect(totals.standardMins).toBe(sum);
    rows.forEach((r, i) => expect(r.stats!.standardMins).toBe(sollMin(monthly[i]!, i + 1)));
    expect(totals.kontoMins).toBe(rows[11]!.saldoMins);
  });

  afterEach(() => { vi.useRealTimers(); leftAt = "2026-09-15"; timeEntries = []; weeklyHours = null; });

  it("laufendes Jahr mit Eintritt: Konto nur bis heute (laufender Monat anteilig, Zukunftstage zählen nicht)", async () => {
    leftAt = null;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 19, 12));   // Sa 19.12.2026
    const year = await get("year=2026&month=12&userId=jo&scope=year");
    const e = (date: string, day_type: string, start: string | null, end: string | null) =>
      ({ id: date, user_id: "jo", date, day_type, start_time: start, end_time: end, break_minutes: 30, is_night_shift: false, note: null, tags: [] } as unknown as TimeEntry);
    // 01.12. gearbeitet (7:30 h), 21.12. vorausgefüllter Urlaub (Zukunft, zählt nicht)
    const entries = [e("2026-12-01", "arbeiten", "08:00", "16:00"), e("2026-12-21", "urlaub", null, null)];
    const { rows, totals } = calcYearRows({
      year: 2026, entries, notdienst: [], feiertage: year.feiertage, targetHoursPerMonth: year.targetHoursPerMonth,
      sollMonate: year.sollMonate!, sollHeute: year.sollHeute!, today: new Date(2026, 11, 19),
    });
    // Dezember bis 19.12.: 14 von 23 Werktagen; Feiertage 25./26.12. liegen nach heute
    expect(year.sollHeute!.targetHours).toBeCloseTo(174 * 14 / 23);
    expect(totals.kontoMins).toBe(rows[10]!.saldoMins + 450 - Math.round(174 * 14 / 23 * 60));
    expect(rows[11]!.stats!.standardMins).toBe(174 * 60);   // Monatszeile bleibt voller Monat
  });

  // Übertrag 2027 = Arbeitszeitkonto im Jahresbericht 2026 (Monate vor dem Eintritt zählen nicht als Minus)
  const te = (date: string) => ({ id: date, user_id: "jo", date, day_type: "arbeiten", start_time: "08:00", end_time: "16:00", break_minutes: 30, tags: [] });
  const konto2026 = async (today: Date) => {
    const y = await get("year=2026&month=12&userId=jo&scope=year");
    return calcYearRows({
      year: 2026, entries: y.entries, notdienst: [], feiertage: y.feiertage, targetHoursPerMonth: y.targetHoursPerMonth,
      sollMonate: y.sollMonate!, ...(y.sollHeute ? { sollHeute: y.sollHeute } : {}), uebertragMins: y.uebertragMins ?? 0, today,
    }).totals.kontoMins;
  };
  it.each([
    ["abgeschlossenes Vorjahr, Ein- und Austritt", "2026-09-15", null, new Date(2027, 0, 15, 12)],
    ["abgeschlossenes Vorjahr, Vertrag 35 h", null, 35, new Date(2027, 0, 15, 12)],
    ["Vorjahr läuft noch", null, null, new Date(2026, 11, 19, 12)],
  ])("Übertrag = Konto des Vorjahresberichts: %s", async (_name, left, weekly, today) => {
    leftAt = left; weeklyHours = weekly;
    timeEntries = [te("2026-03-12"), te("2026-06-02")];
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(today);
    const next = await get("year=2027&month=1&userId=jo&scope=year");
    expect(next.uebertragMins).toBe(await konto2026(today));
  });

  it("ohne Ein-/Austritt im Vorjahr bleibt der Übertrag wie bisher (12 × Monats-Soll)", async () => {
    leftAt = null;
    timeEntries = [te("2026-01-02"), ...Array.from({ length: 12 }, (_, i) => te(`2027-${String(i + 1).padStart(2, "0")}-01`))];
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2028, 0, 15, 12));
    const y2027 = calcMonthStats({ entries: timeEntries.filter((e) => String(e.date) >= "2027") as unknown as TimeEntry[],
      feiertage: (await get("year=2027&month=1&userId=jo&scope=year")).feiertage, year: 2027, month: null, targetHoursPerMonth: 174 }).diffMin;
    const bis2026 = (await get("year=2027&month=1&userId=jo&scope=year")).uebertragMins!;
    expect((await get("year=2028&month=1&userId=jo&scope=year")).uebertragMins).toBe(bis2026 + y2027);
  });
});
