// @vitest-environment node
import { describe, it, expect } from "vitest";
import { calculateMonthlySalary, type SalarySettings, type TimeEntry } from "@workly/shared";
import { notdienstDaysForBilling, bruttoForMonth } from "../settings";
import { notdienstBelongsToMonth } from "@/lib/utils/weekMonth";

describe("Notdienst-Bonus: Vormonat nach Wochen-Sonntag-Regel (wie Zeit/Berichte)", () => {
  // Mo 30.11.2026 → Woche endet So 06.12. → zählt im Dezember (Kalender: November)
  const dates = ["2026-11-10", "2026-11-17", "2026-11-30"];

  it("Dezember-Brutto = November-Notdienste wie Berichte (2×, nicht Kalendermonat 3×)", () => {
    const berichteNovember = dates.filter(d => notdienstBelongsToMonth(d, 2026, 11)).length;
    expect(berichteNovember).toBe(2);
    expect(notdienstDaysForBilling(dates, 2026, 12)).toBe(2);
    expect(notdienstDaysForBilling(dates, 2027, 1)).toBe(1); // 30.11. zählt im Dezember → Januar-Brutto
  });
});

describe("bruttoForMonth — eine Rechnung für Gehalt, Dashboard, DATEV", () => {
  const settings = {
    hourly_rate: 20.75, overtime_rate_multiplier: 1.25, night_shift_bonus: 0, notdienst_bonus: 50,
    monthly_target_hours: 174, sfn_enabled: false,
  } as SalarySettings;
  const entries = [
    { date: "2026-12-01", day_type: "arbeiten", start_time: "07:00", end_time: "17:00", break_minutes: 60, is_night_shift: false },
    { date: "2026-12-02", day_type: "krank", start_time: null, end_time: null, break_minutes: 0, is_night_shift: false },
  ] as TimeEntry[];
  const feiertage = { "2026-12-25": "1. Weihnachtstag" };

  it("= calculateMonthlySalary mit Vormonats-Notdiensten", () => {
    const nd = ["2026-11-10", "2026-11-17", "2026-11-30"];
    const got = bruttoForMonth({ entries, ndDates: nd, settings, feiertage, year: 2026, month: 12 });
    const ref = calculateMonthlySalary(entries, settings, {
      notdienstDaysOverride: 2, feiertage, month: { year: 2026, month: 12 }, sollEntfallenMin: 0,
    });
    expect(got).toEqual(ref);
    expect(got.notdienst_bonus).toBe(100);
  });
});
