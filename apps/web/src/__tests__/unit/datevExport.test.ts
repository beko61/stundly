import { describe, it, expect } from "vitest";
import {
  buildDatevMonthlyCsv,
  splitFullName,
  deNumber,
  csvEscape,
  type DatevEmployeeMonth,
} from "@/lib/export/datevExport";
import { bruttoForMonth } from "@/lib/salary/settings";
import { computeLohnRows } from "@/lib/company/lohn";
import type { SalarySettings, TimeEntry } from "@workly/shared";

function mkEntry(p: Partial<TimeEntry> & { date: string }): TimeEntry {
  return {
    id:             p.id ?? `e-${p.date}`,
    user_id:        p.user_id ?? "u",
    date:           p.date,
    start_time:     p.start_time ?? null,
    end_time:       p.end_time ?? null,
    break_minutes:  p.break_minutes ?? 0,
    is_night_shift: p.is_night_shift ?? false,
    note:           p.note ?? null,
    tags:           p.tags ?? [],
    day_type:       p.day_type ?? "arbeiten",
    synced_at:      p.synced_at ?? null,
    created_at:     p.created_at ?? "2026-01-01T00:00:00Z",
    updated_at:     p.updated_at ?? "2026-01-01T00:00:00Z",
  };
}

const arbeiten = (date: string, start = "08:00", end = "17:00", brk = 60) =>
  mkEntry({ date, start_time: start, end_time: end, break_minutes: brk, day_type: "arbeiten" });
const urlaub   = (date: string) => mkEntry({ date, day_type: "urlaub" });
const krank    = (date: string) => mkEntry({ date, day_type: "krank" });

describe("splitFullName", () => {
  it("İki kelime → vorname/nachname doğru", () => {
    expect(splitFullName("Ali Yildiz")).toEqual({ vorname: "Ali", nachname: "Yildiz" });
  });
  it("Üç kelime → son kelime nachname, öncekiler vorname", () => {
    expect(splitFullName("Hans Jürgen Meier")).toEqual({ vorname: "Hans Jürgen", nachname: "Meier" });
  });
  it("Tek kelime → vorname'e koyar, nachname boş", () => {
    expect(splitFullName("Ali")).toEqual({ vorname: "Ali", nachname: "" });
  });
  it("Boş → vorname='—', nachname boş", () => {
    expect(splitFullName("")).toEqual({ vorname: "—", nachname: "" });
    expect(splitFullName(null)).toEqual({ vorname: "—", nachname: "" });
    expect(splitFullName(undefined)).toEqual({ vorname: "—", nachname: "" });
  });
});

describe("deNumber", () => {
  it("Virgüllü ondalık", () => {
    expect(deNumber(168.75)).toBe("168,75");
  });
  it("Default 2 decimal", () => {
    expect(deNumber(100)).toBe("100,00");
  });
  it("Custom decimals", () => {
    expect(deNumber(3.14159, 4)).toBe("3,1416");
  });
  it("Negatif", () => {
    expect(deNumber(-12.5)).toBe("-12,50");
  });
});

describe("csvEscape", () => {
  it("Basit string kaçırılmaz", () => {
    expect(csvEscape("Meier")).toBe("Meier");
  });
  it("Semikolon → tırnak", () => {
    expect(csvEscape("Meier; GmbH")).toBe('"Meier; GmbH"');
  });
  it("Çift tırnak → escape", () => {
    expect(csvEscape('a "b" c')).toBe('"a ""b"" c"');
  });
  it("Null → boş string", () => {
    expect(csvEscape(null)).toBe("");
    expect(csvEscape(undefined)).toBe("");
  });
});

// Lohn-Einstellung wie salarySettingsFromRow sie liefert
const settings = (p: Partial<SalarySettings> = {}): SalarySettings => ({
  hourly_rate: 20, overtime_rate_multiplier: 1.25, night_shift_bonus: 0, notdienst_bonus: 50,
  monthly_target_hours: 174, steuerklasse: "I", kirchensteuer: 0, hat_kinder: false, tax_mode: "auto",
  manuell_abzug: 0, urlaub_anspruch: 30, sfn_enabled: false, ...p,
} as SalarySettings);

const row = (p: Partial<DatevEmployeeMonth> = {}): DatevEmployeeMonth => ({
  personalNummer: "EMP-001", vorname: "Ali", nachname: "Yildiz",
  entries: [], notdienst: [], settings: settings(), feiertage: {}, ...p,
});

const col = (name: string) => [
  "Personalnummer", "Nachname", "Vorname", "Abrechnungsmonat", "Arbeitsstunden", "Bezahlte_Abwesenheit_Stunden",
  "Ist_Stunden", "Notdienststunden", "Urlaubstage", "Krankheitstage", "Notdiensteinsaetze",
  "Notdienstbonus_Einsaetze_Vormonat", "Notdienstbonus_EUR", "Grundlohn_Brutto_EUR", "Ueberstunden_EUR",
  "Zuschlaege_EUR", "Bruttolohn_Gesamt_EUR",
].indexOf(name);

const dataRow = (csv: string, i = 1) => csv.slice(1).split("\r\n")[i]!.split(";");

describe("buildDatevMonthlyCsv", () => {
  it("UTF-8 BOM ile başlar", () => {
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [] });
    expect(csv.charCodeAt(0)).toBe(0xFEFF);
  });

  it("Başlık satırı doğru", () => {
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [] });
    const lines = csv.slice(1).split("\r\n");
    expect(lines[0]).toContain("Personalnummer;Nachname;Vorname;Abrechnungsmonat;Arbeitsstunden");
    expect(lines[0]).toContain("Bruttolohn_Gesamt_EUR");
    expect(lines[0]!.split(";")[col("Bruttolohn_Gesamt_EUR")]).toBe("Bruttolohn_Gesamt_EUR");
  });

  it("Tek mitarbeiter, 5 arbeiten günü", () => {
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [row({
      entries: [arbeiten("2026-06-15"), arbeiten("2026-06-16"), arbeiten("2026-06-17"), arbeiten("2026-06-18"), arbeiten("2026-06-19")],
    })] });
    const r = dataRow(csv);
    expect(r.slice(0, 4)).toEqual(["EMP-001", "Yildiz", "Ali", "06.2026"]);
    expect(r[col("Arbeitsstunden")]).toBe("40,00");
    expect(r[col("Ist_Stunden")]).toBe("40,00");
    expect(r[col("Grundlohn_Brutto_EUR")]).toBe("3480,00");   // 174 × 20
    expect(r[col("Bruttolohn_Gesamt_EUR")]).toBe("3480,00");
  });

  it("Urlaub/Krank: Tage + 8 Std je Werktag im Ist, nicht in Arbeit", () => {
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [row({
      entries: [arbeiten("2026-06-01"), urlaub("2026-06-15"), urlaub("2026-06-16"), krank("2026-06-17")],
    })] });
    const r = dataRow(csv);
    expect(r[col("Urlaubstage")]).toBe("2");
    expect(r[col("Krankheitstage")]).toBe("1");
    expect(r[col("Arbeitsstunden")]).toBe("8,00");
    expect(r[col("Bezahlte_Abwesenheit_Stunden")]).toBe("24,00");
    expect(r[col("Ist_Stunden")]).toBe("32,00");
  });

  it("Notdienst: Stunden/Einsätze im Wochen-Sonntag-Monat, Bonus aus dem Vormonat", () => {
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [row({
      notdienst: [
        { date: "2026-05-26", start_time: "18:00", end_time: "22:00" }, // Woche endet So 31.05. → Mai → Bonus Juni
        { date: "2026-05-29", start_time: "18:00", end_time: "22:00" }, // Mai
        { date: "2026-06-29", start_time: "18:00", end_time: "22:00" }, // Woche endet So 05.07. → Juli
        { date: "2026-06-15", start_time: "18:00", end_time: "22:00" }, // Juni
      ],
    })] });
    const r = dataRow(csv);
    expect(r[col("Notdiensteinsaetze")]).toBe("1");
    expect(r[col("Notdienststunden")]).toBe("4,00");
    expect(r[col("Notdienstbonus_Einsaetze_Vormonat")]).toBe("2");
    expect(r[col("Notdienstbonus_EUR")]).toBe("100,00");
    expect(r[col("Bruttolohn_Gesamt_EUR")]).toBe("3580,00");
  });

  it("Brutto = Gehalt des Mitarbeiters (bruttoForMonth), inkl. Überstundenvergütung", () => {
    // 22 Arbeitstage × 9h = 198h → 24h über 174h Soll
    const entries: TimeEntry[] = [];
    for (let d = 1; d <= 30; d++) {
      const dow = new Date(2026, 5, d).getDay();
      if (dow !== 0 && dow !== 6) entries.push(arbeiten(`2026-06-${String(d).padStart(2, "0")}`, "07:00", "17:00", 60));
    }
    const nd = [{ date: "2026-05-20", start_time: "18:00", end_time: "20:00" }];
    const s = settings({ hourly_rate: 20.75 });
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [row({ entries, notdienst: nd, settings: s })] });
    const gehalt = bruttoForMonth({ entries, ndDates: nd.map(n => n.date), settings: s, feiertage: {}, year: 2026, month: 6 });
    const r = dataRow(csv);
    expect(gehalt.overtime_pay).toBeGreaterThan(0);
    expect(r[col("Ueberstunden_EUR")]).toBe(deNumber(gehalt.overtime_pay));
    expect(r[col("Bruttolohn_Gesamt_EUR")]).toBe(deNumber(gehalt.total_gross));
  });

  it("Stunden = Firma → Lohn (Arbeit/Ist)", () => {
    const entries = [arbeiten("2026-06-01"), urlaub("2026-06-05"), krank("2026-06-08")];
    const feiertage = { "2026-06-04": "Fronleichnam" };
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [row({ entries, feiertage })] });
    const [lohn] = computeLohnRows({
      employees: [{ user_id: "u", name: "A", personal_nr: null, targetHours: 174, feiertage }],
      entries: entries.map(e => ({ ...e, user_id: "u" })), ndEntries: [], closings: new Map(),
      year: 2026, month: 6, pauschale: null,
    });
    const r = dataRow(csv);
    expect(r[col("Arbeitsstunden")]).toBe(deNumber(lohn!.arbeitMin / 60));
    expect(r[col("Ist_Stunden")]).toBe(deNumber(lohn!.istMin / 60));
  });

  it("Çoklu mitarbeiter her biri ayrı satır", () => {
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [
      row({ personalNummer: "EMP-A", entries: [arbeiten("2026-06-15")] }),
      row({ personalNummer: "EMP-B", entries: [arbeiten("2026-06-15"), arbeiten("2026-06-16")] }),
    ] });
    const lines = csv.slice(1).split("\r\n");
    expect(lines).toHaveLength(3); // header + 2 rows
    expect(lines[1]).toContain("EMP-A");
    expect(lines[2]).toContain("EMP-B");
  });

  it("Nachname'de semikolon → CSV escape", () => {
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [row({ nachname: "Meier; GmbH & Co" })] });
    expect(csv).toContain('"Meier; GmbH & Co"');
  });

  it("Boş rows → sadece header + BOM", () => {
    const csv = buildDatevMonthlyCsv({ year: 2026, month: 6, rows: [] });
    const noBom = csv.slice(1);
    expect(noBom.split("\r\n")).toHaveLength(1);
    expect(noBom).toContain("Personalnummer");
  });
});
