/**
 * CSV export — monatliche Arbeitszeit-Auswertung.
 *
 * Format: Excel-kompatibel (UTF-8 BOM + Semikolon-Trenner — DE locale).
 * Anführungszeichen-Escape: " → ""  (CSV RFC 4180).
 * Saatler: net_minutes (rakam) + HH:MM (human-readable) ikisi de var.
 * Summen aus calcMonthStats (wie Bildschirm, PDF, Firma → Lohn):
 *   Arbeit = nur Arbeitszeit; Ist = Arbeit + bezahlte Abwesenheit (Urlaub/Krank/Feiertag je Werktag 8 Std).
 */

import { calculateWorkDuration } from "@workly/shared";
import type { TimeEntry } from "@workly/shared";
import { calcMonthStats, dayStdMinsOf, DEFAULT_TARGET_HOURS_PER_MONTH } from "@/lib/utils/monthStats";
import { notdienstBelongsToMonth } from "@/lib/utils/weekMonth";

export interface CsvNotdienst {
  date:       string;
  start_time: string | null;
  end_time:   string | null;
  erledigt?:  boolean | null;
  kunde?:     string | null;
  note?:      string | null;
}

export interface CsvEmployeeMonth {
  /** Mitarbeiter Adı */
  full_name:  string;
  /** Email (opsiyonel; boşsa "—") */
  email:      string | null;
  /** Personalnummer */
  personal_nr?: string | null;
  /** Time entries (tüm ay) */
  entries:    Pick<TimeEntry, "date" | "day_type" | "start_time" | "end_time" | "break_minutes" | "note">[];
  /** Notdienst entries (aynı ay) */
  notdienst:  CsvNotdienst[];
  /** Feiertage seines Bundeslands — girişsiz tatiller Ist'e 8 Std (wie Bildschirm) */
  feiertage?: Record<string, string>;
}

export interface CsvBuildInput {
  year:    number;
  month:   number;       // 1-12
  rows:    CsvEmployeeMonth[];
}

const MONTHS_DE = [
  "Januar","Februar","März","April","Mai","Juni",
  "Juli","August","September","Oktober","November","Dezember",
];

function pad2(n: number): string { return String(n).padStart(2, "0"); }

function minsToHHMM(mins: number): string {
  const sign = mins < 0 ? "-" : "";
  const abs  = Math.abs(mins);
  return `${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`;
}

function entryNetMinutes(e: CsvEmployeeMonth["entries"][number]): number {
  if (e.day_type !== "arbeiten" || !e.start_time || !e.end_time) return 0;
  return calculateWorkDuration(e.start_time, e.end_time, e.break_minutes ?? 0).net_minutes;
}

function ndDurationMinutes(n: CsvNotdienst): number {
  if (!n.start_time || !n.end_time) return 0;
  return calculateWorkDuration(n.start_time, n.end_time, 0).net_minutes;
}

/** "07:00:00" (DB) → "07:00" */
const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : "");

/** ISO → "29.12.2025" */
const deDate = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

/** Dieselbe Monatsrechnung wie Bildschirm/PDF/Lohn */
function monthStatsOf(year: number, month: number, row: CsvEmployeeMonth) {
  const prefix = `${year}-${pad2(month)}-`;
  return calcMonthStats({
    entries:   row.entries.filter((e) => e.date.startsWith(prefix)) as TimeEntry[],
    ndEntries: row.notdienst.filter((n) => notdienstBelongsToMonth(n.date, year, month)),
    feiertage: row.feiertage ?? {},
    year, month, targetHoursPerMonth: DEFAULT_TARGET_HOURS_PER_MONTH,
  });
}

/** CSV alanı kaçırma — DE Excel uyumlu (semikolon). */
function csvEscape(v: string | number | null | undefined): string {
  if (v == null) return "";
  const s = String(v);
  // Türkçe ve Almanca karakterler güvenli, sadece "/CR/LF/; içeren stringler tırnaklanır.
  if (/[";\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function statusFromDayType(dt: string | null | undefined): string {
  switch (dt) {
    case "arbeiten":  return "Arbeit";
    case "urlaub":    return "Urlaub";
    case "krank":     return "Krank";
    case "feiertag":  return "Feiertag";
    case "notdienst": return "Notdienst";
    case "frei":      return "Frei";
    default:          return "";
  }
}

/** Detail mode: gün gün dökümü (tek çalışan için). */
export function buildCsvDetail(input: { year: number; month: number; row: CsvEmployeeMonth }): string {
  const { year, month, row } = input;
  const header = [
    "Mitarbeiter", "Datum", "Wochentag", "Status",
    "Start", "Ende", "Pause (Min)", "Netto (HH:MM)", "Netto (Min)",
    "Notiz",
  ];
  const lines: string[] = [];
  // Meta-Header (Excel'e açıldığında okunur)
  lines.push(csvEscape(`Monatsbericht ${MONTHS_DE[month - 1]} ${year}`));
  lines.push(csvEscape(`Mitarbeiter: ${row.full_name}${row.personal_nr ? " (" + row.personal_nr + ")" : ""}`));
  lines.push(""); // boş satır
  lines.push(header.map(csvEscape).join(";"));

  const entryMap = new Map(row.entries.map(e => [e.date, e]));
  const daysIn = new Date(year, month, 0).getDate();
  const WD = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];

  const feiertage = row.feiertage ?? {};
  for (let d = 1; d <= daysIn; d++) {
    const iso = `${year}-${pad2(month)}-${pad2(d)}`;
    const dow = new Date(year, month - 1, d).getDay();
    const e = entryMap.get(iso);
    const autoFeiertag = !e && !!feiertage[iso];
    // Netto: Arbeit = erfasste Zeit; Urlaub/Krank/Feiertag = Gutschrift (Mo–Fr 8 Std)
    const paidAbsence = autoFeiertag || e?.day_type === "urlaub" || e?.day_type === "krank" || e?.day_type === "feiertag";
    const net = paidAbsence ? dayStdMinsOf(iso) : e ? entryNetMinutes(e) : 0;

    lines.push([
      csvEscape(row.full_name),
      csvEscape(`${pad2(d)}.${pad2(month)}.${year}`),
      csvEscape(WD[dow] ?? ""),
      csvEscape(autoFeiertag ? "Feiertag" : statusFromDayType(e?.day_type)),
      csvEscape(hhmm(e?.start_time)),
      csvEscape(hhmm(e?.end_time)),
      csvEscape(e?.break_minutes ?? ""),
      csvEscape(net > 0 ? minsToHHMM(net) : ""),
      csvEscape(net > 0 ? net : ""),
      csvEscape(e?.note ?? ""),
    ].join(";"));
  }

  // Notdienst section
  if (row.notdienst.length > 0) {
    lines.push("");
    lines.push(csvEscape("NOTDIENST"));
    lines.push(["Datum","Start","Ende","Dauer (HH:MM)","Dauer (Min)","Bezahlt","Kunde / Notiz"].map(csvEscape).join(";"));
    let ndSum = 0;
    for (const n of [...row.notdienst].sort((a, b) => a.date.localeCompare(b.date))) {
      const dur = ndDurationMinutes(n);
      ndSum += dur;
      lines.push([
        csvEscape(deDate(n.date)),
        csvEscape(hhmm(n.start_time)),
        csvEscape(hhmm(n.end_time)),
        csvEscape(minsToHHMM(dur)),
        csvEscape(dur),
        csvEscape(n.erledigt ? "Ja" : "Nein"),
        csvEscape(n.kunde ?? n.note ?? ""),
      ].join(";"));
    }
    lines.push([
      csvEscape("Summe Notdienst"), "", "",
      csvEscape(minsToHHMM(ndSum)),
      csvEscape(ndSum),
      "", "",
    ].join(";"));
  }

  // Summen (Arbeit / bezahlte Abwesenheit / Ist) — wie Bildschirm, PDF und Lohn
  const stats = monthStatsOf(year, month, row);
  lines.push("");
  for (const [label, min] of [
    ["Summe Arbeit", stats.workedMinPure],
    ["Bezahlte Abwesenheit (Urlaub/Krank/Feiertag)", stats.paidAbsenceMin],
    ["Summe Ist (Arbeit + bezahlte Abwesenheit)", stats.workedMin],
  ] as const) {
    lines.push([csvEscape(label), "", "", "", "", "", csvEscape(minsToHHMM(min)), csvEscape(min), "", ""].join(";"));
  }

  return "﻿" + lines.join("\r\n"); // UTF-8 BOM + Windows line ending
}

/** Summary mode: çalışan başına tek satır (Bulk export). */
export function buildCsvSummary(input: CsvBuildInput): string {
  const { year, month, rows } = input;
  const header = [
    "Mitarbeiter", "Email", "Personal-Nr",
    "Arbeit (HH:MM)", "Arbeit (Min)",
    "Arbeitstage", "Urlaubstage", "Krankheitstage", "Feiertage",
    "Notdienst-Einsätze", "Notdienst (HH:MM)", "Notdienst (Min)",
    "Urlaub/Krank/Feiertag (HH:MM)", "Ist (HH:MM)", "Ist (Min)",
  ];
  const lines: string[] = [];
  lines.push(csvEscape(`Monats-Übersicht ${MONTHS_DE[month - 1]} ${year}`));
  lines.push(csvEscape(`Generiert am ${new Date().toISOString().slice(0, 10)}`));
  lines.push("");
  lines.push(header.map(csvEscape).join(";"));

  for (const row of rows) {
    const s = monthStatsOf(year, month, row);

    lines.push([
      csvEscape(row.full_name),
      csvEscape(row.email ?? ""),
      csvEscape(row.personal_nr ?? ""),
      csvEscape(minsToHHMM(s.workedMinPure)),
      csvEscape(s.workedMinPure),
      csvEscape(s.arbeitenEntries),
      csvEscape(s.urlaubDays),
      csvEscape(s.krankDays),
      csvEscape(s.feiertagDays),
      csvEscape(s.ndCount),
      csvEscape(minsToHHMM(s.ndMin)),
      csvEscape(s.ndMin),
      csvEscape(minsToHHMM(s.paidAbsenceMin)),
      csvEscape(minsToHHMM(s.workedMin)),
      csvEscape(s.workedMin),
    ].join(";"));
  }

  return "﻿" + lines.join("\r\n");
}

/** Blob + filename üretir — client-side direkt indirebilir. */
export function csvDownload(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
