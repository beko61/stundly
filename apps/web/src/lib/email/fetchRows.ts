/**
 * Lesen ohne stilles Abschneiden (Cron-Mails, DSGVO-Export):
 * PostgREST liefert höchstens 1000 Zeilen pro Anfrage, und sehr lange `.in()`-Listen
 * scheitern an der URL-Länge (ab ~500 IDs). Beide Helfer werfen bei jedem Lesefehler —
 * lieber abbrechen als mit unvollständigen Daten "fertig" melden.
 */

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

export const PAGE_SIZE = 1000;
export const ID_CHUNK = 100;

/** Alle Zeilen seitenweise. Die Abfrage braucht eine eindeutige Sortierung (z. B. .order("id")). */
export async function fetchAllRows<T>(query: (from: number, to: number) => Page<T>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await query(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    out.push(...rows);
    if (rows.length < PAGE_SIZE) return out;
  }
}

/** Für viele Nutzer: IDs in Blöcken (je ≤ 100), jeder Block seitenweise. */
export async function fetchForUsers<T>(
  ids: string[],
  query: (chunk: string[], from: number, to: number) => Page<T>,
): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += ID_CHUNK) {
    const chunk = ids.slice(i, i + ID_CHUNK);
    out.push(...await fetchAllRows((from, to) => query(chunk, from, to)));
  }
  return out;
}
