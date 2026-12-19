import { describe, it, expect, beforeEach, vi } from "vitest";
import { enqueue, getOutbox, removeOp, markFailed, getFailed, clearOutbox, hasPending, confirmSignOut, rebaseOp, type OutboxOp } from "../outbox";
import { rememberUserId } from "../network";

const te = (date: string, start: string, at = Date.now()): OutboxOp => ({
  kind: "te_upsert", key: `te:${date}`, userId: "u1", date, at,
  row: { date, day_type: "arbeiten", start_time: start, end_time: "16:00", break_minutes: 30, is_night_shift: false, note: null, tags: [] },
});
const nd = (id: string, isNew: boolean, row: Record<string, unknown>, at = Date.now()): OutboxOp => ({
  kind: "nd_upsert", key: `nd:${id}`, userId: "u1", id, isNew, row: { date: "2026-09-28", ...row }, at,
});

describe("offline outbox", () => {
  beforeEach(() => { localStorage.clear(); });

  it("gleicher Tag: letzte Änderung gewinnt, Position bleibt", () => {
    enqueue(te("2026-09-01", "07:00"));
    enqueue(te("2026-09-02", "07:00"));
    enqueue(te("2026-09-01", "08:00"));
    const list = getOutbox();
    expect(list.map((o) => o.key)).toEqual(["te:2026-09-01", "te:2026-09-02"]);
    expect(list[0]!.kind === "te_upsert" && list[0]!.row.start_time).toBe("08:00");
  });

  it("Notdienst: offline angelegt + geändert → bleibt Insert mit zusammengeführten Feldern", () => {
    enqueue(nd("a", true, { kunde: "Kraft", problem: "Heizung" }));
    enqueue(nd("a", false, { erledigt: true }));
    const [op] = getOutbox();
    expect(op).toMatchObject({ kind: "nd_upsert", isNew: true, row: { kunde: "Kraft", problem: "Heizung", erledigt: true } });
  });

  it("Notdienst: offline angelegt + offline gelöscht → nichts senden", () => {
    enqueue(nd("a", true, { kunde: "Kraft" }));
    enqueue({ kind: "nd_delete", key: "nd:a", userId: "u1", id: "a", at: Date.now() });
    expect(getOutbox()).toEqual([]);
  });

  it("Notdienst: bestehender Eintrag gelöscht → Delete bleibt", () => {
    enqueue(nd("b", false, { erledigt: true }));
    enqueue({ kind: "nd_delete", key: "nd:b", userId: "u1", id: "b", at: Date.now() });
    expect(getOutbox()).toEqual([expect.objectContaining({ kind: "nd_delete", id: "b" })]);
  });

  it("removeOp entfernt nur die gesendete Version (nicht eine neuere)", () => {
    const first = te("2026-09-01", "07:00", 1);
    enqueue(first);
    enqueue(te("2026-09-01", "09:00", 2)); // während des Sync geändert
    removeOp(first);
    expect(hasPending("te:2026-09-01")).toBe(true);
  });

  it("markFailed verschiebt in die Fehlerliste; filtert nach User", () => {
    const op = te("2026-09-01", "07:00");
    enqueue(op);
    enqueue({ ...te("2026-09-03", "07:00"), userId: "u2" });
    expect(getOutbox("u1")).toHaveLength(1);
    markFailed(op, "violates check");
    expect(getOutbox("u1")).toHaveLength(0);
    expect(getFailed()).toEqual([{ op, error: "violates check" }]);
    clearOutbox();
    expect(getOutbox()).toEqual([]);
    expect(getFailed()).toEqual([]);
  });

  it("pro Nutzer getrennt: gleicher Tag zweier Nutzer ersetzt sich nicht", () => {
    enqueue(te("2026-09-01", "07:00"));
    enqueue({ ...te("2026-09-01", "09:00"), userId: "u2" });
    expect(getOutbox("u1")).toHaveLength(1);
    expect(getOutbox("u2")).toHaveLength(1);
    expect(hasPending("te:2026-09-01", "u1")).toBe(true);
    expect(hasPending("te:2026-09-02", "u2")).toBe(false);
    rememberUserId("u3");
    expect(hasPending("te:2026-09-01")).toBe(false); // Standard: angemeldeter Nutzer
    rememberUserId(null);
  });

  it("clearOutbox(userId) löscht nur die Änderungen dieses Nutzers", () => {
    const a = te("2026-09-01", "07:00");
    enqueue(a);
    enqueue({ ...te("2026-09-02", "07:00"), userId: "u2" });
    markFailed(a, "x");
    clearOutbox("u1");
    expect(getOutbox().map((o) => o.userId)).toEqual(["u2"]);
    expect(getFailed()).toEqual([]);
  });

  it("confirmSignOut: ohne offene Änderungen kein Dialog; abgebrochen → nichts gelöscht; bestätigt → gelöscht", () => {
    const confirm = vi.spyOn(window, "confirm");
    expect(confirmSignOut("u1")).toBe(true);
    expect(confirm).not.toHaveBeenCalled();

    enqueue(te("2026-09-01", "07:00"));
    confirm.mockReturnValueOnce(false);
    expect(confirmSignOut("u1")).toBe(false);
    expect(getOutbox("u1")).toHaveLength(1);

    confirm.mockReturnValueOnce(true);
    expect(confirmSignOut("u1")).toBe(true);
    expect(getOutbox("u1")).toEqual([]);
    confirm.mockRestore();
  });

  it("Arbeitszeit: zweite Offline-Änderung behält den Serverstand der ersten; rebaseOp setzt ihn neu", () => {
    const first = { ...te("2026-09-01", "07:00", 1), baseUpdatedAt: "2026-09-01T10:00:00Z" } as unknown as OutboxOp;
    enqueue(first);
    enqueue({ ...te("2026-09-01", "08:00", 2), baseUpdatedAt: undefined } as unknown as OutboxOp);
    expect(getOutbox()[0]).toMatchObject({ baseUpdatedAt: "2026-09-01T10:00:00Z", at: 2 });
    rebaseOp(first, "2026-09-02T00:00:00Z");
    expect(getOutbox()[0]).toMatchObject({ baseUpdatedAt: "2026-09-02T00:00:00Z", at: 2 });
  });

  it("Notdienst: zweite Offline-Änderung behält den Serverstand der ersten; rebaseOp setzt ihn neu", () => {
    const first = { ...nd("b", false, { erledigt: true }, 1), baseUpdatedAt: "2026-09-01T10:00:00Z" } as OutboxOp;
    enqueue(first);
    enqueue(nd("b", false, { kunde: "K" }, 2));
    expect(getOutbox()[0]).toMatchObject({ baseUpdatedAt: "2026-09-01T10:00:00Z", at: 2, row: { erledigt: true, kunde: "K" } });
    rebaseOp(first, "2026-09-02T00:00:00Z");
    expect(getOutbox()[0]).toMatchObject({ baseUpdatedAt: "2026-09-02T00:00:00Z", at: 2 });
    enqueue({ kind: "nd_delete", key: "nd:b", userId: "u1", id: "b", at: 3 });
    expect(getOutbox()[0]).toMatchObject({ kind: "nd_delete", baseUpdatedAt: "2026-09-02T00:00:00Z" });
  });
});
