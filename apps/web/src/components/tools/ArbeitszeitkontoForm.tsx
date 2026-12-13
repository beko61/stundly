"use client";

import { useEffect, useState } from "react";
import { arbeitszeitkontoXlsxFiles } from "@/lib/excel/arbeitszeitkontoXlsx";
import { downloadXlsx } from "@/lib/excel/xlsx";
import { calendarYears } from "@/lib/utils/years";
import { aktuellerMonat, type Monat } from "@/lib/utils/monat";
import { BundeslandFeld, Feld, Kleingedrucktes, NachDownload, formGrid, grosserButton } from "./formParts";

/** "38,5" / "-12" → Zahl; alles andere → null */
const zahl = (v: string) => (/^[+-]?\d{1,4}([.,]\d{1,2})?$/.test(v.trim()) ? Number(v.trim().replace(",", ".")) : null);

/** ab November fürs nächste Jahr */
const startJahr = (m: Monat) => (m.month >= 11 ? m.year + 1 : m.year);

export function ArbeitszeitkontoForm({ stand }: { stand: Monat }) {
  const [heute, setHeute] = useState(stand);
  const [year, setYear] = useState(startJahr(stand));
  const [wochenStunden, setWochenStunden] = useState("40");
  const [uebertrag, setUebertrag] = useState("0");
  const [bundesland, setBundesland] = useState("");
  const [name, setName] = useState("");
  const [firma, setFirma] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => { const m = aktuellerMonat(); setHeute(m); setYear(startJahr(m)); }, []);

  function download() {
    const w = zahl(wochenStunden), u = zahl(uebertrag);
    if (w === null || w <= 0 || w > 60 || u === null) {
      setError("Bitte Wochenstunden (bis 60) und Übertrag als Zahl eintragen, z. B. 38,5.");
      return;
    }
    setError(null);
    try {
      downloadXlsx(
        arbeitszeitkontoXlsxFiles({ year, name, firma, wochenStunden: w, uebertrag: u, bundesland: bundesland || null }),
        `Arbeitszeitkonto_${year}.xlsx`,
      );
      setDone(true);
    } catch {
      setError("Die Excel-Datei konnte nicht erstellt werden. Bitte versuche es noch einmal.");
    }
  }

  return (
    <div className="card" style={{ padding: "clamp(14px, 3vw, 22px)" }}>
      <div style={formGrid(200)}>
        <div style={{ minWidth: 0 }}>
          <label className="label" htmlFor="ak-jahr">Jahr</label>
          <select id="ak-jahr" className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {calendarYears(heute.year).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <Feld id="ak-woche" label="Vertrag: Stunden / Woche" inputMode="decimal" value={wochenStunden} onChange={(e) => setWochenStunden(e.target.value)} />
        <Feld id="ak-uebertrag" label="Übertrag Vorjahr (Std., auch minus)" value={uebertrag} onChange={(e) => setUebertrag(e.target.value)} />
        <BundeslandFeld id="ak-land" value={bundesland} onChange={setBundesland} />
        <Feld id="ak-name" label="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        <Feld id="ak-firma" label="Firma (optional)" value={firma} onChange={(e) => setFirma(e.target.value)} autoComplete="organization" />
      </div>
      <button type="button" className="btn btn-primary" onClick={download} style={{ ...grosserButton, width: "100%" }}>
        Arbeitszeitkonto {year} herunterladen
      </button>
      <Kleingedrucktes error={error}>Kostenlos, ohne Anmeldung · .xlsx mit Formeln · Deine Eingaben bleiben auf deinem Gerät</Kleingedrucktes>
      {done && <NachDownload text="Stundly rechnet Soll, Ist und Überstunden aus den eingetragenen Zeiten, ohne Tabelle." />}
    </div>
  );
}
