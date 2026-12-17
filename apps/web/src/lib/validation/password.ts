/**
 * Eine Passwort-Regel für alle Stellen (Registrieren, Zurücksetzen, Ändern, Mitarbeiter anlegen) —
 * Nutzerentscheidung 17.12.2026: "her yerde olsun".
 * 8 bis 72 Zeichen (72 = bcrypt-Grenze bei Supabase), mindestens eine Zahl oder ein Sonderzeichen.
 */
export const PASSWORD_HINT = "Mindestens 8 Zeichen, mit mindestens einer Zahl oder einem Sonderzeichen.";

export function passwordError(pw: string): string | null {
  if (pw.length < 8) return "Passwort muss mindestens 8 Zeichen lang sein.";
  if (pw.length > 72) return "Passwort darf höchstens 72 Zeichen lang sein.";
  if (!/[^A-Za-z]/.test(pw)) return "Passwort muss mindestens eine Zahl oder ein Sonderzeichen enthalten.";
  return null;
}
