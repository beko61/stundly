/**
 * PDFs der öffentlichen Vorlagen-Seiten: Notdienstplan, Urlaubsantrag, Rapportzettel.
 * Nehmen den jsPDF-Konstruktor entgegen (vorgeladen, siehe useJsPdf), damit der Download
 * direkt im Klick passiert.
 */
import type { jsPDF as JsPDF } from "jspdf";
import type { PlanWoche } from "@/lib/tools/notdienstplan";
import { feiertagText } from "@/lib/excel/notdienstplanXlsx";
import { makePdfTextSafe } from "./pdfSafe";

const L = 14, R = 196, W = 210;
type Ctor = typeof JsPDF;

/** "2026-12-24" → "24.12.2026" */
export const deDatum = (iso: string) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");

function start(Ctor: Ctor, titel: string, firma: string): JsPDF {
  const doc = makePdfTextSafe(new Ctor({ unit: "mm", format: "a4" }));
  doc.setFont("helvetica", "bold"); doc.setFontSize(18); doc.setTextColor(20);
  doc.text(titel, L, 20);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(60);
  if (firma.trim()) doc.text(doc.splitTextToSize(firma.trim(), 90).slice(0, 2), R, 17, { align: "right" });
  doc.setDrawColor(60); doc.line(L, 25, R, 25);
  return doc;
}

function footer(doc: JsPDF) {
  const text = "Vorlage von Stundly · stundly.de";
  for (let p = 1; p <= doc.getNumberOfPages(); p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(140);
    doc.text(text, W / 2, 290, { align: "center" });
    const w = doc.getTextWidth(text);
    doc.link(W / 2 - w / 2, 287, w, 4, { url: "https://stundly.de" });
  }
}

/** Beschriftung mit Schreiblinie; leerer Wert = zum Ausfüllen */
function feld(doc: JsPDF, label: string, value: string, x: number, y: number, w: number, labelW = 34) {
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(90);
  doc.text(label, x, y);
  doc.setFontSize(10); doc.setTextColor(20);
  if (value.trim()) doc.text(doc.splitTextToSize(value.trim(), w - labelW - 1)[0] ?? "", x + labelW + 1, y);
  doc.setDrawColor(170); doc.line(x + labelW, y + 1.3, x + w, y + 1.3);
}

function kasten(doc: JsPDF, x: number, y: number, label: string, an = false) {
  doc.setDrawColor(90); doc.rect(x, y - 3.2, 3.8, 3.8);
  if (an) { doc.line(x + 0.6, y - 2.6, x + 3.2, y); doc.line(x + 3.2, y - 2.6, x + 0.6, y); }
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(20);
  doc.text(label, x + 6, y);
}

function ueberschrift(doc: JsPDF, text: string, y: number) {
  doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(20);
  doc.text(text, L, y);
}

function unterschrift(doc: JsPDF, label: string, x: number, y: number, w = 80) {
  doc.setDrawColor(90); doc.line(x, y, x + w, y);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(90);
  doc.text(label, x, y + 4);
}

// ── Notdienstplan ────────────────────────────────────────────────────────
export function notdienstplanPdf(Ctor: Ctor, plan: PlanWoche[], firma: string): JsPDF {
  const doc = start(Ctor, "Notdienstplan", firma);
  const x = [L, L + 12, L + 36, L + 60, L + 108];
  const kopf = (y: number) => {
    doc.setFillColor(40, 40, 52); doc.rect(L, y, R - L, 7, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(255);
    ["KW", "Von", "Bis", "Notdienst", "Feiertage"].forEach((t, k) => doc.text(t, x[k]! + 1.5, y + 4.8));
    return y + 7;
  };
  let y = kopf(32);
  for (const w of plan) {
    doc.setFont("helvetica", "normal"); doc.setFontSize(8);
    const ft: string[] = w.feiertage.length ? doc.splitTextToSize(feiertagText(w), R - x[4]! - 3) : [];
    const h = Math.max(7, ft.length * 3.6 + 3.4);
    if (y + h > 280) { doc.addPage(); y = kopf(16); }
    if (w.feiertage.length) { doc.setFillColor(255, 244, 214); doc.rect(L, y, R - L, h, "F"); }
    doc.setFontSize(9); doc.setTextColor(30);
    doc.text(String(w.kw), x[0]! + 1.5, y + 4.8);
    doc.text(deDatum(w.von), x[1]! + 1.5, y + 4.8);
    doc.text(deDatum(w.bis), x[2]! + 1.5, y + 4.8);
    doc.setFont("helvetica", "bold");
    doc.text(doc.splitTextToSize(w.name, 45)[0] ?? "", x[3]! + 1.5, y + 4.8);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8);
    ft.forEach((z, k) => doc.text(z, x[4]! + 1.5, y + 4.6 + k * 3.6));
    doc.setDrawColor(205); doc.line(L, y + h, R, y + h);
    y += h;
  }
  footer(doc);
  return doc;
}

// ── Urlaubsantrag ────────────────────────────────────────────────────────
export const URLAUBSARTEN = ["Erholungsurlaub", "Sonderurlaub", "Unbezahlter Urlaub", "Freizeitausgleich (Überstunden)"];

export interface UrlaubsantragInput {
  name: string; personalNr: string; firma: string;
  art: string; von: string; bis: string; tage: string; vertretung: string; bemerkung: string;
}

export function urlaubsantragPdf(Ctor: Ctor, i: UrlaubsantragInput): JsPDF {
  const doc = start(Ctor, "Urlaubsantrag", i.firma);
  feld(doc, "Name", i.name, L, 38, 182);
  feld(doc, "Personal-Nr.", i.personalNr, L, 47, 86);
  feld(doc, "Abteilung", "", L + 96, 47, 86);

  ueberschrift(doc, "Ich beantrage", 62);
  URLAUBSARTEN.forEach((a, k) => kasten(doc, L + (k % 2) * 92, 71 + Math.floor(k / 2) * 8, a, a === i.art));
  feld(doc, "Erster Urlaubstag", deDatum(i.von), L, 94, 86);
  feld(doc, "Letzter Urlaubstag", deDatum(i.bis), L + 96, 94, 86);
  feld(doc, "Anzahl Arbeitstage", i.tage, L, 103, 86);
  feld(doc, "Vertretung", i.vertretung, L + 96, 103, 86);
  feld(doc, "Bemerkung", i.bemerkung, L, 112, 182);
  unterschrift(doc, "Datum, Unterschrift Arbeitnehmer/in", L, 138);

  doc.setDrawColor(150); doc.rect(L, 152, R - L, 72);
  ueberschrift(doc, "", 160);
  doc.text("Entscheidung des Arbeitgebers", L + 5, 161);
  kasten(doc, L + 5, 172, "genehmigt");
  kasten(doc, L + 50, 172, "nicht genehmigt");
  kasten(doc, L + 110, 172, "geändert, siehe Grund");
  feld(doc, "Grund / Änderung", "", L + 5, 183, 172);
  feld(doc, "Resturlaub danach", "", L + 5, 192, 80);
  unterschrift(doc, "Datum, Unterschrift Arbeitgeber/in", L + 5, 213);
  footer(doc);
  return doc;
}

// ── Rapportzettel ────────────────────────────────────────────────────────
export interface RapportInput {
  firma: string; nr: string; datum: string; kunde: string; ort: string; auftrag: string; arbeiten: string;
  mitarbeiter: { name: string; von: string; bis: string; pause: string; stunden: string }[];
  material: { menge: string; text: string }[];
}

export function rapportzettelPdf(Ctor: Ctor, i: RapportInput): JsPDF {
  const doc = start(Ctor, "Rapportzettel", i.firma);
  feld(doc, "Kunde", i.kunde, L, 34, 116, 24);
  feld(doc, "Datum", deDatum(i.datum), L + 124, 34, 58, 18);
  feld(doc, "Baustelle", i.ort, L, 42, 116, 24);
  feld(doc, "Rapport-Nr.", i.nr, L + 124, 42, 58, 18);
  feld(doc, "Auftrag", i.auftrag, L, 50, 182, 24);

  ueberschrift(doc, "Ausgeführte Arbeiten", 61);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10);
  const zeilen: string[] = i.arbeiten.trim() ? doc.splitTextToSize(i.arbeiten.trim(), 180).slice(0, 9) : [];
  for (let k = 0; k < 9; k++) {
    const y = 68 + k * 6.5;
    if (zeilen[k]) { doc.setTextColor(20); doc.text(zeilen[k]!, L + 1, y); }
    doc.setDrawColor(200); doc.line(L, y + 1.6, R, y + 1.6);
  }

  const tabelle = (titel: string, top: number, spalten: [string, number][], werte: string[][], anzahl: number) => {
    ueberschrift(doc, titel, top);
    let x = L;
    const y0 = top + 3;
    doc.setFillColor(235, 235, 238); doc.rect(L, y0, R - L, 6.5, "F");
    doc.setFontSize(8.5);
    for (const [t, w] of spalten) { doc.text(t, x + 1.5, y0 + 4.5); x += w; }
    doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
    for (let k = 0; k < anzahl; k++) {
      const y = y0 + 6.5 + k * 7;
      x = L;
      spalten.forEach(([, w], c) => {
        const v = werte[k]?.[c]?.trim();
        if (v) doc.text(doc.splitTextToSize(v, w - 3)[0] ?? "", x + 1.5, y + 4.8);
        x += w;
      });
      doc.setDrawColor(200); doc.line(L, y + 7, R, y + 7);
    }
    const h = 6.5 + anzahl * 7;
    doc.setDrawColor(150); doc.rect(L, y0, R - L, h);
    x = L;
    for (const [, w] of spalten.slice(0, -1)) { x += w; doc.line(x, y0, x, y0 + h); }
  };
  tabelle("Arbeitszeit", 134, [["Mitarbeiter", 72], ["Beginn", 26], ["Ende", 26], ["Pause (Min.)", 28], ["Stunden", 30]],
    i.mitarbeiter.map((m) => [m.name, m.von, m.bis, m.pause, m.stunden]), 4);
  tabelle("Material", 181, [["Menge", 30], ["Bezeichnung", 152]], i.material.map((m) => [m.menge, m.text]), 6);

  kasten(doc, L, 243, "Arbeiten abgeschlossen");
  kasten(doc, L + 60, 243, "Folgetermin nötig");
  doc.setFontSize(8.5); doc.setTextColor(90);
  doc.text("Mit der Unterschrift werden die aufgeführten Arbeiten, Stunden und Materialien bestätigt.", L, 252);
  unterschrift(doc, "Datum, Unterschrift Kunde", L, 273);
  unterschrift(doc, "Datum, Unterschrift Mitarbeiter/in", R - 80, 273);
  footer(doc);
  return doc;
}
