/** Aktueller Monat (month 1-basiert). */
export interface Monat { year: number; month: number }

/**
 * Statische Seiten geben den Monat des Builds als `stand` an ihr Formular weiter; das Formular startet damit
 * und holt sich erst nach dem Laden den echten Monat. `new Date()` direkt im Render ergab nach einem
 * Monatswechsel anderen Text als im fertigen HTML (React-Fehler 418).
 */
export function aktuellerMonat(d: Date = new Date()): Monat {
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}
