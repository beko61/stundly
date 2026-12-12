import { describe, it, expect } from "vitest";
import { jsPDF } from "jspdf";
import { buildPlan, parseNamen, verteilung } from "../notdienstplan";
import { urlaubstage } from "../urlaubstage";
import { alsDezimal, alsStunden, auswertung, mindestpause, pauseFuerAnwesenheit } from "../arbeitszeit";
import { notdienstplanXlsxFiles } from "@/lib/excel/notdienstplanXlsx";
import { KONTO_FIRST, arbeitszeitkontoXlsxFiles, wochenDesJahres } from "@/lib/excel/arbeitszeitkontoXlsx";
import { buildStundenzettelJahr } from "@/lib/pdf/stundenzettelVorlagePdf";
import { notdienstplanPdf, rapportzettelPdf, urlaubsantragPdf } from "@/lib/pdf/toolPdfs";

describe("Notdienstplan", () => {
  const namen = ["Ali", "Max", "Tom"];
  const plan = buildPlan({ namen, start: "2026-12-14", wochen: 4, bundesland: "NI" });

  it("verteilt reihum, auch über den Jahreswechsel, mit Feiertagen beider Jahre", () => {
    expect(plan.map((w) => w.name)).toEqual(["Ali", "Max", "Tom", "Ali"]);
    expect(plan.map((w) => w.kw)).toEqual([51, 52, 53, 1]);
    expect(plan[1]).toMatchObject({ von: "2026-12-21", bis: "2026-12-27" });
    expect(plan[1]!.feiertage.map((f) => f.name)).toEqual(["1. Weihnachtstag", "2. Weihnachtstag"]);
    expect(plan[2]!.feiertage).toEqual([{ date: "2027-01-01", name: "Neujahr" }]);
  });

  it("Tausch gilt nur für vorhandene Namen; Verteilung zählt Wochen und Feiertage", () => {
    const t = buildPlan({ namen, start: "2026-12-14", wochen: 4, bundesland: "NI", tausch: { 1: "Ali", 2: "Weg" } });
    expect(t.map((w) => w.name)).toEqual(["Ali", "Ali", "Tom", "Ali"]);
    expect(verteilung(t, namen)).toEqual([
      { name: "Ali", wochen: 3, feiertage: 2 }, { name: "Max", wochen: 0, feiertage: 0 }, { name: "Tom", wochen: 1, feiertage: 1 },
    ]);
  });

  it("ohne Namen oder Datum kein Plan; Namen ohne Doppelte", () => {
    expect(buildPlan({ namen: [], start: "2026-12-14", wochen: 4, bundesland: null })).toEqual([]);
    expect(buildPlan({ namen, start: "", wochen: 4, bundesland: null })).toEqual([]);
    expect(parseNamen(" Ali \n\nMax, Tom\nAli")).toEqual(["Ali", "Max", "Tom"]);
  });

  it("Excel zählt die Verteilung per Formel, PDF bricht bei 52 Wochen um", () => {
    const f = notdienstplanXlsxFiles(plan, namen, "Müller & Sohn");
    expect(f["xl/worksheets/sheet1.xml"]).toContain("Müller &amp; Sohn");
    expect(f["xl/worksheets/sheet2.xml"]).toContain("<f>COUNTIF(Notdienstplan!$D$5:$D$8,A4)</f>");
    const jahr = buildPlan({ namen, start: "2027-01-04", wochen: 52, bundesland: "BY" });
    expect(notdienstplanPdf(jsPDF, jahr, "").getNumberOfPages()).toBe(2);
    const halbes = buildPlan({ namen, start: "2027-03-01", wochen: 26, bundesland: "BY" });
    expect(notdienstplanPdf(jsPDF, halbes, "Muster").getNumberOfPages()).toBe(1);
  });
});

describe("Urlaubstage", () => {
  it("ohne Wochenende und Feiertage, 5- und 6-Tage-Woche", () => {
    // 21.12.2026 (Mo) – 03.01.2027 (So): Fr 25.12., Sa 26.12., Fr 01.01. frei
    expect(urlaubstage("2026-12-21", "2027-01-03", "NI", 5)).toBe(8);
    expect(urlaubstage("2026-12-21", "2027-01-03", "NI", 6)).toBe(9);
    expect(urlaubstage("2026-12-21", "2027-01-03", null, 5)).toBe(10);
  });
  it("verdrehter oder leerer Zeitraum → null", () => {
    expect(urlaubstage("2027-01-03", "2026-12-21", "NI", 5)).toBeNull();
    expect(urlaubstage("", "2026-12-21", "NI", 5)).toBeNull();
  });
});

describe("Arbeitszeit", () => {
  it("Mindestpause nach § 4 ArbZG: genau 6 und 9 Stunden sind noch die kleinere Stufe", () => {
    expect([360, 361, 540, 541].map(mindestpause)).toEqual([0, 30, 30, 45]);
    expect([360, 361, 570, 571].map(pauseFuerAnwesenheit)).toEqual([0, 30, 30, 45]);
  });
  it("Formate", () => {
    expect(alsStunden(2550)).toBe("42:30");
    expect(alsDezimal(2550)).toBe("42,50");
  });
  it("fehlende Pause, mehr als 10 Stunden und kurze Ruhezeit, auch nach Nachtschicht", () => {
    const r = auswertung([
      { start: "07:00", end: "18:30", pause: "30" }, // 11 h, 15 min Pause fehlen; bis 05:00 sind 10,5 h
      { start: "05:00", end: "11:00", pause: "" },
      { start: "22:00", end: "06:00", pause: "30" }, // Ende am Folgetag
      { start: "16:00", end: "20:00", pause: "" },   // nur 10 h Ruhe
      { start: "", end: "", pause: "" },
    ]);
    expect(r[0]).toEqual({ arbeit: 660, pauseFehlt: 15, zuLang: true, ruheZuKurz: true });
    expect(r[1]).toEqual({ arbeit: 360, pauseFehlt: 0, zuLang: false, ruheZuKurz: false });
    expect(r[2]!.ruheZuKurz).toBe(true);
    expect(r[3]!.ruheZuKurz).toBe(false);
    expect(r[4]!.arbeit).toBe(0);
  });
});

describe("Arbeitszeitkonto-Excel", () => {
  it("2026 hat 53 Wochen, 2027 hat 52", () => {
    expect(wochenDesJahres(2026)).toHaveLength(53);
    expect(wochenDesJahres(2027)).toHaveLength(52);
    expect(wochenDesJahres(2026)[0]).toBe("2025-12-29");
  });
  it("Saldo läuft ab dem Übertrag, Feiertage sind als Stunden vorbelegt", () => {
    const x = arbeitszeitkontoXlsxFiles({ year: 2026, name: "A & B", firma: "", wochenStunden: 40, uebertrag: -3.5, bundesland: "NI" })["xl/worksheets/sheet1.xml"]!;
    expect(x).toContain("A &amp; B");
    expect(x).toContain(`<f>$E$5+G${KONTO_FIRST}-N(H${KONTO_FIRST})</f>`);
    expect(x).toContain(`<f>I${KONTO_FIRST}+G${KONTO_FIRST + 1}-N(H${KONTO_FIRST + 1})</f>`);
    expect(x).toContain(`<f>1*$E$4/5</f>`); // Neujahr in KW 1
  });
});

describe("PDF-Vorlagen", () => {
  it("Stundenzettel für das ganze Jahr: 12 Seiten", () => {
    expect(buildStundenzettelJahr(jsPDF, { year: 2027, bundesland: "NI" }).getNumberOfPages()).toBe(12);
  });
  it("leer und mit überlangen Texten genau eine Seite", () => {
    const lang = "sehr langer Text ".repeat(200);
    const leer = { name: "", personalNr: "", firma: "", art: "", von: "", bis: "", tage: "", vertretung: "", bemerkung: "" };
    expect(urlaubsantragPdf(jsPDF, leer).getNumberOfPages()).toBe(1);
    expect(rapportzettelPdf(jsPDF, {
      firma: lang, nr: "1", datum: "2026-12-12", kunde: lang, ort: lang, auftrag: lang, arbeiten: lang,
      mitarbeiter: [], material: [{ menge: "2", text: lang }],
    }).getNumberOfPages()).toBe(1);
  });
});
