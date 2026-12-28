import { getDefaultForDow, type DayTimes, type StandardTimes } from "./standardTimes";
import { AUTOFILL_TAG } from "@/lib/company/monthCheck";

/**
 * Jahres-Befüllung — eine Stelle für Mitarbeiter-Einstellungen (AutoFillReports) und
 * Firma (Chef füllt das Jahr eines Mitarbeiters, /api/company/employees/[userId]/year-fill).
 * Wochenplan je Wochentag (0 = So, 1 = Mo … 6 = Sa; Sonntag nur aus eigenen Standardzeiten, nie beim Chef); Feiertage und alles, was `skip` meldet, bleiben leer.
 * Markierung "autofill": die Firma sieht, dass die Tage automatisch eingetragen wurden.
 */
export type { DayTimes };
/** Schlüssel = Wochentag wie Date.getDay() (0 = So, 1 = Mo … 6 = Sa); null/fehlend = frei */
export type WeekPlan = Partial<Record<0 | 1 | 2 | 3 | 4 | 5 | 6, DayTimes | null>>;

/** Tage, die der Chef füllen kann (Mo–Sa) */
export const WEEKDAYS: { dow: 1 | 2 | 3 | 4 | 5 | 6; label: string }[] = [
  { dow: 1, label: "Mo" }, { dow: 2, label: "Di" }, { dow: 3, label: "Mi" },
  { dow: 4, label: "Do" }, { dow: 5, label: "Fr" }, { dow: 6, label: "Sa" },
];

/** Standardzeiten als Wochenplan; freie Tage = null */
export function weekFromStandard(std: StandardTimes): WeekPlan {
  const day = (dow: number) => getDefaultForDow(dow, std);
  return { 0: day(0), 1: day(1), 2: day(2), 3: day(3), 4: day(4), 5: day(5), 6: day(6) };
}

export interface YearFillRow {
  date: string;
  day_type: "arbeiten";
  start_time: string;
  end_time: string;
  break_minutes: number;
  is_night_shift: false;
  note: null;
  tags: string[];
}

export function planYearFill(opts: {
  year: number;
  feiertage: Record<string, string>;
  week: WeekPlan;
  skip?: (date: string) => boolean;
}): YearFillRow[] {
  const { year, feiertage, week, skip } = opts;
  const rows: YearFillRow[] = [];
  for (let m = 1; m <= 12; m++) {
    const daysInMonth = new Date(year, m, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const date = `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const dow = new Date(year, m - 1, d).getDay();
      const t = week[dow as 0 | 1 | 2 | 3 | 4 | 5 | 6];
      if (!t) continue;
      if (feiertage[date]) continue;
      if (skip?.(date)) continue;
      rows.push({
        date, day_type: "arbeiten", start_time: t.start, end_time: t.end, break_minutes: t.pause,
        is_night_shift: false, note: null, tags: [AUTOFILL_TAG],
      });
    }
  }
  return rows;
}
