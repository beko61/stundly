/**
 * Monatsbericht PDF — Almanya iş saati aylık raporu
 * Ported & adapted from internettesiz HTML's generateMonthPDF.
 *
 * İçerik:
 *   1. Header (firma + adres)
 *   2. Başlık (Monatsbericht + ay/yıl + Mitarbeiter)
 *   3. ZUSAMMENFASSUNG (5 satır özet)
 *   4. TAGESÜBERSICHT (gün gün tablo, hafta sonu zebra)
 *   5. NOTDIENST-DETAILS (varsa)
 *   6. UNTERSCHRIFT (imza alanı)
 */

import { calculateWorkDuration } from "@workly/shared";
import type { TimeEntry } from "@workly/shared";
import { calcMonthStats, dayStdMinsOf, DEFAULT_TARGET_HOURS_PER_MONTH } from "@/lib/utils/monthStats";
import { nameParts } from "@/lib/utils/personName";
import { makePdfTextSafe } from "./pdfSafe";
import { addVorschauWatermark } from "./watermark";

/** Link in der Fußzeile ("Erstellt mit Stundly") */
const STUNDLY_URL = "https://stundly.de";

export const MONTHS_DE = [
  "Januar","Februar","März","April","Mai","Juni",
  "Juli","August","September","Oktober","November","Dezember"
];
const TAGE_KURZ = ["So","Mo","Di","Mi","Do","Fr","Sa"];

export interface NotdienstEntry {
  date:       string;
  start_time: string;
  end_time:   string;
  hours?:     string;      // "HH:MM" — opsiyonel, hesaplanır
  erledigt?:  boolean;     // ödendi/tamamlandı
  bezahlt?:   boolean;     // alternatif isim
  note?:      string | null;
  kunde?:     string | null;
  adresse?:   string | null;
}

/** Spalte "Kunde / Adresse": Kunde (sonst Notiz), dahinter die Einsatzadresse */
export function notdienstKundeText(nd: Pick<NotdienstEntry, "kunde" | "note" | "adresse">): string {
  return [nd.kunde || nd.note, nd.adresse].map((s) => (s ?? "").trim()).filter(Boolean).join(", ");
}

export interface ProfileInfo {
  // Mitarbeiter
  vorname?:        string;
  nachname?:       string;
  /** Registrierung speichert nur den vollen Namen — Fallback, wenn Vor-/Nachname leer sind */
  full_name?:      string | null;
  personal_nr?:    string;
  abteilung?:      string;
  vorgesetzter?:   string;
  signature_data?: string | null;  // base64 PNG, Unterschrift
  // Firma
  company_name?:   string;
  firma_strasse?:  string;
  firma_plz?:      string;
  firma_ort?:      string;
  firma_telefon?:  string;
  company_email?:  string;
  logo_data?:      string | null;  // base64 PNG, Logo
}

export interface MonthlyReportInput {
  year:       number;
  month:      number; // 1-12
  entries:    TimeEntry[];
  notdienst:  NotdienstEntry[];
  feiertage:  Record<string, string>;
  profile:    ProfileInfo;
  /** Soll pro Monat in Stunden (Vertrag > Lohn-Einstellung > 174) — dieselbe Zahl wie auf dem Bildschirm */
  targetHoursPerMonth?: number;
}

// ───────────────────────────────────────────────────────────────
// Yardımcı fonksiyonlar
// ───────────────────────────────────────────────────────────────

export function minsToTime(m: number): string {
  const sign  = m < 0 ? "-" : "";
  const abs   = Math.abs(m);
  const h     = Math.floor(abs / 60);
  const mm    = abs % 60;
  return `${sign}${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** "07:00:00" (DB) → "07:00" */
export function hhmm(t: string | null | undefined): string {
  return t ? t.slice(0, 5) : "--";
}

/** Name für Kopf und Unterschrift: Vor-/Nachname, sonst aus full_name */
export function pdfPersonName(p: ProfileInfo): string {
  const n = nameParts(p);
  return [n.vorname, n.nachname].filter(Boolean).join(" ") || "Mitarbeiter";
}

function entryNetMins(e: TimeEntry): number {
  if (!e.start_time || !e.end_time) return 0;
  return calculateWorkDuration(e.start_time, e.end_time, e.break_minutes ?? 0).net_minutes;
}

function ndMinsOf(nd: NotdienstEntry): number {
  if (!nd.start_time || !nd.end_time) return 0;
  return calculateWorkDuration(nd.start_time, nd.end_time, 0).net_minutes;
}

// ───────────────────────────────────────────────────────────────
// Aylık istatistik — dieselbe Rechnung wie Bildschirm und Lohn (lib/utils/monthStats)
// ───────────────────────────────────────────────────────────────

export interface MonthStats {
  /** Mo–Fr ohne Feiertage */
  arbeitstage:    number;
  /** Arbeit = nur Arbeitszeit */
  arbeitMins:     number;
  /** Urlaub + Krank + Feiertag (bezahlte Abwesenheit, Mo–Fr 8h) */
  bezahltAbwMins: number;
  /** Ist = Arbeit + bezahlte Abwesenheit (ohne Notdienst) */
  istMins:        number;
  /** Soll (Vertrag/Lohn-Einstellung) */
  standardMins:   number;
  /** Ist + Notdienst − Soll */
  diffMins:       number;
  urlaub:         number;
  krank:          number;
  notdienstCount: number;
  ndPaid:         number;
  feiertage:      number;
  ndMins:         number;
}

export function pdfMonthStats(input: Omit<MonthlyReportInput, "profile">): MonthStats {
  const prefix = `${input.year}-${pad2(input.month)}-`;
  const r = calcMonthStats({
    entries:   input.entries.filter(e => e.date.startsWith(prefix)),
    ndEntries: input.notdienst.map(nd => ({
      date: nd.date, start_time: nd.start_time || null, end_time: nd.end_time || null,
      erledigt: !!(nd.erledigt || nd.bezahlt),
    })),
    feiertage: input.feiertage,
    year: input.year, month: input.month,
    targetHoursPerMonth: input.targetHoursPerMonth ?? DEFAULT_TARGET_HOURS_PER_MONTH,
  });
  return {
    arbeitstage:    r.workDaysInPeriod,
    arbeitMins:     r.workedMinPure,
    bezahltAbwMins: r.paidAbsenceMin,
    istMins:        r.workedMin,
    standardMins:   Math.round(r.targetMin),
    diffMins:       Math.round(r.diffMin),
    urlaub:         r.urlaubDays,
    krank:          r.krankDays,
    notdienstCount: r.ndCount,
    ndPaid:         r.ndPaid,
    feiertage:      r.feiertagDays,
    ndMins:         r.ndMin,
  };
}

// ───────────────────────────────────────────────────────────────
// Gemeinsam mit dem Jahresbericht (yearlyReportPdf.ts)
// ───────────────────────────────────────────────────────────────

type PdfDoc = InstanceType<typeof import("jspdf").default>;

/** Briefkopf (Logo + Firma, zentriert). Gibt das neue y zurück. */
export function drawBriefkopf(doc: PdfDoc, profile: ProfileInfo, y: number): number {
  const W = 210;
  // ── Briefkopf: Logo + Firma bilgileri ORTALANMIŞ ────────────────
  const LOGO_SIZE = 22;
  if (profile.logo_data) {
    try {
      doc.addImage(profile.logo_data, "PNG", (W - LOGO_SIZE) / 2, y, LOGO_SIZE, LOGO_SIZE);
      y += LOGO_SIZE + 3;
    } catch {
      // Logo yüklenemediyse atla
    }
  }

  doc.setTextColor(0);
  doc.setFontSize(14); doc.setFont("helvetica", "bold");
  doc.text(profile.company_name || "Stundly", W / 2, y + 4, { align: "center" });
  y += 6;

  doc.setFontSize(9); doc.setFont("helvetica", "normal");
  if (profile.firma_strasse) {
    doc.text(profile.firma_strasse, W / 2, y + 3, { align: "center" });
    y += 4;
  }
  if (profile.firma_plz || profile.firma_ort) {
    doc.text([profile.firma_plz, profile.firma_ort].filter(Boolean).join(" "), W / 2, y + 3, { align: "center" });
    y += 4;
  }
  if (profile.firma_telefon) {
    doc.text(`Tel.: ${profile.firma_telefon}`, W / 2, y + 3, { align: "center" });
    y += 4;
  }
  if (profile.company_email) {
    doc.text(profile.company_email, W / 2, y + 3, { align: "center" });
    y += 4;
  }

  return y;
}

/** Unterschriften Mitarbeiter (links, ggf. gespeicherte Signatur) + Vorgesetzte/r (rechts) + Fußzeile. */
export function drawUnterschrift(doc: PdfDoc, profile: ProfileInfo, y: number, maName: string, heuteStr: string): void {
  const W = 210, L = 14, R = 196;
  // Sol: Mitarbeiter — varsa kayıtlı imzayı çizgiye yerleştir
  if (profile.signature_data) {
    try {
      // İmza: 35 mm genişlik, 12 mm yükseklik, sol blok ortalı
      doc.addImage(profile.signature_data, "PNG", L + 17, y - 12, 36, 12);
    } catch { /* signature yüklenemediyse atla */ }
  }
  doc.setDrawColor(80); doc.setLineWidth(0.3);
  doc.line(L, y, L + 70, y);
  doc.line(R - 70, y, R, y);
  doc.setFontSize(7.5); doc.setFont("helvetica", "normal");
  doc.text(`${maName} — ${heuteStr}`, L + 35, y + 4, { align: "center" });
  // Sağ: Vorgesetzter — adı varsa altında yaz
  const supLabel = profile.vorgesetzter
    ? `${profile.vorgesetzter} — Datum`
    : "Vorgesetzte/r — Datum";
  doc.text(supLabel, R - 35, y + 4, { align: "center" });
  y += 12;
  doc.setFontSize(6.5); doc.setTextColor(140);
  const footer = `Erstellt am ${heuteStr} mit Stundly · stundly.de`;
  doc.text(footer, W/2, y, { align: "center" });
  const fw = doc.getTextWidth(footer);
  doc.link(W/2 - fw/2, y - 2.5, fw, 3.5, { url: STUNDLY_URL });
}

// ───────────────────────────────────────────────────────────────
// Ana fonksiyon — PDF üret + indir
// ───────────────────────────────────────────────────────────────

/**
 * Zeilen der Notdienst-Tabelle: echtes Datum (die Woche kann im Vormonat beginnen), nach Datum sortiert,
 * Zeiten ohne Sekunden.
 */
export function notdienstRows(notdienst: readonly NotdienstEntry[]): Array<{
  nd: NotdienstEntry; datum: string; tag: string; zeit: string; mins: number; paid: boolean;
}> {
  return [...notdienst]
    .sort((a, b) => a.date.localeCompare(b.date) || (a.start_time ?? "").localeCompare(b.start_time ?? ""))
    .map((nd) => {
      const [y = 0, m = 1, d = 1] = nd.date.split("-").map(Number);
      return {
        nd,
        datum: `${pad2(d)}.${pad2(m)}.`,
        tag:   TAGE_KURZ[new Date(y, m - 1, d).getDay()]!,
        zeit:  `${hhmm(nd.start_time)}-${hhmm(nd.end_time)}`,
        mins:  ndMinsOf(nd),
        paid:  !!(nd.erledigt || nd.bezahlt),
      };
    });
}

/** Normal: speichert die Datei. vorschau: Wasserzeichen + Blob zurück (Basic, nur ansehen). */
export async function generateMonthlyReportPDF(input: MonthlyReportInput, opts: { vorschau?: boolean } = {}): Promise<Blob | void> {
  const { default: jsPDF } = await import("jspdf");

  const stats = pdfMonthStats(input);
  const gesamtMit = stats.istMins + stats.ndMins;
  const daysInMonth = new Date(input.year, input.month, 0).getDate();
  const entryMap = new Map(input.entries.map(e => [e.date, e]));

  const maName = pdfPersonName(input.profile);

  const heute = new Date();
  const heuteStr = `${pad2(heute.getDate())}.${pad2(heute.getMonth()+1)}.${heute.getFullYear()}`;

  // Latin-1-sicher: "Name — Datum" verlor sonst den Gedankenstrich (siehe pdfSafe)
  const doc = makePdfTextSafe(new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" }));
  const W = 210, L = 14, R = 196, CW = R - L;
  let y = 14;

  const checkPage = (need: number) => {
    if (y + need > 285) { doc.addPage(); y = 16; }
  };

  y = drawBriefkopf(doc, input.profile, y);
  y += 5;
  doc.setDrawColor(80); doc.setLineWidth(0.4); doc.line(L, y, R, y); y += 7;

  // Başlık
  doc.setFontSize(14); doc.setFont("helvetica", "bold");
  doc.text("MONATSBERICHT ARBEITSZEIT", W/2, y, { align: "center" }); y += 6;
  doc.setFontSize(11); doc.setFont("helvetica", "bold");
  doc.text(`${MONTHS_DE[input.month - 1]} ${input.year}`, W/2, y, { align: "center" }); y += 5;

  // Mitarbeiter satırı: ad + Pers-Nr + Abteilung
  doc.setFontSize(9); doc.setFont("helvetica", "normal");
  const headerParts = [`Mitarbeiter: ${maName}`];
  if (input.profile.personal_nr) headerParts.push(`Pers-Nr.: ${input.profile.personal_nr}`);
  if (input.profile.abteilung)   headerParts.push(`Abteilung: ${input.profile.abteilung}`);
  doc.text(headerParts.join("   "), W/2, y, { align: "center" }); y += 8;

  // Section helper
  const secTitle = (t: string) => {
    checkPage(12);
    doc.setFillColor(60, 60, 60);
    doc.rect(L, y - 4, CW, 6, "F");
    doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(255);
    doc.text(t, L + 2, y); doc.setTextColor(0); y += 7;
  };

  // ===== ZUSAMMENFASSUNG =====
  secTitle("ZUSAMMENFASSUNG");
  const sumRow = (l1: string, v1: string | number, l2: string, v2: string | number) => {
    doc.setFontSize(8.5); doc.setFont("helvetica", "normal");
    doc.text(l1, L + 2, y); doc.setFont("helvetica", "bold");
    doc.text(String(v1), L + 48, y);
    doc.setFont("helvetica", "normal"); doc.text(l2, L + 98, y);
    doc.setFont("helvetica", "bold"); doc.text(String(v2), L + 150, y);
    doc.setDrawColor(225); doc.setLineWidth(0.1); doc.line(L, y + 1.5, R, y + 1.5); y += 5.5;
  };
  sumRow("Arbeitstage:", stats.arbeitstage, "Soll-Stunden:", `${minsToTime(stats.standardMins)} Std`);
  sumRow("Arbeit:", `${minsToTime(stats.arbeitMins)} Std`, "Urlaub/Krank/Feiertag:", `${minsToTime(stats.bezahltAbwMins)} Std`);
  sumRow("Ist (ohne Notdienst):", `${minsToTime(stats.istMins)} Std`, "Differenz:", `${stats.diffMins >= 0 ? "+" : ""}${minsToTime(stats.diffMins)}`);
  sumRow("Notdienst:", `${stats.notdienstCount}x  (${minsToTime(stats.ndMins)} Std)`, "davon bezahlt:", `${stats.ndPaid} / ${stats.notdienstCount}`);
  sumRow("Urlaub:", `${stats.urlaub} Tage`, "Krank:", `${stats.krank} Tage`);
  sumRow("Feiertage:", `${stats.feiertage} Tage`, "Ist mit Notdienst:", `${minsToTime(gesamtMit)} Std`);
  doc.setFontSize(7); doc.setFont("helvetica", "normal"); doc.setTextColor(110);
  doc.text("Arbeit = erfasste Arbeitszeit. Ist = Arbeit + bezahlte Abwesenheit (Urlaub/Krank/Feiertag je Werktag 8 Std). Differenz = Ist + Notdienst - Soll.", L + 2, y, { maxWidth: CW - 4 });
  doc.setTextColor(0); y += 4;
  y += 4;

  // ===== TAGESÜBERSICHT =====
  secTitle("TAGESÜBERSICHT");
  const cx = [L + 1, L + 18, L + 30, L + 72, L + 96, L + 120, L + 150];
  const thRow = () => {
    doc.setFillColor(235, 235, 235); doc.rect(L, y - 4, CW, 5.5, "F");
    doc.setFontSize(7.5); doc.setFont("helvetica", "bold"); doc.setTextColor(40);
    doc.text("Datum", cx[0]!, y); doc.text("Tag", cx[1]!, y); doc.text("Status", cx[2]!, y);
    doc.text("Start", cx[3]!, y); doc.text("Pause", cx[4]!, y); doc.text("Ende", cx[5]!, y);
    doc.text("Std", cx[6]!, y);
    doc.setTextColor(0); y += 5.5;
  };
  thRow();
  doc.setFontSize(7.5);

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${input.year}-${pad2(input.month)}-${pad2(d)}`;
    const dow = new Date(input.year, input.month - 1, d).getDay();
    const weekend = dow === 0 || dow === 6;
    const isFeiertag = !!input.feiertage[dateStr];
    const e = entryMap.get(dateStr);

    checkPage(6);
    if (y === 16) { thRow(); doc.setFontSize(7.5); }

    let status = "Frei";
    if (e?.day_type === "arbeiten")     status = "Arbeiten";
    else if (e?.day_type === "urlaub")  status = "Urlaub";
    else if (e?.day_type === "krank")   status = "Krank";
    else if (e?.day_type === "feiertag" || (isFeiertag && !e)) status = "Feiertag";
    else if (weekend) status = "Wochenende";

    if (weekend) {
      doc.setFillColor(247, 247, 247); doc.rect(L, y - 3.6, CW, 5, "F");
    }
    doc.setFont("helvetica", "normal");
    doc.setTextColor(weekend ? 130 : 0);

    doc.text(`${pad2(d)}.${pad2(input.month)}.`, cx[0]!, y);
    doc.text(TAGE_KURZ[dow]!, cx[1]!, y);
    doc.text(status, cx[2]!, y);

    const showTimes = e?.day_type === "arbeiten" && e.start_time;
    if (showTimes && e) {
      doc.text(hhmm(e.start_time), cx[3]!, y);
      doc.text(e.break_minutes != null ? `${pad2(Math.floor(e.break_minutes/60))}:${pad2(e.break_minutes%60)}` : "-", cx[4]!, y);
      doc.text(hhmm(e.end_time), cx[5]!, y);
    } else {
      doc.text("-", cx[3]!, y); doc.text("-", cx[4]!, y); doc.text("-", cx[5]!, y);
    }

    // Std column
    let dStd = "";
    if (status === "Arbeiten" && e) {
      dStd = minsToTime(entryNetMins(e));
    } else if (status === "Urlaub" || status === "Krank" || status === "Feiertag") {
      dStd = minsToTime(dayStdMinsOf(dateStr));
    }
    doc.setFont("helvetica", "bold");
    doc.text(dStd || "-", cx[6]!, y);
    doc.setTextColor(0);
    y += 4.8;
  }

  // Summe-Zeile
  checkPage(8);
  doc.setDrawColor(80); doc.setLineWidth(0.3); doc.line(L, y - 1, R, y - 1); y += 3;
  doc.setFontSize(8.5); doc.setFont("helvetica", "bold");
  doc.text("Summe Ist (ohne Notdienst):", cx[0]!, y);
  doc.text(`${minsToTime(stats.istMins)} Std`, cx[6]! - 4, y);
  y += 8;

  // ===== NOTDIENST-DETAILS =====
  if (input.notdienst.length > 0) {
    checkPage(20);
    secTitle(`NOTDIENST-DETAILS (${input.notdienst.length} Einsätze)`);
    const nx = [L + 1, L + 16, L + 28, L + 58, L + 74, L + 92];
    doc.setFillColor(235, 235, 235); doc.rect(L, y - 4, CW, 5.5, "F");
    doc.setFontSize(7.5); doc.setFont("helvetica", "bold"); doc.setTextColor(40);
    doc.text("Datum", nx[0]!, y); doc.text("Tag", nx[1]!, y); doc.text("Zeit", nx[2]!, y);
    doc.text("Std", nx[3]!, y); doc.text("Bezahlt", nx[4]!, y); doc.text("Kunde / Adresse", nx[5]!, y);
    doc.setTextColor(0); y += 5.5;
    doc.setFontSize(7.5);

    for (const row of notdienstRows(input.notdienst)) {
      checkPage(9);
      const { nd, paid } = row;

      doc.setFont("helvetica", "normal");
      doc.text(row.datum, nx[0]!, y);
      doc.text(row.tag, nx[1]!, y);
      doc.text(row.zeit, nx[2]!, y);
      doc.setFont("helvetica", "bold"); doc.text(minsToTime(row.mins), nx[3]!, y);
      doc.setFont("helvetica", "normal");
      if (paid) doc.setTextColor(20, 120, 40); else doc.setTextColor(200, 50, 40);
      doc.text(paid ? "JA" : "NEIN", nx[4]!, y);
      doc.setTextColor(0);
      // lange Adressen umbrechen statt abschneiden (max. 2 Zeilen)
      const kundeLines = (doc.splitTextToSize(notdienstKundeText(nd), R - nx[5]!) as string[]).slice(0, 2);
      doc.text(kundeLines, nx[5]!, y);
      y += 4.8 + (kundeLines.length - 1) * 3.4;
    }
    checkPage(8);
    doc.setDrawColor(80); doc.setLineWidth(0.3); doc.line(L, y - 1, R, y - 1); y += 3;
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5);
    doc.text("Summe Notdienst:", nx[0]!, y);
    doc.text(`${minsToTime(stats.ndMins)} Std   (${stats.ndPaid} bezahlt, ${stats.notdienstCount - stats.ndPaid} offen)`, nx[3]! - 2, y);
    y += 8;
  }

  // ===== UNTERSCHRIFT =====
  checkPage(35);
  y = Math.max(y, 258);

  drawUnterschrift(doc, input.profile, y, maName, heuteStr);

  if (opts.vorschau) {
    addVorschauWatermark(doc);
    return doc.output("blob");
  }
  doc.save(`Monatsbericht_${MONTHS_DE[input.month - 1]}_${input.year}.pdf`);
}
