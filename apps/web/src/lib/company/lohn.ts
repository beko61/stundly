/**
 * Lohn-Vorbereitung (Firmen-Panel Phase D): eine Zeile pro Mitarbeiter und Monat —
 * genau das, was das Lohnbüro / der Steuerberater braucht. Gleiche Rechnung wie beim
 * Mitarbeiter (calcMonthStats: Feiertage seines Bundeslands, Notdienst per Wochen-Sonntag).
 * Reine Funktionen.
 */

import type { TimeEntry } from "@workly/shared";
import { calcMonthStats } from "@/lib/utils/monthStats";
import { notdienstBelongsToMonth } from "@/lib/utils/weekMonth";
import { inRanges, overlaps, type MemberRange } from "./membership";

export interface LohnEmployee {
  user_id:     string;
  name:        string;
  personal_nr: string | null;
  targetHours: number;                    // Soll pro Monat (Vertrag > Lohn-Einstellung > 174)
  feiertage:   Record<string, string>;    // Feiertage seines Bundeslands (Jahr)
  window?:     MemberRange;               // Ein-/Austritt mitten im Monat → Soll anteilig
  hinweis?:    "ausgeschieden" | "gelöscht" | null;
}

export interface LohnNd { user_id: string; date: string; start_time: string | null; end_time: string | null; erledigt: boolean | null }

export interface LohnRow {
  user_id:      string;
  name:         string;
  personal_nr:  string | null;
  status:       "approved" | "submitted" | null;
  sollMin:      number;
  arbeitMin:    number;   // nur Arbeit
  bezahltAbwMin: number;  // Urlaub + Krank + Feiertag (Sollstunden)
  istMin:       number;   // Arbeit + bezahlte Abwesenheit
  ndCount:      number;
  ndMin:        number;
  ndOffen:      number;
  diffMin:      number;   // ist + Notdienst − Soll
  urlaubDays:   number;
  krankDays:    number;
  feiertagDays: number;
  pauschaleSum: number | null;   // Notdienste des VORMONATS × Pauschale (wie im Gehalt des Mitarbeiters)
  hinweis?:     "ausgeschieden" | "gelöscht" | null;
}

/**
 * Zeitraum, in dem der Mitarbeiter in diesem Monat zur Firma gehörte (null = ohne Grenze).
 * Untergrenze = Beitritt (joined_at) — außer es gibt im Monat sichtbare Einträge vor dem Beitritt
 * (firstEntry, z. B. Foto-Import der Vorgeschichte): dann zählt wie bisher visible_from (meist voller Monat).
 */
export function memberWindow(
  ranges: MemberRange[], contractStart: string | null, first: string, last: string, firstEntry: string | null = null,
): MemberRange {
  const hit = ranges.filter((r) => overlaps([r], first, last));
  const lower = (r: MemberRange) => !r.joined || (firstEntry !== null && firstEntry < r.joined) ? r.from
    : r.from !== null && r.from > r.joined ? r.from : r.joined;
  const froms = hit.map(lower).sort();
  const tos = hit.map((r) => r.to).sort();
  let from = hit.some((r) => lower(r) === null) ? null : froms[0] ?? null;
  const to = hit.some((r) => r.to === null) ? null : tos[tos.length - 1] ?? null;
  if (contractStart && (from === null || contractStart > from)) from = contractStart;
  return { from, to };
}

/** Löschung beendet die Zugehörigkeit wie ein Austritt → Obergrenze = Löschdatum */
export function clipRanges(ranges: MemberRange[], deletedOn: string | null): MemberRange[] {
  return ranges.map((r) => deletedOn && (r.to === null || deletedOn < r.to) ? { ...r, to: deletedOn } : r);
}

/** Frühestes Datum im Monat [first, last] (eigene Einträge: Zeiten, Notdienst) — für memberWindow */
export function firstDateIn(dates: string[], first: string, last: string): string | null {
  let min: string | null = null;
  for (const d of dates) if (d >= first && d <= last && (min === null || d < min)) min = d;
  return min;
}

/**
 * Soll eines Mitarbeiters im Monat — eine Rechnung für Lohn-Vorbereitung, Detailseite und DATEV/PDF:
 * Ein-/Austritt bzw. Löschung mitten im Monat → anteilig (Eintritt nur ohne frühere Einträge im Monat).
 * Monat ganz nach dem Austritt bzw. der Löschung → kein Soll (Jahresbericht: Monate außerhalb der Zugehörigkeit).
 */
export function memberSoll(input: {
  targetHours: number; feiertage: Record<string, string>; year: number; month: number;
  ranges: MemberRange[]; deletedOn: string | null; contractStart: string | null; entryDates: string[];
}): { targetHours: number; feiertage: Record<string, string> } {
  const { year, month } = input;
  const pad = (n: number) => String(n).padStart(2, "0");
  const first = `${year}-${pad(month)}-01`;
  const last = `${year}-${pad(month)}-${pad(new Date(year, month, 0).getDate())}`;
  const ranges = clipRanges(input.ranges, input.deletedOn);
  if (ranges.length > 0 && !overlaps(ranges, first, last)) return { targetHours: 0, feiertage: {} };
  const win = memberWindow(ranges, input.contractStart, first, last,
    firstDateIn(input.entryDates, first, last));
  return sollForWindow(input.targetHours, input.feiertage, year, month, win);
}

/** Ein-/Austritt mitten im Monat: Soll anteilig nach Werktagen (Mo–Fr), Feiertage nur im Zeitraum. */
export function sollForWindow(
  targetHours: number, feiertage: Record<string, string>, year: number, month: number, win: MemberRange,
): { targetHours: number; feiertage: Record<string, string> } {
  const days = new Date(year, month, 0).getDate();
  const iso = (d: number) => `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  if ((win.from === null || win.from <= iso(1)) && (win.to === null || win.to >= iso(days))) {
    return { targetHours, feiertage };
  }
  let total = 0, inside = 0;
  for (let d = 1; d <= days; d++) {
    const dow = new Date(year, month - 1, d).getDay();
    if (dow === 0 || dow === 6) continue;
    total++;
    if (inRanges(iso(d), [win])) inside++;
  }
  return {
    targetHours: targetHours * inside / total,
    feiertage: Object.fromEntries(Object.entries(feiertage).filter(([d]) => inRanges(d, [win]))),
  };
}

export function computeLohnRows(input: {
  employees: LohnEmployee[];
  entries:   (TimeEntry & { user_id: string })[];
  ndEntries: LohnNd[];
  closings:  Map<string, "approved" | "submitted">;
  year:      number;
  month:     number;
  pauschale: number | null;
}): LohnRow[] {
  const { employees, entries, ndEntries, closings, year, month, pauschale } = input;
  const prefix = `${year}-${String(month).padStart(2, "0")}-`;
  const prev = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
  return employees.map((emp) => {
    const own = entries.filter((e) => e.user_id === emp.user_id && e.date.startsWith(prefix));
    const nd = ndEntries.filter((n) => n.user_id === emp.user_id && notdienstBelongsToMonth(n.date, year, month));
    const soll = emp.window
      ? sollForWindow(emp.targetHours, emp.feiertage, year, month, emp.window)
      : { targetHours: emp.targetHours, feiertage: emp.feiertage };
    const s = calcMonthStats({
      entries: own, ndEntries: nd, feiertage: soll.feiertage, year, month, targetHoursPerMonth: soll.targetHours,
    });
    return {
      user_id: emp.user_id, name: emp.name, personal_nr: emp.personal_nr,
      status: closings.get(emp.user_id) ?? null,
      sollMin: Math.round(s.targetMin),
      arbeitMin: s.workedMinPure,
      bezahltAbwMin: s.paidAbsenceMin,
      istMin: s.workedMin,
      ndCount: s.ndCount,
      ndMin: s.ndMin,
      ndOffen: s.ndCount - s.ndPaid,
      diffMin: Math.round(s.diffMin),
      urlaubDays: s.urlaubDays,
      krankDays: s.krankDays,
      feiertagDays: s.feiertagDays,
      // Gehalt zahlt die Notdienste des Vormonats (Sonntag-Regel) → Pauschale ebenso
      pauschaleSum: pauschale != null
        ? Math.round(ndEntries.filter((n) => n.user_id === emp.user_id && notdienstBelongsToMonth(n.date, prev.y, prev.m)).length * pauschale * 100) / 100
        : null,
      hinweis: emp.hinweis ?? null,
    };
  });
}

/** "12:30" / "-3:15" — Stunden:Minuten, wie Lohnprogramme es erwarten */
export function hm(min: number): string {
  const sign = min < 0 ? "-" : "";
  const a = Math.abs(Math.round(min));
  return `${sign}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`;
}

/** Dezimalstunden mit Komma: 750 → "12,50" */
export function dec(min: number): string {
  return (Math.round(min / 60 * 100) / 100).toFixed(2).replace(".", ",");
}

export const STATUS_LABEL = { approved: "freigegeben", submitted: "eingereicht" } as const;

/** CSV (Semikolon, BOM) — Stunden als Dezimalzahl, damit Excel/Lohnprogramme rechnen können */
export function lohnCsv(rows: LohnRow[]): string {
  const esc = (v: string | null) => {
    const s = v ?? "";
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const eur = (v: number | null) => (v == null ? "" : v.toFixed(2).replace(".", ","));
  const head = [
    "Personalnr.", "Mitarbeiter", "Status", "Soll (h)", "Arbeit (h)", "Urlaub/Krank/Feiertag (h)", "Ist gesamt (h)",
    "Notdienst (h)", "Notdienst-Einsätze", "davon unbezahlt", "Über-/Unterstunden (h)", "Urlaubstage", "Krankheitstage",
    "Feiertage", "Notdienst-Pauschale (€)",
  ];
  const lines = rows.map((r) => [
    esc(r.personal_nr), esc(r.name), r.status ? STATUS_LABEL[r.status] : "offen",
    dec(r.sollMin), dec(r.arbeitMin), dec(r.bezahltAbwMin), dec(r.istMin), dec(r.ndMin), r.ndCount, r.ndOffen,
    dec(r.diffMin), r.urlaubDays, r.krankDays, r.feiertagDays, eur(r.pauschaleSum),
  ].join(";"));
  return "﻿" + [head.join(";"), ...lines].join("\r\n") + "\r\n";
}
