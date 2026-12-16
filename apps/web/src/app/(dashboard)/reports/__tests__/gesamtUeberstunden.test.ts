import { describe, it, expect } from "vitest";
import type { TimeEntry } from "@workly/shared";
import { calcOvertimeToDate } from "@/lib/utils/monthStats";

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
