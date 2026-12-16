import { describe, it, expect } from "vitest";
import { applyCorrection } from "../applyCorrection";

/** Mock: kein bestehender Eintrag; jede Schreib-Abfrage wird gezählt */
function fakeAdmin() {
  const writes: string[] = [];
  const admin = {
    from(table: string) {
      const chain: Record<string, unknown> = {};
      for (const n of ["select", "eq", "delete"]) chain[n] = () => chain;
      chain.maybeSingle = async () => ({ data: null });
      chain.insert = () => { writes.push(`insert:${table}`); return { select: () => ({ single: async () => ({ data: { id: "c1" } }) }) }; };
      chain.upsert = async () => { writes.push(`upsert:${table}`); return { error: null }; };
      return chain;
    },
  };
  return { admin: admin as never, writes };
}
const base = { companyId: "co", actorId: "boss", userId: "u", date: "2026-11-03", reason: "Test" };

describe("applyCorrection — Zeiten prüfen (validateWorkTimes)", () => {
  it.each([
    ["negative Pause", { start_time: "07:00", end_time: "15:00", break_minutes: -30 }],
    ["Pause ≥ Dauer", { start_time: "07:00", end_time: "08:00", break_minutes: 60 }],
    ["Beginn = Ende", { start_time: "07:00", end_time: "07:00", break_minutes: 0 }],
  ])("%s → 400, nichts geschrieben", async (_n, t) => {
    const { admin, writes } = fakeAdmin();
    const res = await applyCorrection(admin, { ...base, entry: { day_type: "arbeiten", ...t } });
    expect(res).toMatchObject({ ok: false, status: 400 });
    expect(writes).toEqual([]);
  });
  it("gültige Zeiten → gespeichert und protokolliert", async () => {
    const { admin, writes } = fakeAdmin();
    const res = await applyCorrection(admin, { ...base, entry: { day_type: "arbeiten", start_time: "07:00", end_time: "15:00", break_minutes: 30 } });
    expect(res).toEqual({ ok: true, result: "created" });
    expect(writes).toEqual(["insert:entry_corrections", "upsert:time_entries"]);
  });
});
