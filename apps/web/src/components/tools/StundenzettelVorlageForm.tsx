"use client";

import { calendarYears } from "@/lib/utils/years";
import { aktuellerMonat, type Monat } from "@/lib/utils/monat";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { jsPDF as JsPDF } from "jspdf";
import { BUNDESLAENDER } from "@/lib/utils/feiertage";
import { MONATE, buildStundenzettelJahr, buildStundenzettelVorlage, vorlageFileName } from "@/lib/pdf/stundenzettelVorlagePdf";

/**
 * Formular für /stundenzettel-vorlage. jsPDF wird beim Öffnen vorgeladen, damit der
 * Download synchron im Klick passiert (iOS Safari blockiert Downloads nach einem await).
 */
export function StundenzettelVorlageForm({ stand }: { stand: Monat }) {
  const [heute, setHeute] = useState(stand);
  const [month, setMonth] = useState(stand.month);
  const [year, setYear] = useState(stand.year);
  const [bundesland, setBundesland] = useState("");
  const [name, setName] = useState("");
  const [firma, setFirma] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const pdfCtor = useRef<typeof JsPDF | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => { const m = aktuellerMonat(); setHeute(m); setMonth(m.month); setYear(m.year); }, []);

  useEffect(() => {
    import("jspdf")
      .then((m) => { pdfCtor.current = m.jsPDF; setReady(true); })
      .catch(() => setError("PDF-Erstellung konnte nicht geladen werden — bitte Seite neu laden."));
  }, []);

  function download(ganzesJahr = false) {
    if (!pdfCtor.current) return;
    setError(null);
    try {
      const input = { year, month, name, firma, bundesland: bundesland || null };
      if (ganzesJahr) buildStundenzettelJahr(pdfCtor.current, input).save(`Stundenzettel_${year}.pdf`);
      else buildStundenzettelVorlage(pdfCtor.current, input).save(vorlageFileName(input));
      setDone(true);
    } catch {
      setError("PDF konnte nicht erstellt werden — bitte erneut versuchen.");
    }
  }

  const years = calendarYears(heute.year - 1);
  const overviewYears = [heute.year, heute.year + 1];

  function pick(y: number, m: number) {
    setYear(y);
    setMonth(m);
    setDone(false);
    formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }

  return (
    <>
    <div ref={formRef} className="card" style={{ padding: "clamp(14px, 3vw, 22px)", scrollMarginTop: 80 }}>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", marginBottom: 12 }}>
        <div>
          <label className="label" htmlFor="sz-monat">Monat</label>
          <select id="sz-monat" className="input" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONATE.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="sz-jahr">Jahr</label>
          <select id="sz-jahr" className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <label className="label" htmlFor="sz-land">Feiertage (Bundesland)</label>
          <select id="sz-land" className="input" value={bundesland} onChange={(e) => setBundesland(e.target.value)}>
            <option value="">keine eintragen</option>
            {Object.entries(BUNDESLAENDER).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", marginBottom: 16 }}>
        <div>
          <label className="label" htmlFor="sz-name">Name (optional)</label>
          <input id="sz-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="leer = zum Ausfüllen" autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="sz-firma">Firma (optional)</label>
          <input id="sz-firma" className="input" value={firma} onChange={(e) => setFirma(e.target.value)} placeholder="leer = zum Ausfüllen" autoComplete="organization" />
        </div>
      </div>

      <button type="button" className="btn btn-primary" onClick={() => download()} disabled={!ready} style={{ width: "100%", padding: 14, fontSize: 16 }}>
        {ready ? `Stundenzettel ${MONATE[month - 1]} ${year} herunterladen` : "Wird vorbereitet…"}
      </button>
      <button type="button" className="btn" onClick={() => download(true)} disabled={!ready} style={{ width: "100%", padding: 12, fontSize: 14, marginTop: 8, justifyContent: "center" }}>
        Alle 12 Monate {year} in einer PDF
      </button>
      <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 8, textAlign: "center" }}>
        Kostenlos, ohne Anmeldung · A4 zum Ausdrucken · Deine Eingaben bleiben auf deinem Gerät
      </p>
      {error && <p role="alert" style={{ color: "var(--red)", fontSize: 14, marginTop: 8 }}>{error}</p>}

      {done && (
        <div role="status" style={{ marginTop: 14, padding: "14px 16px", borderRadius: 10, background: "var(--surface2)", display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          <span style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.5, flex: "1 1 240px" }}>
            ✓ Heruntergeladen. Keine Lust auf Zettel und Nachrechnen? Mit <strong style={{ color: "var(--text)" }}>Stundly</strong> trägst
            du deine Zeiten am Handy ein — Stunden, Überstunden und das PDF entstehen automatisch.
          </span>
          <Link href="/register" className="btn btn-primary" style={{ textDecoration: "none" }}>Kostenlos testen →</Link>
        </div>
      )}
    </div>

    {overviewYears.map((y) => (
      <div key={y} style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 6 }}>Stundenzettel {y} – alle Monate als PDF</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 12 }}>
          Monat antippen, Bundesland wählen, herunterladen — mit den Feiertagen {y}.
        </p>
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))" }}>
          {MONATE.map((m, i) => {
            const active = year === y && month === i + 1;
            return (
              <button
                key={m}
                type="button"
                className="btn"
                aria-pressed={active}
                onClick={() => pick(y, i + 1)}
                style={{
                  justifyContent: "center", fontSize: 14, padding: "10px 8px",
                  background: active ? "color-mix(in srgb, var(--accent2) 14%, var(--surface))" : "var(--surface)",
                  border: `1px solid ${active ? "var(--accent2)" : "var(--border)"}`,
                  color: "var(--text)",
                }}
              >
                {m} {y}
              </button>
            );
          })}
        </div>
      </div>
    ))}
    </>
  );
}
