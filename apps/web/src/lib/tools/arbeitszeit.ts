/** Arbeitszeitrechner (/arbeitszeitrechner) — Tage, Pausen nach § 4 ArbZG, Ruhezeit nach § 5 ArbZG. */
import { ARBZG_DAY_MAX_MIN, dayMinutes } from "./ueberstunden";

export interface Tag { start: string; end: string; pause: string }

/** § 4 ArbZG: mehr als 6 bis 9 Stunden Arbeit → 30 min, mehr als 9 Stunden → 45 min */
export function mindestpause(arbeitMin: number): number {
  return arbeitMin > 9 * 60 ? 45 : arbeitMin > 6 * 60 ? 30 : 0;
}

/** Pause, die zu einer Anwesenheit (Beginn bis Ende) passt */
export function pauseFuerAnwesenheit(anwesendMin: number): number {
  if (anwesendMin <= 6 * 60) return 0;
  return anwesendMin - 30 <= 9 * 60 ? 30 : 45;
}

/** 510 → "8:30" */
export function alsStunden(min: number): string {
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
}

/** 510 → "8,50" */
export function alsDezimal(min: number): string {
  return (min / 60).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export interface TagErgebnis { arbeit: number; pauseFehlt: number; zuLang: boolean; ruheZuKurz: boolean }

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function auswertung(tage: Tag[]): TagErgebnis[] {
  return tage.map((t, i) => {
    const pause = Math.max(0, Number(t.pause) || 0);
    const arbeit = dayMinutes(t.start, t.end, pause);
    const next = tage[i + 1];
    let ruheZuKurz = false;
    if (arbeit > 0 && next && dayMinutes(next.start, next.end, 0) > 0) {
      const ende = toMin(t.end) + (toMin(t.end) < toMin(t.start) ? 24 * 60 : 0);
      ruheZuKurz = 24 * 60 + toMin(next.start) - ende < 11 * 60;
    }
    return { arbeit, pauseFehlt: Math.max(0, mindestpause(arbeit) - pause), zuLang: arbeit > ARBZG_DAY_MAX_MIN, ruheZuKurz };
  });
}
