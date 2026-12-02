import { describe, it, expect, vi } from "vitest";
import { estGrundtabelle, calcMonthlySfn } from "@workly/shared";
import { gapsBetween } from "@/lib/account/deletableRanges";
import { applyCorrection } from "@/lib/company/applyCorrection";
import { memberWindow, sollForWindow } from "@/lib/company/lohn";

describe("Daten zurücksetzen: löschbare Lücken", () => {
  it("ohne Firma alles", () => {
    expect(gapsBetween([])).toEqual([{ from: null, to: null }]);
  });
  it("vor und nach der Firmenzeit", () => {
    expect(gapsBetween([{ from: "2026-03-01", to: "2026-05-31" }])).toEqual([
      { from: null, to: "2026-02-28" }, { from: "2026-06-01", to: null },
    ]);
  });
  it("Mitgliedschaft ohne Untergrenze: nur danach", () => {
    expect(gapsBetween([{ from: null, to: "2026-05-31" }])).toEqual([{ from: "2026-06-01", to: null }]);
  });
  it("überlappende und angrenzende Zeiträume, offenes Ende", () => {
    expect(gapsBetween([
      { from: "2026-04-01", to: "2026-06-30" }, { from: "2026-03-01", to: "2026-05-31" }, { from: "2026-07-01", to: null },
    ])).toEqual([{ from: null, to: "2026-02-28" }]);
  });
});

describe("Einkommensteuer 2026 (§32a EStG)", () => {
  // von Hand aus den Formeln im Gesetz gerechnet
  it("stimmt an den Zonengrenzen", () => {
    expect(estGrundtabelle(12348, 2026)).toBe(0);
    expect(Math.abs(estGrundtabelle(17799, 2026) - 1034.87)).toBeLessThan(1);
    expect(Math.abs(estGrundtabelle(69878, 2026) - 18213.07)).toBeLessThan(1);
    expect(Math.abs(estGrundtabelle(277825, 2026) - 105550.87)).toBeLessThan(1);
  });
});

describe("SFN: Nacht-Schalter und Pause", () => {
  const e = (start: string, end: string, pause: number) =>
    ({ date: "2026-01-05", day_type: "arbeiten" as const, start_time: start, end_time: end, is_night_shift: true, break_minutes: pause });
  it("05:00–13:00 mit Nacht-Schalter: nur 1 Nachtstunde (25 % von 20 €)", () => {
    expect(calcMonthlySfn([e("05:00", "13:00", 0)], {}, 20).totalZuschlag).toBeCloseTo(5);
  });
  it("Pause kürzt den Zuschlag anteilig", () => {
    const full = calcMonthlySfn([e("20:00", "04:00", 0)], {}, 20).totalZuschlag;
    expect(full).toBeGreaterThan(0);
    expect(calcMonthlySfn([e("20:00", "04:00", 60)], {}, 20).totalZuschlag).toBeCloseTo(full * 7 / 8);
  });
});

describe("Soll bei Ein-/Austritt im Monat (September 2026: 22 Werktage)", () => {
  const win = (from: string | null, to: string | null) => memberWindow([{ from, to }], null, "2026-09-01", "2026-09-30");
  it("ganzer Monat unverändert", () => {
    expect(sollForWindow(176, {}, 2026, 9, win(null, null)).targetHours).toBe(176);
  });
  it("Eintritt am 16.: 11 von 22 Werktagen, Feiertage davor zählen nicht", () => {
    const r = sollForWindow(176, { "2026-09-10": "x", "2026-09-17": "y" }, 2026, 9, win("2026-09-16", null));
    expect(r.targetHours).toBeCloseTo(88);
    expect(Object.keys(r.feiertage)).toEqual(["2026-09-17"]);
  });
  it("Vertragsbeginn nach Beitritt gewinnt", () => {
    expect(memberWindow([{ from: "2026-09-01", to: null }], "2026-09-16", "2026-09-01", "2026-09-30")).toEqual({ from: "2026-09-16", to: null });
  });
});

describe("applyCorrection: Jahr-füllen-Markierung", () => {
  function setup(before: Record<string, unknown>) {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const admin = {
      from: (t: string) => t === "entry_corrections"
        ? { insert: () => ({ select: () => ({ single: async () => ({ data: { id: "l" }, error: null }) }) }) }
        : { select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: before }) }) }) }), upsert },
    };
    return { admin: admin as never, upsert };
  }
  const base = { companyId: "c", actorId: "a", userId: "u", date: "2026-12-10", reason: "Test" };
  const work = { day_type: "arbeiten" as const, start_time: "07:00", end_time: "15:00", break_minutes: 30 };

  it("entfernt autofill, behält andere Markierungen bei gleicher Tagesart", async () => {
    const { admin, upsert } = setup({ id: "1", day_type: "arbeiten", start_time: "08:00", end_time: "17:00", break_minutes: 60, tags: ["autofill", "x"] });
    await applyCorrection(admin, { ...base, entry: work });
    expect(upsert.mock.calls[0]![0].tags).toEqual(["x"]);
  });
  it("andere Tagesart → Markierungen weg", async () => {
    const { admin, upsert } = setup({ id: "1", day_type: "urlaub", start_time: null, end_time: null, break_minutes: 0, tags: ["unbezahlt"] });
    await applyCorrection(admin, { ...base, entry: work });
    expect(upsert.mock.calls[0]![0].tags).toEqual([]);
  });
});
