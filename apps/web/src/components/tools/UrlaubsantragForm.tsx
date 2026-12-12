"use client";

import { useState } from "react";
import type React from "react";
import { URLAUBSARTEN, deDatum, urlaubsantragPdf } from "@/lib/pdf/toolPdfs";
import { feiertageZwischen } from "@/lib/tools/notdienstplan";
import { urlaubstage } from "@/lib/tools/urlaubstage";
import { BundeslandFeld, Feld, Kleingedrucktes, NachDownload, formGrid, grosserButton, useJsPdf } from "./formParts";

const LEER = { name: "", personalNr: "", firma: "", von: "", bis: "", vertretung: "", bemerkung: "" };

export function UrlaubsantragForm() {
  const [f, setF] = useState(LEER);
  const [art, setArt] = useState(URLAUBSARTEN[0]!);
  const [woche, setWoche] = useState<5 | 6>(5);
  const [bundesland, setBundesland] = useState("");
  const { ready, error, done, run } = useJsPdf();

  const set = (k: keyof typeof LEER) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));
  const tage = urlaubstage(f.von, f.bis, bundesland || null, woche);
  const falsch = !!f.von && !!f.bis && tage === null;
  const feiertage = tage === null ? [] : feiertageZwischen(f.von, f.bis, bundesland || null);

  return (
    <div className="card" style={{ padding: "clamp(14px, 3vw, 22px)" }}>
      <div style={formGrid(200)}>
        <Feld id="ua-name" label="Name" value={f.name} onChange={set("name")} autoComplete="name" />
        <Feld id="ua-firma" label="Firma" value={f.firma} onChange={set("firma")} autoComplete="organization" />
        <Feld id="ua-von" label="Erster Urlaubstag" type="date" value={f.von} onChange={set("von")} />
        <Feld id="ua-bis" label="Letzter Urlaubstag" type="date" value={f.bis} min={f.von || undefined} onChange={set("bis")} />
        <BundeslandFeld id="ua-land" value={bundesland} onChange={setBundesland} />
        <div style={{ minWidth: 0 }}>
          <label className="label" htmlFor="ua-woche">Arbeitswoche</label>
          <select id="ua-woche" className="input" value={woche} onChange={(e) => setWoche(Number(e.target.value) as 5 | 6)}>
            <option value={5}>Montag bis Freitag</option>
            <option value={6}>Montag bis Samstag</option>
          </select>
        </div>
        <div style={{ minWidth: 0 }}>
          <label className="label" htmlFor="ua-art">Art</label>
          <select id="ua-art" className="input" value={art} onChange={(e) => setArt(e.target.value)}>
            {URLAUBSARTEN.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        <Feld id="ua-vertretung" label="Vertretung (optional)" value={f.vertretung} onChange={set("vertretung")} />
        <Feld id="ua-nr" label="Personal-Nr. (optional)" value={f.personalNr} onChange={set("personalNr")} />
        <Feld id="ua-bem" label="Bemerkung (optional)" value={f.bemerkung} onChange={set("bemerkung")} />
      </div>

      <div aria-live="polite" style={{ padding: "12px 16px", borderRadius: 10, background: "var(--surface2)", marginBottom: 14, fontSize: 14, lineHeight: 1.6 }}>
        {falsch ? (
          <span style={{ color: "var(--red)" }}>Bitte prüfe die Daten: Der letzte Tag darf nicht vor dem ersten liegen und höchstens ein Jahr später sein.</span>
        ) : tage === null ? (
          <span style={{ color: "var(--muted)" }}>Trage den Zeitraum ein, dann zählen wir deine Urlaubstage. Leere Felder bleiben zum Ausfüllen frei.</span>
        ) : (
          <>
            <strong style={{ fontSize: 20 }}>{tage} {tage === 1 ? "Urlaubstag" : "Urlaubstage"}</strong>
            {feiertage.length > 0 && <span style={{ display: "block", color: "var(--muted)" }}>Feiertage im Zeitraum: {feiertage.map((x) => `${deDatum(x.date)} ${x.name}`).join(", ")}</span>}
          </>
        )}
      </div>

      <div style={{ ...formGrid(200), marginBottom: 0 }}>
        <button type="button" className="btn btn-primary" disabled={!ready || falsch} style={grosserButton}
          onClick={() => run((Ctor) => urlaubsantragPdf(Ctor, { ...f, art, tage: tage === null ? "" : String(tage) }).save("Urlaubsantrag.pdf"))}>
          Urlaubsantrag als PDF
        </button>
        <button type="button" className="btn" disabled={!ready} style={grosserButton}
          onClick={() => run((Ctor) => urlaubsantragPdf(Ctor, { ...LEER, art: "", tage: "" }).save("Urlaubsantrag_leer.pdf"))}>
          Leeres Formular
        </button>
      </div>
      <Kleingedrucktes error={error}>Kostenlos, ohne Anmeldung · A4 · Deine Eingaben bleiben auf deinem Gerät</Kleingedrucktes>
      {done && <NachDownload text="In Stundly beantragst du Urlaub am Handy, dein Resturlaub rechnet sich selbst." href="/register" />}
    </div>
  );
}
