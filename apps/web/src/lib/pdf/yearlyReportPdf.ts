/**
 * Jahresbericht PDF (Firma → Berichte → "Jahr") — eine Seite pro Mitarbeiter zum Unterschreiben.
 *
 * Monatszeilen = Monatsberichte (pdfMonthStats = lib/utils/monthStats, Notdienst nach Wochen-Sonntag-Monat).
 * Zukünftige Monate des laufenden Jahres werden nicht gezählt (sonst stünde dort Soll ohne Ist).
 * "Arbeitszeitkonto" = Übertrag aus dem Vorjahr + Saldo bis heute (calcOvertimeToDate) — dieselbe Zahl
 * wie "Gesamt Überstunden" in Berichte und auf der Urlaub-Seite.
 */

import type { TimeEntry } from "@workly/shared";
import { makePdfTextSafe } from "./pdfSafe";
import { addVorschauWatermark } from "./watermark";
import { notdienstBelongsToMonth } from "@/lib/utils/weekMonth";
import { calcOvertimeToDate, DEFAULT_TARGET_HOURS_PER_MONTH } from "@/lib/utils/monthStats";
import {
  pdfMonthStats, pdfPersonName, drawBriefkopf, drawUnterschrift, minsToTime, pad2, MONTHS_DE,
  type MonthStats, type NotdienstEntry, type ProfileInfo,
} from "./monthlyReportPdf";

export interface YearlyReportInput {
  year:      number;
  entries:   TimeEntry[];
  notdienst: NotdienstEntry[];
  feiertage: Record<string, string>;
  profile:   ProfileInfo;
  /** Soll pro Monat in Stunden (Vertrag > Lohn-Einstellung > 174) — wie auf dem Bildschirm */
  targetHoursPerMonth?: number;
  /** Firma: Soll je Monat (Index 0 = Januar) aus reports/data — Ein-/Austritt anteilig, außerhalb der Zugehörigkeit 0 */
  sollMonate?: { targetHours: number; feiertage: Record<string, string> }[];
  /** Firma, laufendes Jahr: Soll des laufenden Monats bis heute (für das Arbeitszeitkonto) */
  sollHeute?: { targetHours: number; feiertage: Record<string, string> };
  /** Überstunden-Übertrag aus dem Vorjahr in Minuten (lib/vacation/overtimeCarry → carryMin) */
  uebertragMins?: number;
  /** Stichtag (Tests); Standard: heute */
  today?:    Date;
}

export interface YearRow { month: number; stats: MonthStats | null; saldoMins: number }

export interface YearTotals {
  arbeitstage: number; standardMins: number; istMins: number; ndMins: number;
  diffMins: number; urlaub: number; krank: number; notdienstCount: number; monate: number;
  /** Übertrag aus dem Vorjahr */
  uebertragMins: number;
  /** Übertrag + Saldo bis Stichtag (= Berichte "Gesamt Überstunden") */
  kontoMins: number;
}

/** 12 Zeilen (null = Monat liegt in der Zukunft) + laufender Saldo (ab Übertrag) + Summen. */
export function calcYearRows(input: Omit<YearlyReportInput, "profile">): { rows: YearRow[]; totals: YearTotals } {
  const today = input.today ?? new Date();
  const lastMonth = input.year < today.getFullYear() ? 12
    : input.year > today.getFullYear() ? 0
    : today.getMonth() + 1;

  const uebertragMins = Math.round(input.uebertragMins ?? 0);
  const targetHoursPerMonth = input.targetHoursPerMonth ?? DEFAULT_TARGET_HOURS_PER_MONTH;
  const totals: YearTotals = {
    arbeitstage: 0, standardMins: 0, istMins: 0, ndMins: 0,
    diffMins: 0, urlaub: 0, krank: 0, notdienstCount: 0, monate: 0,
    uebertragMins, kontoMins: uebertragMins,
  };
  let saldo = uebertragMins;
  const rows: YearRow[] = [];
  for (let month = 1; month <= 12; month++) {
    if (month > lastMonth) { rows.push({ month, stats: null, saldoMins: saldo }); continue; }
    const prefix = `${input.year}-${pad2(month)}-`;
    const soll = input.sollMonate?.[month - 1];
    const stats = pdfMonthStats({
      year: input.year, month,
      entries:   input.entries.filter(e => e.date.startsWith(prefix)),
      notdienst: input.notdienst.filter(n => notdienstBelongsToMonth(n.date, input.year, month)),
      feiertage: soll?.feiertage ?? input.feiertage,
      targetHoursPerMonth: soll?.targetHours ?? targetHoursPerMonth,
    });
    saldo += stats.diffMins;
    rows.push({ month, stats, saldoMins: saldo });
    totals.arbeitstage    += stats.arbeitstage;
    totals.standardMins   += stats.standardMins;
    totals.istMins        += stats.istMins;
    totals.ndMins         += stats.ndMins;
    totals.diffMins       += stats.diffMins;
    totals.urlaub         += stats.urlaub;
    totals.krank          += stats.krank;
    totals.notdienstCount += stats.notdienstCount;
    totals.monate++;
  }
  const iso = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  // Ein-/Austritt im Jahr: Konto = Saldo der Vormonate + laufender Monat bis heute (Soll nur im Zeitraum der Zugehörigkeit)
  const anteilig = input.sollMonate?.some(s => s.targetHours !== targetHoursPerMonth) ?? false;
  if (anteilig) {
    const laufend = input.year === today.getFullYear() && lastMonth > 0 && input.sollHeute;
    if (laufend) {
      const todayISO = iso(today);
      const cut = pdfMonthStats({
        year: input.year, month: lastMonth,
        entries:   input.entries.filter(e => e.date.startsWith(`${input.year}-${pad2(lastMonth)}-`) && e.date <= todayISO),
        notdienst: input.notdienst.filter(n => notdienstBelongsToMonth(n.date, input.year, lastMonth) && n.date <= todayISO),
        feiertage: input.sollHeute!.feiertage,
        targetHoursPerMonth: input.sollHeute!.targetHours,
      });
      totals.kontoMins = (rows[lastMonth - 2]?.saldoMins ?? uebertragMins) + cut.diffMins;
    } else totals.kontoMins = saldo;
  }
  // Saldo bis heute wie Berichte/Urlaub: vorausgefüllte Zukunftstage zählen nicht
  else if (lastMonth > 0) {
    const yearEnd = `${input.year}-12-31`;
    const todayISO = iso(today) < yearEnd ? iso(today) : yearEnd;
    totals.kontoMins = uebertragMins + Math.round(calcOvertimeToDate({
      entries: input.entries,
      ndEntries: input.notdienst.map(n => ({
        date: n.date, start_time: n.start_time || null, end_time: n.end_time || null, erledigt: !!(n.erledigt || n.bezahlt),
      })),
      feiertage: input.feiertage, year: input.year, targetHoursPerMonth, todayISO,
    }).diffMin);
  }
  return { rows, totals };
}

const signed = (m: number) => `${m >= 0 ? "+" : ""}${minsToTime(m)}`;

/** Normal: speichert die Datei. vorschau: Wasserzeichen + Blob zurück (Basic, nur ansehen). */
export async function generateYearlyReportPDF(input: YearlyReportInput, opts: { vorschau?: boolean } = {}): Promise<Blob | void> {
  const { default: jsPDF } = await import("jspdf");
  const { rows, totals } = calcYearRows(input);

  const maName = pdfPersonName(input.profile);
  const heute = input.today ?? new Date();
  const heuteStr = `${pad2(heute.getDate())}.${pad2(heute.getMonth() + 1)}.${heute.getFullYear()}`;

  const doc = makePdfTextSafe(new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" }));
  const W = 210, L = 14, R = 196, CW = R - L;
  let y = drawBriefkopf(doc, input.profile, 14);
  y += 5;
  doc.setDrawColor(80); doc.setLineWidth(0.4); doc.line(L, y, R, y); y += 7;

  doc.setFontSize(14); doc.setFont("helvetica", "bold");
  doc.text("JAHRESBERICHT ARBEITSZEIT", W / 2, y, { align: "center" }); y += 6;
  doc.setFontSize(11);
  doc.text(String(input.year), W / 2, y, { align: "center" }); y += 5;
  doc.setFontSize(9); doc.setFont("helvetica", "normal");
  const head = [`Mitarbeiter: ${maName}`];
  if (input.profile.personal_nr) head.push(`Pers-Nr.: ${input.profile.personal_nr}`);
  if (input.profile.abteilung)   head.push(`Abteilung: ${input.profile.abteilung}`);
  doc.text(head.join("   "), W / 2, y, { align: "center" }); y += 8;

  // ── Monatstabelle ──
  const cols = ["Monat", "Arb.-Tage", "Soll", "Ist", "Notdienst", "Differenz", "Saldo", "Urlaub", "Krank"];
  const x = [L + 2, L + 30, L + 50, L + 70, L + 90, L + 112, L + 134, L + 154, L + 170];
  doc.setFillColor(60, 60, 60); doc.rect(L, y - 4, CW, 6, "F");
  doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(255);
  cols.forEach((c, i) => doc.text(c, x[i]!, y));
  doc.setTextColor(0); y += 6;

  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
  rows.forEach((r, i) => {
    if (i % 2 === 1) { doc.setFillColor(245, 245, 245); doc.rect(L, y - 3.8, CW, 5.6, "F"); }
    doc.text(MONTHS_DE[r.month - 1]!, x[0]!, y);
    if (!r.stats) {
      doc.setTextColor(150); doc.text("—", x[1]!, y); doc.setTextColor(0);
    } else {
      const s = r.stats;
      doc.text(String(s.arbeitstage), x[1]!, y);
      doc.text(minsToTime(s.standardMins), x[2]!, y);
      doc.text(minsToTime(s.istMins), x[3]!, y);
      doc.text(s.ndMins ? minsToTime(s.ndMins) : "—", x[4]!, y);
      doc.setFont("helvetica", "bold"); doc.text(signed(s.diffMins), x[5]!, y);
      doc.setFont("helvetica", "normal"); doc.text(signed(r.saldoMins), x[6]!, y);
      doc.text(String(s.urlaub), x[7]!, y);
      doc.text(String(s.krank), x[8]!, y);
    }
    y += 5.6;
  });

  doc.setDrawColor(80); doc.setLineWidth(0.3); doc.line(L, y - 3.2, R, y - 3.2); y += 1.5;
  doc.setFont("helvetica", "bold");
  doc.text("Summe", x[0]!, y);
  doc.text(String(totals.arbeitstage), x[1]!, y);
  doc.text(minsToTime(totals.standardMins), x[2]!, y);
  doc.text(minsToTime(totals.istMins), x[3]!, y);
  doc.text(totals.ndMins ? minsToTime(totals.ndMins) : "—", x[4]!, y);
  doc.text(signed(totals.diffMins), x[5]!, y);
  doc.text(String(totals.urlaub), x[7]!, y);
  doc.text(String(totals.krank), x[8]!, y);
  y += 10;

  // ── Zusammenfassung ──
  doc.setFontSize(9.5);
  const bisHeute = totals.monate < 12 ? ` (Stand ${heuteStr})` : "";
  doc.text(`Arbeitszeitkonto ${input.year}${bisHeute}: ${signed(totals.kontoMins)} Std`, L + 2, y); y += 5.5;
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
  if (totals.uebertragMins !== 0) {
    doc.text(`davon Übertrag aus ${input.year - 1}: ${signed(totals.uebertragMins)} Std`, L + 2, y); y += 5;
  }
  doc.text(`Ist inkl. Notdienst ${minsToTime(totals.istMins + totals.ndMins)} Std von ${minsToTime(totals.standardMins)} Std Soll · `
    + `${totals.urlaub} Urlaubstage · ${totals.krank} Krankheitstage · ${totals.notdienstCount}× Notdienst`, L + 2, y); y += 5;
  if (totals.monate < 12) {
    doc.setTextColor(110);
    doc.text(`Stand ${heuteStr}: berücksichtigt Januar bis ${MONTHS_DE[totals.monate - 1] ?? "—"}.`, L + 2, y);
    doc.setTextColor(0); y += 5;
  }
  doc.setTextColor(110); doc.setFontSize(7.5);
  doc.text("Ist = Arbeit + Urlaub/Krank/Feiertag (je Werktag 8 Std). Notdienst wird dem Monat zugeordnet, in dem der Sonntag seiner Woche liegt.", L + 2, y, { maxWidth: CW - 4 });
  doc.setTextColor(0);

  drawUnterschrift(doc, input.profile, Math.max(y + 20, 258), maName, heuteStr);
  if (opts.vorschau) {
    addVorschauWatermark(doc);
    return doc.output("blob");
  }
  doc.save(`Jahresbericht_${input.year}_${maName}.pdf`.replace(/[^a-zA-Z0-9_.äöüÄÖÜß-]/g, "_"));
}
