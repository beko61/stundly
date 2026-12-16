import { describe, it, expect } from "vitest";
import type { TimeEntry } from "@workly/shared";
import { pdfMonthStats, notdienstRows, pdfPersonName, hhmm } from "../monthlyReportPdf";
import { calcMonthStats } from "@/lib/utils/monthStats";
import { computeLohnRows } from "@/lib/company/lohn";

const e = (date: string, day_type = "arbeiten", start: string | null = "07:00:00", end: string | null = "16:15:00", pause = 45): TimeEntry =>
  ({ id: date, user_id: "u", date, start_time: day_type === "arbeiten" ? start : null, end_time: day_type === "arbeiten" ? end : null,
     break_minutes: pause, day_type, is_night_shift: false, note: null, tags: [], created_at: "", updated_at: "", synced_at: null } as unknown as TimeEntry);

// Januar 2026: Neujahr (Do 01.01.) ohne Eintrag, Urlaub am Freitag, Krank am Montag, Rest Arbeit
const entries: TimeEntry[] = [];
for (let d = 2; d <= 31; d++) {
  const iso = `2026-01-${String(d).padStart(2, "0")}`;
  const dow = new Date(2026, 0, d).getDay();
  if (dow === 0 || dow === 6) continue;
  entries.push(iso === "2026-01-09" ? e(iso, "urlaub") : iso === "2026-01-12" ? e(iso, "krank") : e(iso));
}
const notdienst = [
  { date: "2026-01-14", start_time: "19:00:00", end_time: "21:15:00", erledigt: true },
  { date: "2025-12-29", start_time: "07:00:00", end_time: "09:00:00" }, // Woche endet So 04.01.2026 → Januar
];
const feiertage = { "2026-01-01": "Neujahr", "2026-01-06": "Heilige Drei Könige" };

describe("Monats-PDF = Bildschirm-Rechnung (lib/utils/monthStats)", () => {
  const pdf = pdfMonthStats({ year: 2026, month: 1, entries, notdienst, feiertage, targetHoursPerMonth: 174 });
  const screen = calcMonthStats({
    entries, feiertage, year: 2026, month: 1, targetHoursPerMonth: 174,
    ndEntries: notdienst.map(n => ({ ...n, erledigt: !!n.erledigt })),
  });

  it("Arbeit, Ist, Soll, Differenz identisch", () => {
    expect(pdf.arbeitMins).toBe(screen.workedMinPure);
    expect(pdf.bezahltAbwMins).toBe(screen.paidAbsenceMin);
    expect(pdf.istMins).toBe(screen.workedMin);
    expect(pdf.standardMins).toBe(174 * 60);             // Vertrags-Soll, nicht Mo–Do 8:15 / Fr 6:15
    expect(pdf.diffMins).toBe(screen.diffMin);
    expect(pdf.ndMins).toBe(135 + 120);
    expect(pdf.notdienstCount).toBe(2);
    expect(pdf.ndPaid).toBe(1);
  });

  it("Urlaub am Freitag und Krank zählen je 8:00 (nicht 6:15/8:15)", () => {
    // Urlaub + Krank + Neujahr (auto) = 3 × 8h; 06.01. hat einen Arbeitseintrag → zählt als Arbeit
    expect(pdf.bezahltAbwMins).toBe(3 * 480);
    expect(pdf.istMins).toBe(pdf.arbeitMins + pdf.bezahltAbwMins);
  });

  it("gleiche Zahlen wie Firma → Lohn (Arbeit/Ist/Saldo)", () => {
    const [row] = computeLohnRows({
      employees: [{ user_id: "u", name: "A", personal_nr: null, targetHours: 174, feiertage }],
      entries: entries.map(x => ({ ...x, user_id: "u" })),
      ndEntries: notdienst.map(n => ({ user_id: "u", erledigt: n.erledigt ?? null, ...n })),
      closings: new Map(), year: 2026, month: 1, pauschale: null,
    });
    expect(pdf.arbeitMins).toBe(row!.arbeitMin);
    expect(pdf.istMins).toBe(row!.istMin);
    expect(pdf.standardMins).toBe(row!.sollMin);
    expect(pdf.diffMins).toBe(row!.diffMin);
  });

  it("Einträge anderer Monate werden ignoriert", () => {
    const more = pdfMonthStats({ year: 2026, month: 1, entries: [...entries, e("2026-02-02")], notdienst, feiertage, targetHoursPerMonth: 174 });
    expect(more).toEqual(pdf);
  });
});

describe("Notdienst-Tabelle im Monats-PDF", () => {
  it("echtes Datum und Wochentag, nach Datum sortiert, Zeit ohne Sekunden", () => {
    const rows = notdienstRows(notdienst);
    expect(rows.map(r => [r.datum, r.tag, r.zeit, r.mins, r.paid])).toEqual([
      ["29.12.", "Mo", "07:00-09:00", 120, false],
      ["14.01.", "Mi", "19:00-21:15", 135, true],
    ]);
  });
  it("hhmm schneidet Sekunden ab", () => {
    expect(hhmm("07:00:00")).toBe("07:00");
    expect(hhmm("07:00")).toBe("07:00");
    expect(hhmm(null)).toBe("--");
  });
});

describe("Name im PDF", () => {
  it("ohne Vor-/Nachname: aus full_name statt \"Mitarbeiter\"", () => {
    expect(pdfPersonName({ full_name: "Ayşe Yılmaz" })).toBe("Ayşe Yılmaz");
    expect(pdfPersonName({ vorname: "Max", nachname: "Müller", full_name: "x" })).toBe("Max Müller");
    expect(pdfPersonName({})).toBe("Mitarbeiter");
  });
});
