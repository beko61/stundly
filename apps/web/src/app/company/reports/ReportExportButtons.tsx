"use client";

import { useState } from "react";
// generateMonthlyReportPDF: dynamic import (~200KB @react-pdf/renderer + jspdf)
// Sadece PDF butonuna basınca yüklenir — initial bundle'da yok.
import { buildCsvDetail, buildCsvSummary, csvDownload } from "@/lib/export/csvExport";
import { buildDatevMonthlyCsv, datevDownload, splitFullName } from "@/lib/export/datevExport";
import type { SalarySettings, TimeEntry } from "@workly/shared";

interface EmployeeData {
  profile:   Record<string, unknown>;
  entries:   TimeEntry[];
  notdienst: Array<{
    date: string; start_time: string | null; end_time: string | null;
    erledigt?: boolean | null; kunde?: string | null; adresse?: string | null; note?: string | null;
  }>;
  /** Notdienste des Vormonats (nur Monatsabruf) — DATEV-Bonus wie im Gehalt */
  notdienstVormonat?: EmployeeData["notdienst"];
  /** Lohn-Einstellung des Jahres, Vertrag angewendet (Server) */
  settings: SalarySettings;
  /** Soll pro Monat: Vertrag > Lohn-Einstellung > 174 (wie Lohn-Vorbereitung) */
  targetHoursPerMonth: number;
  /** Feiertage seines Bundeslands */
  feiertage: Record<string, string>;
  /** Soll je Monat mit Ein-/Austritt anteilig (nur Jahresbericht) */
  sollMonate?: { targetHours: number; feiertage: Record<string, string> }[];
  /** Soll des laufenden Monats bis heute (nur Jahresbericht des laufenden Jahres) */
  sollHeute?: { targetHours: number; feiertage: Record<string, string> };
  /** Überstunden-Übertrag aus dem Vorjahr (nur Jahresbericht) */
  uebertragMins: number | null;
}
interface DataPayload {
  year: number;
  month: number;
  bundesland: string;
  companyName: string | null;
  feiertage: Record<string, string>;
  employees: EmployeeData[];
}

const MONTHS = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];

async function fetchData(year: number, month: number, userId?: string, scope?: "year"): Promise<DataPayload> {
  const params = new URLSearchParams({ year: String(year), month: String(month) });
  if (userId) params.set("userId", userId);
  if (scope) params.set("scope", scope);
  const res = await fetch(`/api/company/reports/data?${params}`);
  if (!res.ok) throw new Error("Daten konnten nicht geladen werden");
  return res.json();
}

function fmtFilename(part: string, year: number, month: number): string {
  return `${part}_${MONTHS[month - 1]}_${year}`.replace(/[^a-zA-Z0-9_äöüÄÖÜß]/g, "_");
}

// ── Tek Mitarbeiter: PDF veya CSV detail ────────────────────────────
export function EmployeeExportButtons({
  userId, fullName, year, month,
}: {
  userId: string; fullName: string; year: number; month: number;
}) {
  const [busy, setBusy] = useState<"pdf" | "csv" | "jahr" | null>(null);
  const [err,  setErr]  = useState<string | null>(null);

  async function download(format: "pdf" | "csv" | "jahr") {
    setBusy(format); setErr(null);
    try {
      const data = await fetchData(year, month, userId, format === "jahr" ? "year" : undefined);
      const emp  = data.employees[0];
      if (!emp) { setErr("Mitarbeiter nicht gefunden"); setBusy(null); return; }

      if (format === "jahr") {
        // Jahresbericht zum Unterschreiben — gleiche Monatsrechnung wie das Monats-PDF
        const { generateYearlyReportPDF } = await import("@/lib/pdf/yearlyReportPdf");
        await generateYearlyReportPDF({
          year: data.year,
          entries:   emp.entries,
          notdienst: emp.notdienst.map(n => ({
            date: n.date, start_time: n.start_time ?? "", end_time: n.end_time ?? "",
            ...(n.erledigt != null ? { erledigt: !!n.erledigt } : {}),
          })),
          feiertage: emp.feiertage,
          targetHoursPerMonth: emp.targetHoursPerMonth,
          ...(emp.sollMonate ? { sollMonate: emp.sollMonate } : {}),
          ...(emp.sollHeute ? { sollHeute: emp.sollHeute } : {}),
          ...(emp.uebertragMins != null ? { uebertragMins: emp.uebertragMins } : {}),
          profile: emp.profile as Parameters<typeof generateYearlyReportPDF>[0]["profile"],
        });
      } else if (format === "pdf") {
        // Lazy load PDF module (~200KB) — sadece PDF butonuna basınca
        const { generateMonthlyReportPDF } = await import("@/lib/pdf/monthlyReportPdf");
        await generateMonthlyReportPDF({
          year: data.year, month: data.month,
          entries:   emp.entries,
          notdienst: emp.notdienst.map(n => {
            const out: {
              date: string; start_time: string; end_time: string;
              erledigt?: boolean; kunde?: string | null; adresse?: string | null; note?: string | null;
            } = {
              date: n.date,
              start_time: n.start_time ?? "",
              end_time:   n.end_time   ?? "",
            };
            if (n.erledigt != null) out.erledigt = !!n.erledigt;
            if (n.kunde    != null) out.kunde    = n.kunde;
            if (n.adresse  != null) out.adresse  = n.adresse;
            if (n.note     != null) out.note     = n.note;
            return out;
          }),
          feiertage: emp.feiertage,
          targetHoursPerMonth: emp.targetHoursPerMonth,
          profile: emp.profile as Parameters<typeof generateMonthlyReportPDF>[0]["profile"],
        });
      } else {
        const p = emp.profile as { full_name?: string; email?: string; personal_nr?: string };
        const csv = buildCsvDetail({
          year: data.year, month: data.month,
          row: {
            full_name:   p.full_name ?? fullName,
            email:       p.email ?? null,
            personal_nr: p.personal_nr ?? null,
            entries:     emp.entries,
            notdienst:   emp.notdienst,
            feiertage:   emp.feiertage,
          },
        });
        csvDownload(csv, `${fmtFilename(fullName, year, month)}.csv`);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fehler");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <button
        onClick={() => download("pdf")} disabled={busy !== null}
        style={btnStyle("var(--accent2)")}
        title="Monatsbericht als PDF"
      >
        {busy === "pdf" ? "..." : "PDF"}
      </button>
      <button
        onClick={() => download("csv")} disabled={busy !== null}
        style={btnStyle("var(--blue)")}
        title="Detail-CSV (Tagesübersicht)"
      >
        {busy === "csv" ? "..." : "CSV"}
      </button>
      <button
        onClick={() => download("jahr")} disabled={busy !== null}
        style={btnStyle("var(--green)")}
        title={`Jahresbericht ${year} als PDF (zum Unterschreiben)`}
      >
        {busy === "jahr" ? "..." : `Jahr ${year}`}
      </button>
      {err && <span style={{ fontSize: 12, color: "var(--red)" }}>{err}</span>}
    </div>
  );
}

// ── DATEV Bulk: alle Mitarbeiter des Monats (wie Lohn-Vorbereitung) ────────────────────
export function DatevBulkButton({ year, month }: { year: number; month: number }) {
  const [busy, setBusy] = useState(false);
  const [err,  setErr]  = useState<string | null>(null);

  async function downloadDatev() {
    setBusy(true); setErr(null);
    try {
      const data = await fetchData(year, month);
      const rows = data.employees.map(emp => {
        const p = emp.profile as {
          full_name?: string; vorname?: string; nachname?: string;
          email?: string; personal_nr?: string; user_id: string;
        };
        // Nachname/Vorname öncelikle profile'de tanımlıysa, yoksa full_name split
        let vorname  = p.vorname  ?? "";
        let nachname = p.nachname ?? "";
        if (!vorname && !nachname) {
          const s = splitFullName(p.full_name);
          vorname  = s.vorname;
          nachname = s.nachname;
        }
        const personalNr = p.personal_nr || `EMP-${p.user_id.slice(0, 8).toUpperCase()}`;
        return {
          personalNummer: personalNr,
          vorname, nachname,
          entries:   emp.entries,
          // Vormonat (Bonus) + Monat (Stunden/Einsätze)
          notdienst: [...(emp.notdienstVormonat ?? []), ...emp.notdienst],
          settings:  emp.settings,
          feiertage: emp.feiertage,
        };
      });
      const csv = buildDatevMonthlyCsv({ year: data.year, month: data.month, rows });
      datevDownload(csv, `${fmtFilename("DATEV_Lohnjournal", year, month)}.csv`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fehler");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <button
        onClick={downloadDatev} disabled={busy}
        title="Monatliche Lohnstunden als CSV für den DATEV-Import, z. B. für das Steuerbüro"
        style={{
          padding: "9px 16px", borderRadius: 6,
          background: "var(--blue)", color: "var(--on-accent)", border: "none",
          fontWeight: 600, fontSize: 12, cursor: busy ? "wait" : "pointer",
          fontFamily: "var(--font-sans),sans-serif",
        }}
      >
        {busy ? "Wird erstellt..." : "DATEV-Export (CSV)"}
      </button>
      {err && <span style={{ fontSize: 12, color: "var(--red)" }}>{err}</span>}
    </div>
  );
}

// ── Bulk: tüm çalışanlar tek CSV ─────────────────────────────────────
export function BulkCsvButton({ year, month }: { year: number; month: number }) {
  const [busy, setBusy] = useState(false);
  const [err,  setErr]  = useState<string | null>(null);

  async function downloadAll() {
    setBusy(true); setErr(null);
    try {
      const data = await fetchData(year, month);
      const rows = data.employees.map(emp => {
        const p = emp.profile as { full_name?: string; email?: string; personal_nr?: string };
        return {
          full_name:   p.full_name ?? "Unbekannt",
          email:       p.email ?? null,
          personal_nr: p.personal_nr ?? null,
          entries:     emp.entries,
          notdienst:   emp.notdienst,
          feiertage:   emp.feiertage,
        };
      });
      const csv = buildCsvSummary({ year: data.year, month: data.month, rows });
      csvDownload(csv, `${fmtFilename("Monatsuebersicht", year, month)}.csv`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fehler");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <button
        onClick={downloadAll} disabled={busy}
        style={{
          padding: "9px 16px", borderRadius: 6,
          background: "var(--accent2)", color: "var(--on-accent)", border: "none",
          fontWeight: 600, fontSize: 12, cursor: busy ? "wait" : "pointer",
          fontFamily: "var(--font-sans),sans-serif",
        }}
      >
        {busy ? "Wird erstellt..." : "Alle als CSV"}
      </button>
      {err && <span style={{ fontSize: 12, color: "var(--red)" }}>{err}</span>}
    </div>
  );
}

function btnStyle(color: string): React.CSSProperties {
  return {
    padding: "6px 12px", borderRadius: 6,
    background: `color-mix(in srgb, ${color} 14%, transparent)`,
    color, border: `1px solid color-mix(in srgb, ${color} 30%, transparent)`,
    fontWeight: 600, fontSize: 12, cursor: "pointer",
    fontFamily: "var(--font-sans),sans-serif",
  };
}
