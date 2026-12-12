"use client";

import { useState } from "react";
import Link from "next/link";
import { buildCsvSummary, csvDownload } from "@/lib/export/csvExport";

/**
 * Firmen-Demo: Papierzettel → Tabelle prüfen → Summen. Feste Beispieldaten, keine KI, kein Upload.
 * Verhält sich wie /company/import: rot sind nicht zugeordnete Namen und fehlende Zeiten.
 */
interface Row {
  key: number;
  paperName: string;
  employee: string;   // "" = nicht erkannt
  day: string;
  paper: string;
  type: "arbeiten" | "urlaub";
  start: string;
  end: string;
  pause: number;
}

const TEAM = ["Max Mustermann", "Jonas Klein", "Tim Sander"];

const SAMPLE: Row[] = [
  { key: 5, paperName: "T. S.",    employee: "",               day: "Mo", paper: "8 – 16:30, P 30", type: "arbeiten", start: "08:00", end: "16:30", pause: 30 },
  { key: 1, paperName: "Max M.",   employee: "Max Mustermann", day: "Mo", paper: "7 – 16, P 30",    type: "arbeiten", start: "07:00", end: "16:00", pause: 30 },
  { key: 2, paperName: "Max M.",   employee: "Max Mustermann", day: "Di", paper: "7 – 15:30, P 30", type: "arbeiten", start: "07:00", end: "15:30", pause: 30 },
  { key: 3, paperName: "Jonas K.", employee: "Jonas Klein",    day: "Mo", paper: "7 – 16, P 30",    type: "arbeiten", start: "07:00", end: "16:00", pause: 30 },
  { key: 4, paperName: "Jonas K.", employee: "Jonas Klein",    day: "Di", paper: "Urlaub",          type: "urlaub",   start: "",      end: "",      pause: 0 },
];

function rowIssue(r: Row): string | null {
  if (!r.employee) return "Mitarbeiter wählen";
  if (r.type === "arbeiten" && (!r.start || !r.end || r.start === r.end)) return "Zeiten prüfen";
  return null;
}

function minutes(r: Row): number {
  if (r.type !== "arbeiten") return 0;
  const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const span = (m(r.end) - m(r.start) + 1440) % 1440;
  return Math.max(0, span - r.pause);
}

const hm = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;

/** Die Beispielwoche liegt fest im Dezember 2026 (Mo 07.12., Di 08.12.) */
const DATES: Record<string, string> = { Mo: "2026-12-07", Di: "2026-12-08" };

/** Gleiche Datei wie „Alle als CSV“ in den Firmen-Berichten */
function downloadCsv(rows: Row[]) {
  csvDownload(buildCsvSummary({
    year: 2026, month: 12,
    rows: TEAM.map((name) => ({
      full_name: name, email: null, notdienst: [],
      entries: rows.filter((r) => r.employee === name).map((r) => ({
        date: DATES[r.day]!, day_type: r.type, start_time: r.start || null, end_time: r.end || null, break_minutes: r.pause, note: null,
      })),
    })),
  }), "Beispiel_Monatsuebersicht.csv");
}

/** embedded: auf /stundenzettel-digitalisieren, wo die Seite selbst Überschrift und Einleitung hat */
export function FotoTab({ embedded = false }: { embedded?: boolean }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [saved, setSaved] = useState(false);

  function update(key: number, patch: Partial<Row>) {
    setSaved(false);
    setRows((rs) => rs && rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  const open = rows ? rows.filter(rowIssue).length : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        {!embedded && <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Vom Zettel zur Tabelle</h1>}
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>
          Beispiel für Betriebe mit erfundenen Daten. Hier wird kein Foto hochgeladen.
        </p>
      </div>

      <div style={{ background: "#f6f1e2", color: "#26324d", borderRadius: 10, padding: "16px 18px", fontFamily: "'Segoe Print', 'Bradley Hand', cursive", fontSize: 14 }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Stundenzettel</div>
        {SAMPLE.map((r) => (
          <div key={r.key} style={{ display: "grid", gridTemplateColumns: "80px 34px 1fr", padding: "6px 0", borderBottom: "1px solid #cfc8b4" }}>
            <span>{r.paperName}</span><span>{r.day}</span><span>{r.paper}</span>
          </div>
        ))}
      </div>

      {!rows ? (
        <button type="button" className="btn btn-primary" style={{ minHeight: 48, fontSize: 16 }} onClick={() => setRows(SAMPLE)}>
          Beispiel auslesen
        </button>
      ) : (
        <div className="card" style={{ padding: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 10 }}>
            Prüfen &amp; korrigieren{open ? ` · ${open} offen` : ""}
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {rows.map((r) => {
              const issue = rowIssue(r);
              const label = `${r.paperName} ${r.day}`;
              return (
                <div key={r.key} style={{ border: `1px solid ${issue ? "var(--red)" : "var(--border)"}`, borderRadius: 10, padding: 10 }}>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
                    Zettel: <strong style={{ color: "var(--text)" }}>{r.paperName}</strong> · {r.day}
                    {r.type === "urlaub" ? " · Urlaub" : ` · Pause ${r.pause} Min.`}
                    {issue && <span style={{ color: "var(--red)", fontWeight: 600 }}> · {issue}</span>}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 6 }}>
                    <select className="input" aria-label={`Mitarbeiter ${label}`} value={r.employee} style={{ minWidth: 0, gridColumn: "1 / -1" }}
                      onChange={(e) => update(r.key, { employee: e.target.value })}>
                      <option value="">— Mitarbeiter —</option>
                      {TEAM.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                    {r.type === "arbeiten" && (
                      <>
                        <input className="input" type="time" aria-label={`Beginn ${label}`} value={r.start} style={{ minWidth: 0 }}
                          onChange={(e) => update(r.key, { start: e.target.value })} />
                        <input className="input" type="time" aria-label={`Ende ${label}`} value={r.end} style={{ minWidth: 0 }}
                          onChange={(e) => update(r.key, { end: e.target.value })} />
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
            <button type="button" className="btn btn-primary" disabled={open > 0} onClick={() => setSaved(true)}>
              Bei allen speichern ({rows.length})
            </button>
            <button type="button" className="btn" onClick={() => { setRows(null); setSaved(false); }}>Von vorn</button>
          </div>
          {open > 0 && <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>Rot markierte Zeilen zuerst korrigieren.</p>}
        </div>
      )}

      {rows && saved && (
        <div className="card" style={{ padding: 16 }} role="status">
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 10 }}>Summen aus diesem Zettel</h2>
          {TEAM.map((n) => {
            const own = rows.filter((r) => r.employee === n);
            const days = own.filter((r) => r.type === "urlaub").length;
            return (
              <div key={n} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 14 }}>
                <span>{n}</span>
                <strong>{hm(own.reduce((s, r) => s + minutes(r), 0))} Std{days ? ` · ${days} Tag Urlaub` : ""}</strong>
              </div>
            );
          })}
          <p style={{ fontSize: 12, color: "var(--muted)", margin: "10px 0 14px", lineHeight: 1.6 }}>
            In der App schickst du daraus die Monatsübersicht ans Lohnbüro. Die Demo speichert nichts.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/register?as=company" className="btn btn-cta" style={{ display: "inline-block" }}>Betrieb kostenlos anlegen</Link>
            <button type="button" className="btn" onClick={() => downloadCsv(rows)}>Als CSV herunterladen</button>
          </div>
        </div>
      )}
    </div>
  );
}
