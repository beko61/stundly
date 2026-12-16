/**
 * Lohnjournal-CSV für das Lohnbüro / den Steuerberater (Datei "DATEV_Lohnjournal_…").
 * Keine offizielle DATEV-Importdatei — eine Tabelle mit den Monatswerten je Mitarbeiter.
 *
 * Encoding: UTF-8 BOM + Semikolon-Trenner (DE-Excel). Dezimalkomma (12,50). CSV-Escape RFC 4180.
 *
 * Gleiche Zahlen wie in der App ("tek rakam"):
 *   - Stunden aus calcMonthStats (wie Firma → Lohn): Arbeit = nur Arbeitszeit,
 *     Ist = Arbeit + bezahlte Abwesenheit (Urlaub/Krank/Feiertag je Werktag 8 Std), Notdienst getrennt
 *     (Monat nach Wochen-Sonntag-Regel).
 *   - Brutto aus bruttoForMonth (wie Gehalt des Mitarbeiters): Grundlohn + Überstunden + Notdienst-Bonus
 *     des Vormonats (Wochen-Sonntag-Regel) + Zuschläge.
 */

import type { SalarySettings, TimeEntry } from "@workly/shared";
import { calcMonthStats } from "@/lib/utils/monthStats";
import { notdienstBelongsToMonth } from "@/lib/utils/weekMonth";
import { bruttoForMonth, notdienstDaysForBilling } from "@/lib/salary/settings";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface DatevNotdienst {
  date:       string;
  start_time: string | null;
  end_time:   string | null;
  erledigt?:  boolean | null;
}

export interface DatevEmployeeMonth {
  /** Personalnummer — settings.personal_nr veya boşsa auto-generate */
  personalNummer: string;
  /** Kullanıcı adı bölünmesi. `full_name` "Ali Yıldız" → last="Yıldız", first="Ali". */
  vorname:  string;
  nachname: string;
  /** Zeiteinträge des Monats */
  entries:  TimeEntry[];
  /**
   * Notdienste ab notdienstLoadRange(Vormonat).start bis notdienstLoadRange(Monat).end:
   * Stunden/Einsätze zählen im Wochen-Sonntag-Monat, der Bonus kommt aus dem Vormonat (wie Gehalt).
   */
  notdienst: DatevNotdienst[];
  /** Lohn-Einstellung des Jahres (salarySettingsFromRow), Firmenvertrag schon angewendet (applyContract) */
  settings:  SalarySettings;
  /** Feiertage seines Bundeslands */
  feiertage: Record<string, string>;
}

export interface DatevBuildInput {
  year:  number;
  month: number;   // 1-12
  rows:  DatevEmployeeMonth[];
}

// ─────────────────────────────────────────────────────────────
// Yardımcılar
// ─────────────────────────────────────────────────────────────

function pad2(n: number): string { return String(n).padStart(2, "0"); }

/** DE ondalık format: 168.75 → "168,75" */
export function deNumber(n: number, decimals = 2): string {
  return n.toFixed(decimals).replace(".", ",");
}

/** CSV escape RFC 4180 (Semikolon-Trenner). */
export function csvEscape(v: string | number | null | undefined): string {
  if (v == null) return "";
  const s = String(v);
  if (/[";\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/**
 * `full_name` → `{ vorname, nachname }`. Türkçe/Almanca isimlerde
 * son kelime nachname, öncekiler vorname. Tek kelime → nachname='',
 * vorname='—'. Boşluk yoksa vorname'e koyar.
 */
export function splitFullName(fullName: string | null | undefined): { vorname: string; nachname: string } {
  const s = (fullName ?? "").trim();
  if (!s) return { vorname: "—", nachname: "" };
  const parts = s.split(/\s+/);
  if (parts.length === 1) return { vorname: parts[0]!, nachname: "" };
  const nachname = parts[parts.length - 1]!;
  const vorname  = parts.slice(0, -1).join(" ");
  return { vorname, nachname };
}

// ─────────────────────────────────────────────────────────────
// Ana CSV builder
// ─────────────────────────────────────────────────────────────

const HEADERS = [
  "Personalnummer",
  "Nachname",
  "Vorname",
  "Abrechnungsmonat",
  "Arbeitsstunden",               // nur Arbeit (= Lohn "Arbeit")
  "Bezahlte_Abwesenheit_Stunden", // Urlaub/Krank/Feiertag (= Lohn "U/K/FT")
  "Ist_Stunden",                  // Arbeit + bezahlte Abwesenheit (= Lohn "Ist")
  "Notdienststunden",
  "Urlaubstage",
  "Krankheitstage",
  "Notdiensteinsaetze",
  "Notdienstbonus_Einsaetze_Vormonat",
  "Notdienstbonus_EUR",
  "Grundlohn_Brutto_EUR",
  "Ueberstunden_EUR",
  "Zuschlaege_EUR",
  "Bruttolohn_Gesamt_EUR",
];

/** Stunden mit Dezimalkomma aus Minuten: 10500 → "175,00" */
const std = (min: number) => deNumber(min / 60);

/**
 * Lohnjournal-CSV (alle Mitarbeiter eines Monats). UTF-8 BOM.
 */
export function buildDatevMonthlyCsv(input: DatevBuildInput): string {
  const { year, month, rows } = input;
  const monatStr = `${pad2(month)}.${year}`;
  const prefix = `${year}-${pad2(month)}-`;

  const lines: string[] = [];
  lines.push(HEADERS.join(";"));

  for (const r of rows) {
    const entries = r.entries.filter((e) => e.date.startsWith(prefix));
    const stats = calcMonthStats({
      entries,
      ndEntries: r.notdienst.filter((n) => notdienstBelongsToMonth(n.date, year, month)),
      feiertage: r.feiertage, year, month,
      targetHoursPerMonth: r.settings.monthly_target_hours,
    });
    const ndDates = r.notdienst.map((n) => n.date);
    const bd = bruttoForMonth({ entries, ndDates, settings: r.settings, feiertage: r.feiertage, year, month });

    const row = [
      csvEscape(r.personalNummer),
      csvEscape(r.nachname),
      csvEscape(r.vorname),
      csvEscape(monatStr),
      std(stats.workedMinPure),
      std(stats.paidAbsenceMin),
      std(stats.workedMin),
      std(stats.ndMin),
      String(stats.urlaubDays),
      String(stats.krankDays),
      String(stats.ndCount),
      String(notdienstDaysForBilling(ndDates, year, month)),
      deNumber(bd.notdienst_bonus),
      deNumber(bd.base_pay),
      deNumber(bd.overtime_pay),
      deNumber(bd.night_shift_bonus + bd.sfn_zuschlag),
      deNumber(bd.total_gross),
    ];
    lines.push(row.join(";"));
  }

  const BOM = "\uFEFF";
  return BOM + lines.join("\r\n");
}

/** Browser'da CSV blob indirir. */
export function datevDownload(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
