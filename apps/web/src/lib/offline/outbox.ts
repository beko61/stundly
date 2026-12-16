/**
 * Offline-Outbox — Änderungen, die ohne Netz gemacht wurden, in localStorage
 * zwischenspeichern und später (OfflineSync) an Supabase senden.
 *
 * Pro Datensatz nur EIN Eintrag (key): spätere Änderungen ersetzen frühere.
 *   - Arbeitszeit: key "te:<datum>" — ein Eintrag pro Tag (unique user_id,date),
 *     deshalb Upsert/Delete über das Datum, keine IDs nötig.
 *   - Notdienst:  key "nd:<id>" — neue Einträge bekommen offline eine echte UUID,
 *     die beim Sync mitgeschickt wird (keine Temp-ID-Umschreibung).
 */

import type { TimeEntry } from "@workly/shared";
import { cachedUserId } from "./network";

export type TimeEntryRow = Omit<TimeEntry, "id" | "user_id" | "created_at" | "updated_at" | "synced_at">;
export type NotdienstRow = Record<string, unknown> & { date: string };

/**
 * baseUpdatedAt: updated_at des Server-Eintrags, den der Nutzer beim Offline-Ändern vor sich hatte.
 *   string = bekannter Stand · null = Tag war leer · undefined = unbekannt (keine Prüfung).
 * Ist der Server inzwischen neuer (z. B. Chef-Korrektur), wird nicht überschrieben (sync.ts).
 */
export type OutboxOp =
  | { kind: "te_upsert"; key: string; userId: string; date: string; row: TimeEntryRow; at: number; baseUpdatedAt?: string | null | undefined }
  | { kind: "te_delete"; key: string; userId: string; date: string; at: number; baseUpdatedAt?: string | null | undefined }
  | { kind: "nd_upsert"; key: string; userId: string; id: string; isNew: boolean; row: NotdienstRow; at: number }
  | { kind: "nd_delete"; key: string; userId: string; id: string; at: number };

export interface FailedOp { op: OutboxOp; error: string }

const OUTBOX_KEY = "stundly_outbox_v1";
const FAILED_KEY = "stundly_outbox_failed_v1";
export const OUTBOX_EVENT = "stundly-outbox-change";

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    const v = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

/** false = Speicher voll/gesperrt — die Liste bleibt im alten Stand. */
function write<T>(key: string, list: T[]): boolean {
  let ok = true;
  try {
    if (list.length) localStorage.setItem(key, JSON.stringify(list));
    else localStorage.removeItem(key);
  } catch { ok = false; }
  try { window.dispatchEvent(new Event(OUTBOX_EVENT)); } catch { /* SSR */ }
  return ok;
}

export function getOutbox(userId?: string | null): OutboxOp[] {
  const all = read<OutboxOp>(OUTBOX_KEY);
  return userId ? all.filter((o) => o.userId === userId) : all;
}

export function getFailed(userId?: string | null): FailedOp[] {
  const all = read<FailedOp>(FAILED_KEY);
  return userId ? all.filter((f) => f.op.userId === userId) : all;
}

/** Wartet für diesen Datensatz noch eine Änderung? Standard: zuletzt angemeldeter Nutzer. */
export function hasPending(key: string, userId: string | null = cachedUserId()): boolean {
  return getOutbox(userId).some((o) => o.key === key);
}

const same = (a: OutboxOp, b: OutboxOp) => a.key === b.key && a.userId === b.userId;

/**
 * Op einreihen — ersetzt eine vorhandene Op mit gleichem key (letzter Stand gewinnt).
 * Gibt false zurück, wenn der Speicher voll/gesperrt war (Änderung NICHT gesichert).
 */
export function enqueue(op: OutboxOp): boolean {
  const list = getOutbox();
  const idx = list.findIndex((o) => same(o, op));
  const prev = idx >= 0 ? list[idx] : undefined;
  let next: OutboxOp | null = op;

  if (op.kind === "nd_upsert" && prev?.kind === "nd_upsert") {
    // Änderungen zusammenführen; noch nie auf dem Server → bleibt ein Insert
    next = { ...op, isNew: prev.isNew || op.isNew, row: { ...prev.row, ...op.row } };
  } else if (op.kind === "nd_delete" && prev?.kind === "nd_upsert" && prev.isNew) {
    // Offline angelegt und offline gelöscht → Server erfährt nie davon
    next = null;
  } else if ((op.kind === "te_upsert" || op.kind === "te_delete") && (prev?.kind === "te_upsert" || prev?.kind === "te_delete")) {
    // Der Cache zeigt schon den Offline-Stand → maßgeblich bleibt der Serverstand der ersten Änderung
    next = { ...op, baseUpdatedAt: prev.baseUpdatedAt };
  }

  const rest = list.filter((o) => !same(o, op));
  if (next) {
    // Reihenfolge bewahren: an alter Position ersetzen, sonst hinten anhängen
    if (idx >= 0) rest.splice(idx, 0, next);
    else rest.push(next);
  }
  return write(OUTBOX_KEY, rest);
}

/** Nach erfolgreichem Sync entfernen — nur wenn die Op inzwischen nicht ersetzt wurde. */
export function removeOp(op: OutboxOp) {
  write(OUTBOX_KEY, getOutbox().filter((o) => !(same(o, op) && o.at === op.at)));
}

/**
 * Nach erfolgreichem Senden: eine inzwischen nachgereihte Änderung desselben Tages
 * baut auf dem eben geschriebenen Serverstand auf (sonst hielte sie den eigenen Sync für fremd).
 */
export function rebaseOp(op: OutboxOp, baseUpdatedAt: string | null | undefined) {
  const list = getOutbox();
  const i = list.findIndex((o) => same(o, op) && o.at !== op.at);
  const o = list[i];
  if (!o || (o.kind !== "te_upsert" && o.kind !== "te_delete")) return;
  list[i] = { ...o, baseUpdatedAt };
  write(OUTBOX_KEY, list);
}

export function markFailed(op: OutboxOp, error: string) {
  removeOp(op);
  write(FAILED_KEY, [...getFailed(), { op, error }]);
}

/** Fehlerliste leeren — mit userId nur die dieses Nutzers. */
export function clearFailed(userId?: string | null) {
  write(FAILED_KEY, userId ? read<FailedOp>(FAILED_KEY).filter((f) => f.op.userId !== userId) : []);
}

/** Wartende + fehlgeschlagene Änderungen löschen — mit userId nur die dieses Nutzers. */
export function clearOutbox(userId?: string | null) {
  write(OUTBOX_KEY, userId ? read<OutboxOp>(OUTBOX_KEY).filter((o) => o.userId !== userId) : []);
  clearFailed(userId);
}

/** Anzahl noch nicht übertragener (wartender + fehlgeschlagener) Änderungen. */
export function unsentCount(userId?: string | null): number {
  return getOutbox(userId).length + getFailed(userId).length;
}

/**
 * Vor dem Abmelden aufrufen (Abmelden-Knopf). Sind noch Änderungen nicht übertragen,
 * wird nachgefragt. false = Nutzer bricht ab → nicht abmelden.
 * Bei Bestätigung werden die Änderungen dieses Nutzers vom Gerät gelöscht.
 * Ohne diesen Aufruf (z. B. Sitzung abgelaufen) bleiben sie erhalten und werden nach
 * der nächsten Anmeldung desselben Nutzers gesendet.
 */
export function confirmSignOut(userId: string | null = cachedUserId()): boolean {
  const n = unsentCount(userId);
  if (n === 0) return true;
  const text = n === 1 ? "1 Änderung wurde" : `${n} Änderungen wurden`;
  const ok = window.confirm(
    `${text} noch nicht übertragen. Wenn du dich jetzt abmeldest, gehen sie verloren.\n\nTrotzdem abmelden?`,
  );
  if (ok) clearOutbox(userId);
  return ok;
}
