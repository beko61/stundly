/** Urlaubstage zwischen zwei Daten: Arbeitstage ohne Feiertage (Seite /urlaubsantrag-vorlage). */
import { addDays } from "@/lib/company/notdienstZentrale";
import { feiertageZwischen } from "./notdienstplan";

/** tageProWoche: 5 = Mo–Fr, 6 = Mo–Sa. Ungültiger Zeitraum → null. */
export function urlaubstage(von: string, bis: string, bundesland: string | null, tageProWoche: 5 | 6): number | null {
  if (!von || !bis || bis < von || addDays(von, 366) < bis) return null;
  const frei = new Set(feiertageZwischen(von, bis, bundesland).map((f) => f.date));
  let n = 0;
  for (let d = von; d <= bis; d = addDays(d, 1)) {
    const dow = new Date(`${d}T12:00:00Z`).getUTCDay() || 7;
    if (dow <= tageProWoche && !frei.has(d)) n++;
  }
  return n;
}
