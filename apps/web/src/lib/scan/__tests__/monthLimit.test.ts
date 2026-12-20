import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const check = vi.fn();
vi.mock("@/lib/rateLimit/check", () => ({ checkRateLimit: (...a: unknown[]) => check(...a) }));
import { takeMonthlyScan } from "../monthLimit";

describe("takeMonthlyScan", () => {
  beforeEach(() => { vi.useFakeTimers(); check.mockReset(); });
  afterEach(() => { vi.useRealTimers(); });

  it("Person 2, Firma 4; neuer Monat nach deutscher Zeit = neuer Zähler", async () => {
    check.mockResolvedValue({ allowed: true, count: 1 });
    vi.setSystemTime(new Date("2026-12-31T22:30:00Z")); // 23:30 in Berlin
    await takeMonthlyScan("person", "u1");
    vi.setSystemTime(new Date("2026-12-31T23:30:00Z")); // 00:30 am 01.01.
    await takeMonthlyScan("company", "c1");
    expect(check.mock.calls[0]![0]).toMatchObject({ bucket: "scan_month:person:u1:2026-12", limit: 2, failClosed: true });
    expect(check.mock.calls[1]![0]).toMatchObject({ bucket: "scan_month:company:c1:2027-01", limit: 20 });
  });

  it("aufgebraucht und Datenbankfehler haben verschiedene Meldungen", async () => {
    check.mockResolvedValueOnce({ allowed: false, count: 2 });
    expect((await takeMonthlyScan("person", "u1")).error).toContain("2 Foto-Scans für diesen Monat sind aufgebraucht");
    check.mockResolvedValueOnce({ allowed: false, count: 0 });
    expect((await takeMonthlyScan("person", "u1")).error).not.toContain("aufgebraucht");
  });
});
