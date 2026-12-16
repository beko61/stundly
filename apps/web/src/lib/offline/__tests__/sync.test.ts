import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => ({
  calls: [] as { table: string; op: string; args: unknown[] }[],
  result: vi.fn(),
  session: { user: { id: "u1" } } as unknown,
}));

vi.mock("@/providers/QueryProvider", () => ({ getBrowserQueryClient: () => undefined }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { getSession: async () => ({ data: { session: h.session } }) },
    from: (table: string) => {
      // Kette: erste Methode bestimmt die Operation; awaitbar → h.result(table, op)
      const start = (op: string, args: unknown[]) => {
        h.calls.push({ table, op, args });
        const b: Record<string, unknown> = {};
        for (const m of ["eq", "select", "maybeSingle"]) {
          b[m] = (...a: unknown[]) => { h.calls.push({ table, op: m, args: a }); return b; };
        }
        b.then = (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) =>
          Promise.resolve().then(() => h.result(table, op)).then(res, rej);
        return b;
      };
      return {
        upsert: (...a: unknown[]) => start("upsert", a),
        update: (...a: unknown[]) => start("update", a),
        delete: (...a: unknown[]) => start("delete", a),
        select: (...a: unknown[]) => start("read", a),
      };
    },
  }),
}));

import { flushOutbox, CONFLICT_MSG, serverIsNewer } from "../sync";
import { enqueue, getOutbox, getFailed } from "../outbox";

const MAIN = new Set(["upsert", "update", "delete", "read"]);

const teRow = (date: string) => ({ date, day_type: "arbeiten" as const, start_time: "07:00", end_time: "16:00", break_minutes: 30, is_night_shift: false, note: null, tags: [] });

describe("flushOutbox", () => {
  beforeEach(() => {
    localStorage.clear();
    h.calls = [];
    h.session = { user: { id: "u1" } };
    h.result.mockReset().mockReturnValue({ error: null });
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
  });

  it("sendet in Reihenfolge und leert die Outbox", async () => {
    enqueue({ kind: "te_upsert", key: "te:2026-09-01", userId: "u1", date: "2026-09-01", row: teRow("2026-09-01"), at: 1 });
    enqueue({ kind: "nd_upsert", key: "nd:x", userId: "u1", id: "x", isNew: true, row: { date: "2026-09-01", kunde: "K" }, at: 2 });
    enqueue({ kind: "te_delete", key: "te:2026-09-02", userId: "u1", date: "2026-09-02", at: 3 });

    expect(await flushOutbox()).toBe(3);
    expect(getOutbox()).toEqual([]);
    const main = h.calls.filter((c) => MAIN.has(c.op));
    expect(main.map((c) => `${c.table}.${c.op}`)).toEqual(["time_entries.upsert", "notdienst_entries.upsert", "time_entries.delete"]);
    expect(main[0]!.args).toEqual([{ ...teRow("2026-09-01"), user_id: "u1" }, { onConflict: "user_id,date" }]);
    expect(main[1]!.args[0]).toMatchObject({ id: "x", user_id: "u1", kunde: "K" });
    expect(h.calls.filter((c) => c.op === "eq").map((c) => c.args)).toEqual([["user_id", "u1"], ["date", "2026-09-02"]]);
  });

  it("Netzwerkfehler → abbrechen, alles bleibt in der Outbox", async () => {
    enqueue({ kind: "te_upsert", key: "te:2026-09-01", userId: "u1", date: "2026-09-01", row: teRow("2026-09-01"), at: 1 });
    enqueue({ kind: "te_upsert", key: "te:2026-09-02", userId: "u1", date: "2026-09-02", row: teRow("2026-09-02"), at: 2 });
    h.result.mockReturnValue({ error: { message: "TypeError: Failed to fetch" } });
    expect(await flushOutbox()).toBe(0);
    expect(getOutbox()).toHaveLength(2);
    expect(h.calls.filter((c) => MAIN.has(c.op))).toHaveLength(1);
  });

  it("Serverfehler → in Fehlerliste, Rest wird trotzdem gesendet", async () => {
    enqueue({ kind: "te_upsert", key: "te:2026-09-01", userId: "u1", date: "2026-09-01", row: teRow("2026-09-01"), at: 1 });
    enqueue({ kind: "te_upsert", key: "te:2026-09-02", userId: "u1", date: "2026-09-02", row: teRow("2026-09-02"), at: 2 });
    h.result.mockReturnValueOnce({ error: { message: "new row violates check constraint" } });
    expect(await flushOutbox()).toBe(1);
    expect(getOutbox()).toEqual([]);
    expect(getFailed()).toEqual([expect.objectContaining({ error: "new row violates check constraint" })]);
  });

  it("offline oder ohne Session → nichts senden", async () => {
    enqueue({ kind: "te_upsert", key: "te:2026-09-01", userId: "u1", date: "2026-09-01", row: teRow("2026-09-01"), at: 1 });
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    expect(await flushOutbox()).toBe(0);
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
    h.session = null;
    expect(await flushOutbox()).toBe(0);
    expect(getOutbox()).toHaveLength(1);
    expect(h.calls).toEqual([]);
  });

  it("Änderungen anderer Nutzer bleiben liegen", async () => {
    enqueue({ kind: "te_upsert", key: "te:2026-09-01", userId: "u2", date: "2026-09-01", row: teRow("2026-09-01"), at: 1 });
    expect(await flushOutbox()).toBe(0);
    expect(getOutbox()).toHaveLength(1);
  });

  it("Konflikt: Server inzwischen neuer (Chef-Korrektur) → nicht überschreiben, in Fehlerliste", async () => {
    enqueue({ kind: "te_upsert", key: "te:2026-09-01", userId: "u1", date: "2026-09-01", row: teRow("2026-09-01"), at: 1, baseUpdatedAt: "2026-09-01T10:00:00Z" });
    h.result.mockImplementation((_t: string, op: string) =>
      op === "read" ? { data: { updated_at: "2026-09-02T08:00:00Z" }, error: null } : { data: null, error: null });
    expect(await flushOutbox()).toBe(0);
    expect(h.calls.filter((c) => c.op === "upsert")).toEqual([]);
    expect(getOutbox()).toEqual([]);
    expect(getFailed()).toEqual([expect.objectContaining({ error: CONFLICT_MSG })]);
  });

  it("kein Konflikt: Server unverändert → senden", async () => {
    enqueue({ kind: "te_upsert", key: "te:2026-09-01", userId: "u1", date: "2026-09-01", row: teRow("2026-09-01"), at: 1, baseUpdatedAt: "2026-09-01T10:00:00Z" });
    h.result.mockImplementation((_t: string, op: string) =>
      op === "read" ? { data: { updated_at: "2026-09-01T10:00:00Z" }, error: null } : { data: { updated_at: "2026-09-03T00:00:00Z" }, error: null });
    expect(await flushOutbox()).toBe(1);
    expect(getFailed()).toEqual([]);
  });

  it("Löschen eines inzwischen geänderten Tages → nicht löschen", async () => {
    enqueue({ kind: "te_delete", key: "te:2026-09-01", userId: "u1", date: "2026-09-01", at: 1, baseUpdatedAt: "2026-09-01T10:00:00Z" });
    h.result.mockImplementation((_t: string, op: string) =>
      op === "read" ? { data: { updated_at: "2026-09-05T10:00:00Z" }, error: null } : { data: null, error: null });
    expect(await flushOutbox()).toBe(0);
    expect(h.calls.filter((c) => c.op === "delete")).toEqual([]);
    expect(getFailed()).toHaveLength(1);
  });

  it("serverIsNewer: Regeln", () => {
    expect(serverIsNewer(null, null, "te_upsert")).toBe(false);             // war leer, ist leer
    expect(serverIsNewer("2026-09-01T00:00:00Z", null, "te_upsert")).toBe(true); // war leer, jetzt angelegt
    expect(serverIsNewer(null, "2026-09-01T00:00:00Z", "te_upsert")).toBe(true); // inzwischen gelöscht
    expect(serverIsNewer(null, "2026-09-01T00:00:00Z", "te_delete")).toBe(false);
    expect(serverIsNewer("2026-09-01T00:00:00Z", "2026-09-01T00:00:00+00:00", "te_upsert")).toBe(false);
  });
});
