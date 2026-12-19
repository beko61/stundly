/**
 * Supabase-Fehler → Text für die Oberfläche.
 * Eigene Trigger-Meldungen (Migration 033/041/046) sind deutsch und für den Nutzer gedacht → durchreichen.
 * Alles andere (englische Postgres-/PostgREST-Texte) → Ersatztext; das Detail geht in die Konsole.
 */
const OWN_TRIGGER_MSG = /^(Monat ist abgeschlossen|Den Bezahlt-Status setzt)/;

export function dbErrorText(err: { message?: string } | null | undefined, fallback: string): string {
  const msg = err?.message ?? "";
  if (OWN_TRIGGER_MSG.test(msg)) return msg;
  if (err) console.error("[db]", err);
  return fallback;
}
