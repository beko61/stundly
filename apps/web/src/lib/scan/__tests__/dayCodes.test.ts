import { describe, it, expect } from "vitest";
import { maybeNotdienst, scanDay } from "../dayCodes";

describe("scanDay", () => {
  it("Abwesenheiten, Zusatz und Unbekanntes", () => {
    expect(scanDay("k").day_type).toBe("krank");
    expect(scanDay("Z")).toMatchObject({ day_type: "frei", tags: ["ueberstundenabbau"] });
    expect(scanDay(" nd ")).toMatchObject({ day_type: "arbeiten", zusatz: "Notdienst" });
    expect(scanDay(undefined)).toMatchObject({ day_type: "arbeiten", zusatz: null });
    expect(scanDay("?").day_type).toBe("arbeiten");
  });
});

describe("maybeNotdienst", () => {
  it("ND immer, Wochenende nur ohne anderes Kürzel", () => {
    expect(maybeNotdienst("ND", "2026-11-04")).toBe(true);
    expect(maybeNotdienst("A", "2026-11-07")).toBe(true);  // Samstag
    expect(maybeNotdienst("", "2026-11-08")).toBe(true);   // Sonntag
    expect(maybeNotdienst("A", "2026-11-09")).toBe(false); // Montag
    expect(maybeNotdienst("T", "2026-11-07")).toBe(false);
    expect(maybeNotdienst("U", "2026-11-07")).toBe(false);
    expect(maybeNotdienst("A", "unbekannt")).toBe(false);
  });
});
