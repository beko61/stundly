"use client";

import { useState } from "react";
import type React from "react";
import { rapportzettelPdf, type RapportInput } from "@/lib/pdf/toolPdfs";
import { alsDezimal } from "@/lib/tools/arbeitszeit";
import { dayMinutes } from "@/lib/tools/ueberstunden";
import { Feld, Kleingedrucktes, NachDownload, formGrid, grosserButton, useJsPdf } from "./formParts";

const KOPF = { firma: "", nr: "", datum: "", kunde: "", ort: "", auftrag: "", arbeiten: "" };
const MA = { name: "", von: "", bis: "", pause: "" };
const MAT = { menge: "", text: "" };
const LEER: RapportInput = { ...KOPF, mitarbeiter: [], material: [] };

const ersetze = <T,>(liste: T[], i: number, teil: Partial<T>) => liste.map((x, j) => (j === i ? { ...x, ...teil } : x));

const stunden = (m: typeof MA) => {
  const min = dayMinutes(m.von, m.bis, Number(m.pause) || 0);
  return min > 0 ? alsDezimal(min) : "";
};

const fieldset: React.CSSProperties = { border: "none", padding: 0, margin: "0 0 16px", minWidth: 0 };
const legend: React.CSSProperties = { fontSize: 16, fontWeight: 600, marginBottom: 8 };
const mehr: React.CSSProperties = { fontSize: 14, padding: "8px 14px" };

export function RapportzettelForm() {
  const [k, setK] = useState(KOPF);
  const [ma, setMa] = useState([MA]);
  const [mat, setMat] = useState([MAT, MAT]);
  const { ready, error, done, run } = useJsPdf();

  const set = (key: keyof typeof KOPF) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setK((v) => ({ ...v, [key]: e.target.value }));

  return (
    <div className="card" style={{ padding: "clamp(14px, 3vw, 22px)" }}>
      <div style={formGrid(200)}>
        <Feld id="rz-firma" label="Deine Firma" value={k.firma} onChange={set("firma")} autoComplete="organization" />
        <Feld id="rz-kunde" label="Kunde" value={k.kunde} onChange={set("kunde")} autoComplete="off" />
        <Feld id="rz-ort" label="Baustelle / Adresse" value={k.ort} onChange={set("ort")} autoComplete="off" />
        <Feld id="rz-datum" label="Datum" type="date" value={k.datum} onChange={set("datum")} />
        <Feld id="rz-auftrag" label="Auftrag" value={k.auftrag} onChange={set("auftrag")} />
        <Feld id="rz-nr" label="Rapport-Nr. (optional)" value={k.nr} onChange={set("nr")} />
      </div>
      <div style={{ marginBottom: 16 }}>
        <label className="label" htmlFor="rz-arbeiten">Ausgeführte Arbeiten</label>
        <textarea id="rz-arbeiten" className="input" rows={3} maxLength={700} value={k.arbeiten} onChange={set("arbeiten")} style={{ resize: "vertical" }} />
      </div>

      <fieldset style={fieldset}>
        <legend style={legend}>Arbeitszeit</legend>
        {ma.map((m, i) => (
          <div key={i} style={{ borderTop: i ? "1px solid var(--border)" : undefined, paddingTop: i ? 12 : 0 }}>
            <div style={formGrid(240)}>
              <Feld id={`rz-ma-${i}`} label={`Mitarbeiter ${i + 1}`} value={m.name} onChange={(e) => setMa(ersetze(ma, i, { name: e.target.value }))} />
              <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
                <Feld id={`rz-von-${i}`} label="Beginn" type="time" value={m.von} onChange={(e) => setMa(ersetze(ma, i, { von: e.target.value }))} />
                <Feld id={`rz-bis-${i}`} label="Ende" type="time" value={m.bis} onChange={(e) => setMa(ersetze(ma, i, { bis: e.target.value }))} />
                <Feld id={`rz-pause-${i}`} label="Pause min" type="number" min={0} max={240} inputMode="numeric" value={m.pause} onChange={(e) => setMa(ersetze(ma, i, { pause: e.target.value }))} />
              </div>
            </div>
            {stunden(m) && <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 12 }}>{stunden(m)} Stunden</p>}
          </div>
        ))}
        {ma.length < 4 && <button type="button" className="btn" style={mehr} onClick={() => setMa([...ma, MA])}>Mitarbeiter hinzufügen</button>}
      </fieldset>

      <fieldset style={fieldset}>
        <legend style={legend}>Material</legend>
        {mat.map((m, i) => (
          <div key={i} style={{ display: "grid", gap: 8, gridTemplateColumns: "minmax(0, 90px) minmax(0, 1fr)", marginBottom: 8 }}>
            <input className="input" aria-label={`Menge ${i + 1}`} placeholder="Menge" value={m.menge} onChange={(e) => setMat(ersetze(mat, i, { menge: e.target.value }))} />
            <input className="input" aria-label={`Material ${i + 1}`} placeholder="Bezeichnung" value={m.text} onChange={(e) => setMat(ersetze(mat, i, { text: e.target.value }))} />
          </div>
        ))}
        {mat.length < 6 && <button type="button" className="btn" style={mehr} onClick={() => setMat([...mat, MAT])}>Material hinzufügen</button>}
      </fieldset>

      <div style={{ ...formGrid(200), marginBottom: 0 }}>
        <button type="button" className="btn btn-primary" disabled={!ready} style={grosserButton}
          onClick={() => run((Ctor) => rapportzettelPdf(Ctor, { ...k, mitarbeiter: ma.map((m) => ({ ...m, stunden: stunden(m) })), material: mat }).save("Rapportzettel.pdf"))}>
          Rapportzettel als PDF
        </button>
        <button type="button" className="btn" disabled={!ready} style={grosserButton}
          onClick={() => run((Ctor) => rapportzettelPdf(Ctor, { ...LEER, firma: k.firma }).save("Rapportzettel_leer.pdf"))}>
          Leerer Zettel zum Drucken
        </button>
      </div>
      <Kleingedrucktes error={error}>Kostenlos, ohne Anmeldung · A4 · Deine Eingaben bleiben auf deinem Gerät</Kleingedrucktes>
      {done && <NachDownload text="Die Stunden für den Lohn musst du daraus nicht abtippen: In Stundly trägt sie jeder am Handy ein." />}
    </div>
  );
}
