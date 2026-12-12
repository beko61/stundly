"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, mondayOf } from "@/lib/company/notdienstZentrale";
import { feiertagText, notdienstplanXlsxFiles } from "@/lib/excel/notdienstplanXlsx";
import { downloadXlsx } from "@/lib/excel/xlsx";
import { deDatum, notdienstplanPdf } from "@/lib/pdf/toolPdfs";
import { buildPlan, parseNamen, verteilung } from "@/lib/tools/notdienstplan";
import { formatDayMonth } from "@/lib/utils/formatDur";
import { BundeslandFeld, Feld, Kleingedrucktes, NachDownload, formGrid, grosserButton, useJsPdf } from "./formParts";

const WOCHEN = [4, 8, 12, 26, 52];

export function NotdienstplanForm() {
  const [text, setText] = useState("Person 1\nPerson 2\nPerson 3");
  const [start, setStart] = useState("");
  const [wochen, setWochen] = useState(12);
  const [bundesland, setBundesland] = useState("");
  const [firma, setFirma] = useState("");
  const [tausch, setTausch] = useState<Record<number, string>>({});
  const { ready, error, done, run } = useJsPdf();

  // Nächster Montag — erst im Browser, die Seite selbst ist statisch
  useEffect(() => {
    const d = new Date();
    setStart(addDays(mondayOf(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`), 7));
  }, []);

  const namen = useMemo(() => parseNamen(text), [text]);
  const plan = useMemo(
    () => buildPlan({ namen, start, wochen, bundesland: bundesland || null, tausch }),
    [namen, start, wochen, bundesland, tausch],
  );
  const datei = `Notdienstplan_${start}`;

  return (
    <div className="card" style={{ padding: "clamp(14px, 3vw, 22px)" }}>
      <div style={{ marginBottom: 12 }}>
        <label className="label" htmlFor="np-namen">Wer macht Notdienst? Ein Name pro Zeile, in der gewünschten Reihenfolge</label>
        <textarea id="np-namen" className="input" rows={4} value={text} onChange={(e) => { setText(e.target.value); setTausch({}); }} style={{ resize: "vertical" }} />
      </div>
      <div style={formGrid(150)}>
        <Feld id="np-start" label="Erster Tag" type="date" value={start} onChange={(e) => { setStart(e.target.value); setTausch({}); }} />
        <div style={{ minWidth: 0 }}>
          <label className="label" htmlFor="np-wochen">Wie viele Wochen</label>
          <select id="np-wochen" className="input" value={wochen} onChange={(e) => setWochen(Number(e.target.value))}>
            {WOCHEN.map((w) => <option key={w} value={w}>{w === 52 ? "52 (ein Jahr)" : w}</option>)}
          </select>
        </div>
        <BundeslandFeld id="np-land" value={bundesland} onChange={setBundesland} />
        <Feld id="np-firma" label="Firma (optional)" value={firma} onChange={(e) => setFirma(e.target.value)} autoComplete="organization" />
      </div>

      {plan.length === 0 ? (
        <p role="status" style={{ fontSize: 14, color: "var(--muted)", margin: "8px 0 16px" }}>Trage mindestens einen Namen und den ersten Tag ein.</p>
      ) : (
        <>
          <div style={{ border: "1px solid var(--border)", borderRadius: 10, maxHeight: 380, overflowY: "auto", margin: "6px 0 12px" }}>
            {plan.map((w, k) => (
              <div key={w.von} style={{
                display: "flex", flexWrap: "wrap", gap: "6px 12px", alignItems: "center", padding: "8px 12px",
                borderTop: k ? "1px solid var(--border)" : undefined,
                background: w.feiertage.length ? "color-mix(in srgb, var(--orange) 9%, transparent)" : undefined,
              }}>
                <span style={{ fontSize: 14, flex: "1 1 150px", minWidth: 0 }}>
                  <strong>KW {w.kw}</strong>{" "}
                  <span style={{ color: "var(--muted)" }}>{formatDayMonth(w.von)} bis {formatDayMonth(w.bis)}</span>
                  {w.feiertage.length > 0 && <span style={{ display: "block", fontSize: 12, color: "var(--muted)" }}>{feiertagText(w)}</span>}
                </span>
                <select className="input" aria-label={`Notdienst KW ${w.kw}, ab ${deDatum(w.von)}`} value={w.name} onChange={(e) => setTausch((t) => ({ ...t, [k]: e.target.value }))} style={{ flex: "0 1 170px", width: "auto", minWidth: 120 }}>
                  {namen.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            ))}
          </div>
          <p aria-live="polite" style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.7, marginBottom: 14 }}>
            <strong style={{ color: "var(--text)" }}>Verteilung:</strong>{" "}
            {verteilung(plan, namen).map((v) => `${v.name}: ${v.wochen} ${v.wochen === 1 ? "Woche" : "Wochen"}${bundesland ? `, ${v.feiertage} ${v.feiertage === 1 ? "Feiertag" : "Feiertage"}` : ""}`).join(" · ")}
          </p>
        </>
      )}

      <div style={{ ...formGrid(200), marginBottom: 0 }}>
        <button type="button" className="btn btn-primary" disabled={!ready || !plan.length} style={grosserButton}
          onClick={() => run(() => downloadXlsx(notdienstplanXlsxFiles(plan, namen, firma), `${datei}.xlsx`))}>
          Als Excel herunterladen
        </button>
        <button type="button" className="btn" disabled={!ready || !plan.length} style={grosserButton}
          onClick={() => run((Ctor) => notdienstplanPdf(Ctor, plan, firma).save(`${datei}.pdf`))}>
          Als PDF herunterladen
        </button>
      </div>
      <Kleingedrucktes error={error}>Kostenlos, ohne Anmeldung · Deine Eingaben bleiben auf deinem Gerät</Kleingedrucktes>
      {done && <NachDownload text="In Stundly sieht jeder seine Wochen am Handy und trägt die Einsätze gleich dort ein." />}
    </div>
  );
}
