import { describe, it, expect, beforeEach, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";

const h = vi.hoisted(() => ({ qc: undefined as unknown }));
vi.mock("@/providers/QueryProvider", () => ({ getBrowserQueryClient: () => h.qc }));

import { offlineSaveNotdienst, offlineDeleteNotdienst } from "../notdienst";
import { getOutbox } from "../outbox";

const nd = (id: string, updated_at: string) => ({ id, user_id: "u1", date: "2026-09-01", start_time: "20:00", end_time: "21:00", erledigt: false, created_at: updated_at, updated_at });

describe("Offline-Notdienst merkt sich den Serverstand", () => {
  beforeEach(() => {
    localStorage.clear();
    const qc = new QueryClient();
    qc.setQueryData(["notdienst_entries", "u1", "2026-09-01", "2026-09-30"], [nd("a", "2026-09-01T10:00:00Z")]);
    h.qc = qc;
  });

  it("bestehender Einsatz → updated_at; neu oder nicht geladen → unbekannt", () => {
    offlineSaveNotdienst("u1", "a", { date: "2026-09-01", erledigt: true });
    offlineSaveNotdienst("u1", null, { date: "2026-09-02", kunde: "K" });
    offlineDeleteNotdienst("u1", "zz");
    const base = getOutbox().map((o) => (o as { baseUpdatedAt?: string | null }).baseUpdatedAt);
    expect(base).toEqual(["2026-09-01T10:00:00Z", undefined, undefined]);
  });

  it("Löschen eines geladenen Einsatzes → updated_at", () => {
    offlineDeleteNotdienst("u1", "a");
    expect(getOutbox()).toEqual([expect.objectContaining({ kind: "nd_delete", baseUpdatedAt: "2026-09-01T10:00:00Z" })]);
  });

  it("mehrere Bereiche im Cache (Monat, Jahr) → neuester Serverstand zählt, nicht der zuerst gefundene", () => {
    const qc = h.qc as QueryClient;
    qc.setQueryData(["notdienst_entries", "u1", "2026-01-01", "2026-12-31"], [nd("a", "2026-08-01T10:00:00Z")]);
    qc.setQueryData(["notdienst_entries", "u1", "2026-08-25", "2026-09-07"], [nd("a", "2026-09-03T10:00:00Z")]);
    offlineSaveNotdienst("u1", "a", { date: "2026-09-01", erledigt: true });
    expect(getOutbox()).toEqual([expect.objectContaining({ baseUpdatedAt: "2026-09-03T10:00:00Z" })]);
  });
});
