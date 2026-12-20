import { describe, it, expect } from "vitest";
import { toRows, weekHint, mondayOf } from "../scanRows";

const team = [{ user_id: "u1", full_name: "Max Müller" }, { user_id: "u2", full_name: "Ayşe Yılmaz" }];

describe("toRows (KI-Antwort Firma → Tabelle)", () => {
  it("flache Zeilen, Mitarbeiter-Vorschlag, Typen, Zeitformat", () => {
    const rows = toRows({ personen: [
      { name: "Müller", tage: [["2026-11-03", "7:00", "15:30", 30, "A"], ["2026-11-04", "", "", 0, "U"]] },
      { name: "A. Yilmaz", tage: [["2026-11-03", "06:00", "14:00", 45.4, "a"]] },
      { name: "Unbekannt Person", tage: [["2026-11-03", "08:00", "16:00", 0, "K"]] },
    ] }, team);
    expect(rows).toEqual([
      { name: "Müller", userId: "u1", date: "2026-11-03", day_type: "arbeiten", start_time: "07:00", end_time: "15:30", break_minutes: 30 },
      { name: "Müller", userId: "u1", date: "2026-11-04", day_type: "urlaub", start_time: null, end_time: null, break_minutes: 0 },
      { name: "A. Yilmaz", userId: "u2", date: "2026-11-03", day_type: "arbeiten", start_time: "06:00", end_time: "14:00", break_minutes: 45 },
      { name: "Unbekannt Person", userId: null, date: "2026-11-03", day_type: "krank", start_time: null, end_time: null, break_minutes: 0 },
    ]);
  });

  it("nicht lesbare Zeiten bleiben als offene Zeile stehen (nichts geht still verloren)", () => {
    const rows = toRows({ personen: [{ name: "Max Müller", tage: [
      ["2026-11-05", "", "", 0, "A"], ["2026-11-06", "07:00", "", 30, "A"], ["2026-11-07", "07:00", "41:00", 0, "A"], ["2026-11-08", "", "", 0, "?"],
    ] }] }, team);
    expect(rows.map(r => [r.date, r.day_type, r.start_time, r.end_time])).toEqual([
      ["2026-11-05", "arbeiten", null, null],
      ["2026-11-06", "arbeiten", "07:00", null],
      ["2026-11-07", "arbeiten", "07:00", null],
      ["2026-11-08", "arbeiten", null, null],
    ]);
  });

  it("weitere Kürzel: F, Z ohne Zeiten; ND behält die Stunden und zeigt den Zusatz", () => {
    const rows = toRows({ personen: [{ name: "Max Müller", tage: [
      ["2026-11-01", "08:00", "17:00", 60, "F"], ["2026-11-02", "", "", 0, "Z"], ["2026-11-07", "12:00", "20:00", 0, "nd"],
    ] }] }, team);
    expect(rows.map(r => [r.day_type, r.start_time, r.break_minutes, r.zusatz])).toEqual([
      ["feiertag", null, 0, undefined], ["frei", null, 0, undefined], ["arbeiten", "12:00", 0, "Notdienst"],
    ]);
  });

  it("nicht lesbarer Name: Tage bleiben, ohne Mitarbeiter-Vorschlag", () => {
    const rows = toRows({ personen: [{ name: " ", tage: [["2026-11-05", "07:00", "15:00", 30, "A"]] }] }, team);
    expect(rows).toEqual([{ name: "", userId: null, date: "2026-11-05", day_type: "arbeiten", start_time: "07:00", end_time: "15:00", break_minutes: 30 }]);
  });

  it("kaputtes Datum → leeres Datum, Unsinn → []", () => {
    const rows = toRows({ personen: [{ name: "Max Müller", tage: [["5.11.", "07:00", "15:00"]] }] }, team);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ date: "", start_time: "07:00", break_minutes: 0 });
    expect(toRows(null, team)).toEqual([]);
    expect(toRows({ personen: "x" }, team)).toEqual([]);
  });
});

describe("weekHint (Wochenliste: Wochentag → Datum)", () => {
  it("beliebiger Tag der Woche → Montag + feste Daten Mo–So, auch über Monatsgrenze", () => {
    const h = weekHint("2026-11-04")!; // Mittwoch
    expect(h).toContain("Woche ab Montag 2026-11-02");
    expect(h).toContain("Mo=2026-11-02");
    expect(h).toContain("Fr=2026-11-06");
    expect(h).toContain("So=2026-11-08");
    expect(weekHint("2026-11-30")).toContain("Do=2026-12-03");
  });
  it("ungültig → null", () => {
    expect(weekHint("")).toBeNull();
    expect(weekHint("2026-02-31")).toBeNull();
  });
  it("mondayOf", () => {
    expect(mondayOf(new Date(2026, 10, 8))).toBe("2026-11-02"); // Sonntag
    expect(mondayOf(new Date(2026, 10, 9))).toBe("2026-11-09"); // Montag
  });
});
