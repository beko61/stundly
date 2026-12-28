/**
 * Kullanıcı tarafından özelleştirilebilir Standard-Arbeitszeiten.
 *
 * Mo-Do ve Fr için ayrı start / end / pause değerleri tutulur. Bu ayarlar
 * iki yerde kullanılır:
 *   1. TimeEntryModal → yeni Arbeiten entry default'u
 *   2. AutoFillReports → "Jahr komplett befüllen" butonu
 *
 * localStorage'da kopya (senkron okuma, offline). Kalıcı kaynak profiles.standard_times
 * (Migration 040) — kaydetme/eşitleme: lib/utils/standardTimesSync.ts.
 */

export interface DayTimes { start: string; end: string; pause: number }

/** Alle Wochentage in Anzeige-Reihenfolge; dow wie Date.getDay() (0 = So) */
export const WEEK_ORDER: { dow: number; label: string }[] = [
  { dow: 1, label: "Mo" }, { dow: 2, label: "Di" }, { dow: 3, label: "Mi" }, { dow: 4, label: "Do" },
  { dow: 5, label: "Fr" }, { dow: 6, label: "Sa" }, { dow: 0, label: "So" },
];

export interface StandardTimes {
  monThuStart: string;  // "HH:MM"
  monThuEnd:   string;
  monThuPause: number;  // dakika
  friStart:    string;
  friEnd:      string;
  friPause:    number;
  /** Jeder Tag einzeln (Index = Date.getDay(), null = frei). Fehlt es, gelten Mo–Do / Fr oben. */
  days?: (DayTimes | null)[];
}

export const DEFAULT_STANDARD_TIMES: StandardTimes = {
  monThuStart: "07:45",
  monThuEnd:   "17:00",
  monThuPause: 60,
  friStart:    "07:45",
  friEnd:      "14:30",
  friPause:    30,
};

const LS_KEY = "workly_standard_times_v1";

export function getStandardTimes(): StandardTimes {
  if (typeof window === "undefined") return DEFAULT_STANDARD_TIMES;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return DEFAULT_STANDARD_TIMES;
    const parsed = JSON.parse(raw) as Partial<StandardTimes>;
    return { ...DEFAULT_STANDARD_TIMES, ...parsed };
  } catch {
    return DEFAULT_STANDARD_TIMES;
  }
}

export function setStandardTimes(t: StandardTimes): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(t));
    // Cross-tab sync için storage event firewall
    window.dispatchEvent(new StorageEvent("storage", {
      key: LS_KEY,
      newValue: JSON.stringify(t),
    }));
  } catch { /* ignore quota errors */ }
}

/** Freier Tag in den Standardzeiten: Beginn = Ende (z. B. 00:00–00:00) oder leeres Feld. */
export function isFreeDay(start: string, end: string): boolean {
  return !start || !end || start === end;
}

/**
 * Zeiten eines Wochentags — einzige Stelle, die `days` bzw. Mo–Do/Fr liest.
 * dow: 0=So ... 6=Sa (JS Date.getDay() ile uyumlu). Freier Tag → null (ohne `days` auch Sa/So).
 */
export function getDefaultForDow(
  dow: number,
  t: StandardTimes = DEFAULT_STANDARD_TIMES,
): DayTimes | null {
  if (t.days) return t.days[dow] ?? null;
  if (dow < 1 || dow > 5) return null; // Sa/So
  const d = dow === 5
    ? { start: t.friStart, end: t.friEnd, pause: t.friPause }
    : { start: t.monThuStart, end: t.monThuEnd, pause: t.monThuPause };
  return isFreeDay(d.start, d.end) ? null : d;
}

/** Vorgabe für einen neuen Eintrag: Zeiten des Tags; an freien Tagen die des ersten Arbeitstags. */
export function defaultTimesFor(dow: number, t: StandardTimes): DayTimes {
  const first = WEEK_ORDER.map((d) => getDefaultForDow(d.dow, t)).find(Boolean);
  return getDefaultForDow(dow, t) ?? first ?? getDefaultForDow(1)!;
}

/**
 * Standardzeiten aus 7 einzelnen Tagen. Mo–Do/Fr werden mitgeführt (ältere App-Version auf einem
 * anderen Gerät). Reichen Mo–Do/Fr aus (Mo–Do gleich, Sa/So frei), entfällt `days`.
 */
export function withDays(days: (DayTimes | null)[]): StandardTimes {
  const free = { start: "00:00", end: "00:00", pause: 0 };
  const mo = days[1] ?? free;
  const fr = days[5] ?? free;
  const same = (a: DayTimes | null | undefined) => JSON.stringify(a ?? free) === JSON.stringify(mo);
  const simple = same(days[2]) && same(days[3]) && same(days[4]) && !days[6] && !days[0];
  return {
    monThuStart: mo.start, monThuEnd: mo.end, monThuPause: mo.pause,
    friStart: fr.start, friEnd: fr.end, friPause: fr.pause,
    ...(simple ? {} : { days }),
  };
}

export const STANDARD_TIMES_LS_KEY = LS_KEY;

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/** Netto-Minuten eines Standardtags (Ende − Beginn − Pause); ≤ 0 = ungültig. */
export function dayNetMinutes(start: string, end: string, pause: number): number {
  return toMin(end) - toMin(start) - pause;
}

/** Netto-Wochenminuten der Standardzeiten: Summe der 7 Tage (frei = 0, Nachtschicht über Mitternacht zählt voll). */
export function weeklyNetMinutes(t: StandardTimes): number {
  return WEEK_ORDER.reduce((sum, { dow }) => {
    const d = getDefaultForDow(dow, t);
    if (!d) return sum;
    return sum + dayNetMinutes(d.start, d.end, d.pause) + (d.end < d.start ? 1440 : 0);
  }, 0);
}

/**
 * Soll/Monat aus den Standardzeiten — gleiche Formel wie beim Firmenvertrag
 * (Wochenstunden × 52 / 12, Migration 033). Wer seine Standardtage arbeitet, hat im Jahresmittel
 * 0 Überstunden (einzelne Monate schwanken mit der Zahl der Arbeitstage).
 */
export function monthlyTargetHoursFromStandard(t: StandardTimes): number {
  return Math.round((weeklyNetMinutes(t) / 60) * 52 / 12 * 100) / 100;
}
