import { describe, it, expect, beforeEach } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import type { TimeEntry } from "@workly/shared";
import { offlineUpsertTimeEntry, offlineDeleteTimeEntry } from "../timeEntries";
import { getOutbox } from "../outbox";

const row = (date: string) => ({ date, day_type: "arbeiten" as const, start_time: "07:00", end_time: "16:00", break_minutes: 30, is_night_shift: false, note: null, tags: [] });
const entry = (date: string, updated_at: string): TimeEntry =>
  ({ id: "e-" + date, user_id: "u1", created_at: updated_at, updated_at, synced_at: null, ...row(date) }) as TimeEntry;

describe("Offline-Arbeitszeit merkt sich den Serverstand", () => {
  beforeEach(() => localStorage.clear());

  it("vorhandener Tag → updated_at; leerer Tag → null; Monat nicht geladen → unbekannt", () => {
    const qc = new QueryClient();
    qc.setQueryData(["time_entries", "u1", 2026, 9], [entry("2026-09-01", "2026-09-01T10:00:00Z")]);
    offlineUpsertTimeEntry(qc, "u1", row("2026-09-01"));
    offlineUpsertTimeEntry(qc, "u1", row("2026-09-02"));
    offlineDeleteTimeEntry(qc, "u1", "2026-10-05");
    const base = Object.fromEntries(getOutbox().map((o) => [o.key, (o as { baseUpdatedAt?: string | null }).baseUpdatedAt]));
    expect(base).toEqual({ "te:2026-09-01": "2026-09-01T10:00:00Z", "te:2026-09-02": null, "te:2026-10-05": undefined });
  });

  it("zweite Änderung desselben Tages behält den Serverstand (Cache zeigt schon den Offline-Stand)", () => {
    const qc = new QueryClient();
    qc.setQueryData(["time_entries", "u1", 2026, 9], [entry("2026-09-01", "2026-09-01T10:00:00Z")]);
    offlineUpsertTimeEntry(qc, "u1", row("2026-09-01"));
    offlineUpsertTimeEntry(qc, "u1", { ...row("2026-09-01"), start_time: "08:00" });
    expect(getOutbox()).toEqual([expect.objectContaining({ baseUpdatedAt: "2026-09-01T10:00:00Z", row: expect.objectContaining({ start_time: "08:00" }) })]);
  });
});
