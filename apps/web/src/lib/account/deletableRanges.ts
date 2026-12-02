import type { SupabaseClient } from "@supabase/supabase-js";
import type { MemberRange } from "@/lib/company/membership";

/**
 * "Daten zurücksetzen": welche Zeiträume darf der Nutzer selbst löschen?
 * Geschützt sind Zeiten früherer Firmen (company_memberships) und freigegebene Monate — diese
 * Einträge sind Unterlagen des Arbeitgebers. Zurück kommen die Lücken dazwischen.
 */

const addDays = (iso: string, n: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Lücken zwischen geschützten Zeiträumen (null = offenes Ende). Reine Funktion. */
export function gapsBetween(blocked: MemberRange[]): MemberRange[] {
  const sorted = [...blocked].sort((a, b) => (a.from ?? "").localeCompare(b.from ?? ""));
  const gaps: MemberRange[] = [];
  let from: string | null = null; // Beginn der nächsten Lücke
  for (const b of sorted) {
    if (b.from !== null) {
      const to = addDays(b.from, -1);
      if (from === null || from <= to) gaps.push({ from, to });
    }
    if (b.to === null) return gaps; // ab hier alles geschützt
    const next = addDays(b.to, 1);
    if (from === null || next > from) from = next;
  }
  gaps.push({ from, to: null });
  return gaps;
}

/** null = Datenbankfehler (dann lieber nichts löschen) */
export async function deletableRanges(admin: SupabaseClient, userId: string): Promise<MemberRange[] | null> {
  const [m, c] = await Promise.all([
    admin.from("company_memberships").select("visible_from, left_at").eq("user_id", userId),
    admin.from("month_closings").select("year, month").eq("user_id", userId).eq("status", "approved"),
  ]);
  if (m.error || c.error) return null;
  const blocked: MemberRange[] = [
    ...((m.data ?? []) as { visible_from: string | null; left_at: string | null }[])
      .map((r) => ({ from: r.visible_from, to: r.left_at })),
    // 6 Tage früher: Notdienst zählt zum Monat des Wochen-Sonntags
    ...((c.data ?? []) as { year: number; month: number }[]).map((r) => {
      const first = `${r.year}-${String(r.month).padStart(2, "0")}-01`;
      const last = new Date(Date.UTC(r.year, r.month, 0)).toISOString().slice(0, 10);
      return { from: addDays(first, -6), to: last };
    }),
  ];
  return gapsBetween(blocked);
}
