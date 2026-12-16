import { calculateWorkDuration } from "@workly/shared";
import { formatDur } from "@/lib/utils/formatDur";

/**
 * Prüft Beginn/Ende/Pause eines Arbeitszeit-Eintrags (Audit 16.12.2026, #1).
 * Gleiche Regeln wie die DB-Prüfung in Migration 047 (time_entries_break_*).
 * Nachtschicht über Mitternacht (22:00–06:00) ist gültig.
 *
 * @returns deutsche Fehlermeldung oder null, wenn alles passt
 */
export function validateWorkTimes(start: string, end: string, breakMinutes: number): string | null {
  if (!start || !end) return "Bitte Beginn und Ende eintragen.";
  if (!Number.isFinite(breakMinutes) || breakMinutes < 0) return "Die Pause darf nicht negativ sein.";
  if (start.slice(0, 5) === end.slice(0, 5)) return "Beginn und Ende sind gleich — bitte die Zeiten prüfen.";
  const total = calculateWorkDuration(start, end, 0).total_minutes;
  if (breakMinutes >= total) {
    return `Die Pause (${breakMinutes} Min.) ist so lang wie die Arbeitszeit (${formatDur(total)}) oder länger — bitte korrigieren.`;
  }
  return null;
}
