// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
import { fetchAllRows, fetchForUsers } from "../fetchRows";
import { weeklyDigestFetchFrom } from "../weeklyDigest";

const table = (n: number) => Array.from({ length: n }, (_, i) => ({ i }));

describe("fetchAllRows / fetchForUsers", () => {
  it("liest seitenweise über 1000 Zeilen hinaus", async () => {
    const rows = table(2500);
    const q = vi.fn(async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null }));
    expect(await fetchAllRows(q)).toHaveLength(2500);
    expect(q.mock.calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it("Lesefehler → wirft (kein stilles Leer-Ergebnis)", async () => {
    await expect(fetchAllRows(async () => ({ data: null, error: { message: "fetch failed" } }))).rejects.toThrow("fetch failed");
  });

  it("IDs in Blöcken zu höchstens 100", async () => {
    const ids = Array.from({ length: 250 }, (_, i) => `u${i}`);
    const chunks: number[] = [];
    const rows = await fetchForUsers(ids, async (chunk) => { chunks.push(chunk.length); return { data: chunk.map((id) => ({ id })), error: null }; });
    expect(chunks).toEqual([100, 100, 50]);
    expect(rows).toHaveLength(250);
  });
});

describe("weeklyDigestFetchFrom — Vorwoche über Monats-/Jahresgrenze", () => {
  it("erster Montag im Januar: Dezember-Tage der Vorwoche werden gelesen", () => {
    expect(weeklyDigestFetchFrom("2027-01-04")).toEqual({ timeFrom: "2026-12-28", notdienstFrom: "2026-12-28" });
  });
  it("erster Montag im Monat: Notdienst vom Monatsende davor", () => {
    expect(weeklyDigestFetchFrom("2026-12-07")).toEqual({ timeFrom: "2026-01-01", notdienstFrom: "2026-11-30" });
  });
});
