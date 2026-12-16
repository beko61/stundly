// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ── In-Memory-Admin-Client: zählt .in()-Längen, beachtet gte/lte/range, Fehler pro Tabelle ──
type Row = Record<string, unknown>;
const h = vi.hoisted(() => ({
  db: {} as Record<string, Row[]>,
  inSizes: [] as number[],
  failTable: null as string | null,
  sendWeekly: vi.fn(),
  sendMonthly: vi.fn(),
}));

function from(table: string) {
  const f: Array<(r: Row) => boolean> = [];
  let slice: [number, number] | null = null;
  const q: Record<string, unknown> = {};
  const chain = (fn?: (r: Row) => boolean) => { if (fn) f.push(fn); return q; };
  q.select = () => chain();
  q.order = () => chain();
  q.eq = (k: string, v: unknown) => chain((r) => r[k] === v);
  q.is = (k: string, v: unknown) => chain((r) => (r[k] ?? null) === v);
  q.in = (k: string, vs: unknown[]) => { h.inSizes.push(vs.length); return chain((r) => vs.includes(r[k])); };
  q.gte = (k: string, v: string) => chain((r) => String(r[k]) >= v);
  q.lte = (k: string, v: string) => chain((r) => String(r[k]) <= v);
  q.range = (a: number, b: number) => { slice = [a, b]; return q; };
  q.then = (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) => {
    if (h.failTable === table) return Promise.resolve({ data: null, error: { message: `${table} kaputt` } }).then(res, rej);
    const all = (h.db[table] ?? []).filter((r) => f.every((fn) => fn(r)));
    return Promise.resolve({ data: slice ? all.slice(slice[0], slice[1] + 1) : all, error: null }).then(res, rej);
  };
  return q;
}
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from }) }));
vi.mock("@/lib/email/resend", () => ({ MAIL_PAUSE_MS: 0 }));
vi.mock("@/lib/email/weeklyDigest", async (orig) => ({
  ...(await orig<typeof import("@/lib/email/weeklyDigest")>()),
  sendWeeklyDigestEmail: (...a: unknown[]) => h.sendWeekly(...a),
}));
vi.mock("@/lib/email/monthlyReport", async (orig) => ({
  ...(await orig<typeof import("@/lib/email/monthlyReport")>()),
  sendMonthlyReportEmail: (...a: unknown[]) => h.sendMonthly(...a),
}));

import { GET as WEEKLY } from "../weekly-digest/route";
import { GET as MONTHLY } from "../monthly-report/route";

const req = () => new Request("http://l/api/cron/x", { headers: { authorization: "Bearer s3cret" } });
const te = (user_id: string, date: string, i: number) => ({
  id: `${user_id}-${i}`, user_id, date, day_type: "arbeiten", start_time: "07:00", end_time: "16:00", break_minutes: 30,
});

function users(n: number, flag: "weekly_digest_enabled" | "monthly_report_enabled") {
  return Array.from({ length: n }, (_, i) => ({
    user_id: `u${String(i).padStart(3, "0")}`, full_name: `U${i}`, email: `u${i}@x.de`,
    [flag]: true, is_active: true, deleted_at: null,
  }));
}

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "s3cret");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://db");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "k");
  for (const k of Object.keys(h.db)) delete h.db[k];
  h.inSizes = [];
  h.failTable = null;
  h.sendWeekly.mockReset().mockResolvedValue({ id: "m" });
  h.sendMonthly.mockReset().mockResolvedValue({ id: "m" });
  vi.useFakeTimers({ toFake: ["Date"] });
});
afterEach(() => { vi.useRealTimers(); });

describe("weekly-digest", () => {
  it("250 Abonnenten, > 1000 Einträge: Abfragen in Blöcken ≤ 100, niemand wird als 'leer' übersprungen", async () => {
    vi.setSystemTime(new Date("2026-12-14T06:00:00"));
    h.db.profiles = users(250, "weekly_digest_enabled");
    // je Nutzer 5 Tage Vorwoche + 5 ältere Tage → 2500 Zeilen
    h.db.time_entries = h.db.profiles.flatMap((p) => [
      ...["07", "08", "09", "10", "11"].map((d, i) => te(p.user_id as string, `2026-12-${d}`, i)),
      ...["01", "02", "03", "04", "05"].map((d, i) => te(p.user_id as string, `2026-11-${d}`, 10 + i)),
    ]);
    const body = await (await WEEKLY(req())).json();
    expect(Math.max(...h.inSizes)).toBeLessThanOrEqual(100);
    expect(body).toMatchObject({ total: 250, sent: 250, failed: 0, skipped: 0 });
  });

  it("erster Montag im Januar: Dezember-Tage der Vorwoche zählen", async () => {
    vi.setSystemTime(new Date("2027-01-04T06:00:00"));
    h.db.profiles = users(1, "weekly_digest_enabled");
    h.db.time_entries = [te("u000", "2026-12-29", 1), te("u000", "2026-12-30", 2)];
    h.db.notdienst_entries = [{ id: "n1", user_id: "u000", date: "2026-12-31", start_time: null, end_time: null }];
    const body = await (await WEEKLY(req())).json();
    expect(body).toMatchObject({ sent: 1, skipped: 0 });
    const stats = h.sendWeekly.mock.calls[0]![0].stats;
    expect(stats).toMatchObject({ weekStartISO: "2026-12-28", weekWorkedDays: 2, weekNotdienstDays: 1 });
  });

  it("Lesefehler → 500, keine Mail", async () => {
    vi.setSystemTime(new Date("2026-12-14T06:00:00"));
    h.db.profiles = users(3, "weekly_digest_enabled");
    h.failTable = "time_entries";
    const res = await WEEKLY(req());
    expect(res.status).toBe(500);
    expect(h.sendWeekly).not.toHaveBeenCalled();
  });

  it("Resend-Fehler bei allen → failed gezählt, HTTP 500", async () => {
    vi.setSystemTime(new Date("2026-12-14T06:00:00"));
    h.db.profiles = users(2, "weekly_digest_enabled");
    h.db.time_entries = [te("u000", "2026-12-08", 1), te("u001", "2026-12-08", 1)];
    h.sendWeekly.mockRejectedValue(new Error("RESEND_API_KEY ist nicht konfiguriert"));
    const res = await WEEKLY(req());
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ sent: 0, failed: 2, skipped: 0 });
  });
});

describe("monthly-report", () => {
  it("> 1000 Einträge und > 100 Abonnenten: alle Nutzer bekommen ihren Monat", async () => {
    vi.setSystemTime(new Date("2026-12-01T06:00:00"));
    h.db.profiles = users(150, "monthly_report_enabled");
    h.db.time_entries = h.db.profiles.flatMap((p) =>
      Array.from({ length: 10 }, (_, i) => te(p.user_id as string, `2026-11-${String(i + 2).padStart(2, "0")}`, i)));
    const body = await (await MONTHLY(req())).json();
    expect(Math.max(...h.inSizes)).toBeLessThanOrEqual(100);
    expect(body).toMatchObject({ total: 150, sent: 150, failed: 0, skipped: 0, month: 11 });
  });

  it("Lesefehler → 500", async () => {
    vi.setSystemTime(new Date("2026-12-01T06:00:00"));
    h.db.profiles = users(2, "monthly_report_enabled");
    h.failTable = "notdienst_entries";
    expect((await MONTHLY(req())).status).toBe(500);
    expect(h.sendMonthly).not.toHaveBeenCalled();
  });
});
