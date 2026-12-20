import { describe, it, expect } from "vitest";
import type { TimeEntry } from "@workly/shared";
import { calcMonthStats, calcOvertimeToDate, isNextYearPlanned } from "@/lib/utils/monthStats";
import { getFeiertage } from "@/lib/utils/feiertage";
import { planYearFill } from "@/lib/utils/yearFill";

// Denetim 16.12 #8: Berichte 2027 zeigte "Gesamt Überstunden" −1653h (ganzes Plan-Jahr −Soll),
// Urlaub/Gehalt +395h (Übertrag). Beide Seiten rechnen jetzt calcOvertimeToDate + Übertrag:
// im Zukunftsjahr ist bis heute noch kein Tag vergangen → Saldo 0, Gesamt = Übertrag.
describe("Gesamt Überstunden im Zukunftsjahr", () => {
  it("bis heute 0 — auch mit vorausgefüllten Tagen (Jahres-Befüllung)", () => {
    const planned = [{ date: "2027-01-04", day_type: "arbeiten", start_time: "07:00", end_time: "16:00", break_minutes: 30 }] as unknown as TimeEntry[];
    const r = calcOvertimeToDate({
      entries: planned, ndEntries: [], feiertage: { "2027-01-01": "Neujahr" },
      year: 2027, targetHoursPerMonth: 174, todayISO: "2026-12-16",
    });
    expect(r.diffMin).toBe(0);
    expect(r.diffMin + 395 * 60).toBe(395 * 60); // = Übertrag, wie Urlaub-Seite
  });
});

// 20.12.: Nutzer plant 2027 ohne Freitage (baut Überstunden ab) → Karte zeigt den Saldo am Jahresende
describe("Nächstes Jahr komplett geplant", () => {
  const feiertage = getFeiertage(2027, "NI");
  const plan = planYearFill({
    year: 2027, feiertage,
    week: Object.fromEntries([1, 2, 3, 4].map(d => [d, { start: "07:45", end: "17:00", pause: 30 }])),
  }).map(r => r.date === "2027-01-07" ? { ...r, day_type: "urlaub", start_time: null, end_time: null } : r) as unknown as TimeEntry[];

  it("Mo–Do-Plan mit +145h 5m Übertrag endet bei −109h 55m", () => {
    expect(isNextYearPlanned(plan, 2027, "2026-12-20")).toBe(true);
    const { diffMin } = calcMonthStats({ entries: plan, feiertage, year: 2027, month: null, targetHoursPerMonth: 174 });
    expect(diffMin).toBe(-255 * 60);
    expect(diffMin + 145 * 60 + 5).toBe(-(109 * 60 + 55));
  });

  it("leer, halb gefüllt, laufendes oder übernächstes Jahr → keine Vorschau", () => {
    expect(isNextYearPlanned([], 2027, "2026-12-20")).toBe(false);
    expect(isNextYearPlanned(plan.filter(e => e.date < "2027-07-01"), 2027, "2026-12-20")).toBe(false);
    expect(isNextYearPlanned(plan, 2027, "2027-01-01")).toBe(false);
    expect(isNextYearPlanned(plan, 2027, "2025-12-20")).toBe(false);
  });
});
