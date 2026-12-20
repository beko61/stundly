import { URLAUB_TAGS } from "@/lib/vacation/urlaubArt";

/**
 * Kürzel auf Stundenzetteln → Tagesart. Einzige Quelle für beide Foto-Scans (eigener Zettel + Firma).
 * Arbeitstage mit Zusatz (ND, G, T, S) behalten ihre Stunden, das Kürzel wird nur als Text mitgeführt.
 */
export type ScanDayType = "arbeiten" | "urlaub" | "krank" | "feiertag" | "frei";
export interface ScanDay { day_type: ScanDayType; tags: string[]; label: string; zusatz: string | null }

const work = (zusatz: string | null): ScanDay => ({ day_type: "arbeiten", tags: [], label: zusatz ?? "Arbeit", zusatz });

const CODES: Record<string, ScanDay> = {
  A:  work(null),
  U:  { day_type: "urlaub",   tags: [], label: "Urlaub",   zusatz: null },
  K:  { day_type: "krank",    tags: [], label: "Krank",    zusatz: null },
  F:  { day_type: "feiertag", tags: [], label: "Feiertag", zusatz: null },
  // wie "Überstundenabbau" auf der Urlaubsseite: Soll bleibt, Überstunden sinken
  Z:  { day_type: "frei", tags: [URLAUB_TAGS.ueberstundenabbau], label: "Zeitausgleich", zusatz: null },
  ND: work("Notdienst"),
  G:  work("Geschäftsreise"),
  T:  work("Training / Seminar"),
  S:  work("Sonstiges"),
};

/** Unbekanntes oder fehlendes Kürzel = Arbeitstag (wird vor dem Speichern angezeigt). */
export function scanDay(code: unknown): ScanDay {
  return CODES[String(code ?? "A").trim().toUpperCase()] ?? CODES["A"]!;
}

/**
 * Könnte ein Notdienst sein: Kürzel ND oder Arbeit am Wochenende ohne Kürzel. Notdienste werden unter
 * "Notdienst" erfasst — hier ungefragt übernommen, zählten die Stunden doppelt.
 */
export function maybeNotdienst(code: unknown, date: string): boolean {
  const d = scanDay(code);
  if (d.day_type !== "arbeiten") return false;
  if (d.zusatz) return d.zusatz === "Notdienst";
  const [y = 0, m = 0, t = 0] = date.split("-").map(Number);
  return [0, 6].includes(new Date(y, m - 1, t).getDay());
}

/** Teil des KI-Auftrags: erlaubte Werte für "typ". */
export const CODE_PROMPT = `Typ (genau einer dieser Werte):
"A" = gearbeitet, "U" = Urlaub, "K" = krank, "F" = Feiertag, "Z" = Zeitausgleich/Überstundenabbau,
"ND" = Notdienst/Rufbereitschaft, "G" = Geschäftsreise, "T" = Training/Seminar/Schulung, "S" = Sonstiges.
Das Kürzel steht meist in einer eigenen Spalte (z. B. "Abwesenheit" oder "Bemerkung") in derselben Zeile wie der Tag. Hat der Zettel eine eigene Legende, gilt deren Bedeutung. Ohne Kürzel: "A". Erfinde kein Kürzel.
Bei U, K, F und Z die Zeiten als "" und Pause 0, auch wenn auf dem Zettel Zeiten eingetragen sind. Bei ND, G, T und S die Zeiten normal übernehmen.`;
