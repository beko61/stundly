import { createClient } from "@/lib/supabase/client";
import { getBrowserQueryClient } from "@/providers/QueryProvider";
import { getOutbox, markFailed, rebaseOp, removeOp, type OutboxOp } from "./outbox";
import { isNetworkError, isOffline } from "./network";

type Supa = ReturnType<typeof createClient>;

/** Fehlertext in der "nicht übertragen"-Liste, wenn der Server inzwischen einen neueren Stand hat. */
export const CONFLICT_MSG = "inzwischen geändert (z. B. vom Chef) – nicht überschrieben";

/**
 * Hat sich der Datensatz auf dem Server seit der Offline-Änderung geändert?
 * base null = Tag war leer · string = bekannter updated_at. Ein Löschen auf dem Server zählt auch.
 */
export function serverIsNewer(server: string | null | undefined, base: string | null, kind: OutboxOp["kind"]): boolean {
  if (!server) return base !== null && (kind === "te_upsert" || kind === "nd_upsert");
  if (base === null) return true;
  return Date.parse(server) > Date.parse(base);
}

/** Aktueller updated_at des Datensatzes auf dem Server (null = existiert nicht). */
function readUpdatedAt(supabase: Supa, userId: string, op: OutboxOp) {
  return op.kind === "te_upsert" || op.kind === "te_delete"
    ? supabase.from("time_entries").select("updated_at").eq("user_id", userId).eq("date", op.date).maybeSingle()
    : supabase.from("notdienst_entries").select("updated_at").eq("id", op.id).maybeSingle();
}

function exec(supabase: Supa, userId: string, op: OutboxOp) {
  switch (op.kind) {
    case "te_upsert":
      return supabase.from("time_entries").upsert({ ...op.row, user_id: userId }, { onConflict: "user_id,date" }).select("updated_at").maybeSingle();
    case "te_delete":
      return supabase.from("time_entries").delete().eq("user_id", userId).eq("date", op.date);
    case "nd_upsert":
      // Neu: mit der offline vergebenen UUID anlegen (upsert → doppelter Sync ist harmlos)
      return op.isNew
        ? supabase.from("notdienst_entries").upsert({ ...op.row, id: op.id, user_id: userId }).select("updated_at").maybeSingle()
        : supabase.from("notdienst_entries").update(op.row).eq("id", op.id).select("updated_at").maybeSingle();
    case "nd_delete":
      return supabase.from("notdienst_entries").delete().eq("id", op.id);
  }
}

let running: Promise<number> | null = null;

/**
 * Wartende Änderungen der Reihe nach senden. Netzwerkfehler → abbrechen (später erneut).
 * Serverfehler (z. B. Constraint) → Op in "fehlgeschlagen" verschieben, weiter mit der nächsten.
 * Gibt die Zahl übertragener Änderungen zurück.
 */
export function flushOutbox(): Promise<number> {
  if (running) return running;
  running = (async () => {
    if (isOffline() || getOutbox().length === 0) return 0;
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return 0; // Token-Refresh noch nicht möglich / ausgeloggt → später

    let synced = 0;
    let failedNow = 0;
    for (const op of getOutbox(userId)) {
      try {
        // Konfliktprüfung: nicht über einen neueren Serverstand (z. B. Chef-Korrektur) schreiben
        if (op.baseUpdatedAt !== undefined) {
          const { data: cur, error: readErr } = await readUpdatedAt(supabase, userId, op);
          if (readErr) {
            if (isNetworkError(readErr)) break;
            markFailed(op, readErr.message);
            failedNow++;
            continue;
          }
          if (serverIsNewer((cur as { updated_at?: string } | null)?.updated_at, op.baseUpdatedAt, op.kind)) {
            markFailed(op, CONFLICT_MSG);
            failedNow++;
            continue;
          }
        }
        const { data, error } = await exec(supabase, userId, op);
        if (error) {
          if (isNetworkError(error)) break;
          markFailed(op, error.message);
          failedNow++;
          continue;
        }
        if (op.kind === "te_upsert" || op.kind === "nd_upsert") rebaseOp(op, (data as { updated_at?: string } | null)?.updated_at);
        else if (op.kind === "te_delete") rebaseOp(op, null);
        removeOp(op);
        synced++;
      } catch (e) {
        if (isNetworkError(e)) break;
        markFailed(op, e instanceof Error ? e.message : String(e));
        failedNow++;
      }
    }

    // Auch bei fehlgeschlagenen Ops neu laden — sonst bleibt die optimistische _pending-Zeile im Cache stehen
    if (synced > 0 || failedNow > 0) {
      const qc = getBrowserQueryClient();
      void qc?.invalidateQueries({ queryKey: ["time_entries", userId] });
      void qc?.invalidateQueries({ queryKey: ["time_entries_range", userId] });
      void qc?.invalidateQueries({ queryKey: ["notdienst_entries", userId] });
    }
    return synced;
  })().finally(() => { running = null; });
  return running;
}
