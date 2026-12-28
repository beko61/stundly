import { describe, expect, it } from "vitest";
import { planOwnYearFill, type WeekPlan } from "../yearFill";

// 28.12.2026: Einzelnutzer füllt erneut wie der Chef (19.11., v0.100.2 und v0.102.0)
const t = (end: string) => ({ start: "08:00", end, pause: 60 });
const week: WeekPlan = { 1: t("16:00"), 2: t("17:00"), 3: t("17:00"), 4: t("17:00"), 5: null };
const e = (date: string, end: string, tags = ["autofill"]) =>
  ({ date, start_time: "08:00:00", end_time: `${end}:00`, break_minutes: 60, tags });
const run = (entries: ReturnType<typeof e>[], today = "2026-12-28") =>
  planOwnYearFill({ year: 2027, feiertage: { "2027-01-05": "Test" }, week, entries, today });

describe("planOwnYearFill", () => {
  it("leeres Jahr: nur neue Tage, ohne Feiertag und freie Tage", () => {
    const p = run([]);
    expect(p.changed).toEqual([]);
    expect(p.off).toEqual([]);
    const dates = p.fresh.map((r) => r.date);
    expect(dates).toContain("2027-01-04");
    expect(dates).not.toContain("2027-01-05");
    expect(dates).not.toContain("2027-01-08");
  });
  it("neue Zeiten für gefüllte Tage, freier Freitag fällt weg, gleiche Zeiten bleiben unberührt", () => {
    const p = run([e("2027-01-04", "17:00"), e("2027-01-06", "17:00"), e("2027-01-08", "14:00")]);
    expect(p.changed.map((r) => [r.date, r.end_time])).toEqual([["2027-01-04", "16:00"]]);
    expect(p.off).toEqual(["2027-01-08"]);
    expect(p.fresh.map((r) => r.date)).not.toContain("2027-01-06");
  });
  it("eigene Einträge und vergangene Tage bleiben", () => {
    const p = run([e("2027-01-04", "12:00", []), e("2027-01-08", "12:00", []), e("2027-01-11", "17:00"), e("2027-01-15", "14:00")], "2027-02-01");
    expect(p.changed).toEqual([]);
    expect(p.off).toEqual([]);
    const dates = p.fresh.map((r) => r.date);
    for (const d of ["2027-01-04", "2027-01-08", "2027-01-11", "2027-01-15"]) expect(dates).not.toContain(d);
  });
});
