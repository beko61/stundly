import { describe, it, expect, vi, beforeEach } from "vitest";
import { dbErrorText } from "../errorText";

describe("dbErrorText", () => {
  beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); });

  it("englische Postgres-/PostgREST-Meldung → deutscher Ersatztext, Detail in die Konsole", () => {
    const err = { message: "new row violates row-level security policy for table \"salary_records\"" };
    expect(dbErrorText(err, "Speichern fehlgeschlagen — bitte erneut versuchen.")).toBe("Speichern fehlgeschlagen — bitte erneut versuchen.");
    expect(console.error).toHaveBeenCalled();
  });

  it("eigene deutsche Trigger-Meldungen (Migration 033/041/046) bleiben sichtbar", () => {
    expect(dbErrorText({ message: "Monat ist abgeschlossen — Änderungen nur durch die Firma" }, "x"))
      .toBe("Monat ist abgeschlossen — Änderungen nur durch die Firma");
    expect(dbErrorText({ message: "Den Bezahlt-Status setzt deine Firma" }, "x")).toBe("Den Bezahlt-Status setzt deine Firma");
  });

  it("kein Fehlerobjekt / leere Meldung → Ersatztext", () => {
    expect(dbErrorText(null, "Fehler")).toBe("Fehler");
    expect(dbErrorText({ message: "" }, "Fehler")).toBe("Fehler");
  });
});
