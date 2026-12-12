"use client";

import { useState } from "react";
import { alsDezimal, alsStunden, auswertung, pauseFuerAnwesenheit, type Tag } from "@/lib/tools/arbeitszeit";
import { dayMinutes } from "@/lib/tools/ueberstunden";

const TAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const LEER: Tag = { start: "", end: "", pause: "" };
const BEISPIEL: Tag[] = TAGE.map((_, i) => (i === 0 ? { start: "07:00", end: "16:00", pause: "30" } : LEER));

export function ArbeitszeitRechner() {
  const [woche, setWoche] = useState(BEISPIEL);
  const r = auswertung(woche);
  const summe = r.reduce((s, t) => s + t.arbeit, 0);

  const setTag = (i: number, teil: Partial<Tag>) => setWoche((w) => w.map((t, j) => (j === i ? { ...t, ...teil } : t)));
  const pausenEintragen = () => setWoche((w) => w.map((t) => {
    const anwesend = dayMinutes(t.start, t.end, 0);
    return anwesend ? { ...t, pause: String(pauseFuerAnwesenheit(anwesend)) } : t;
  }));

  const hinweise = r.flatMap((t, i) => [
    ...(t.pauseFehlt ? [`${TAGE[i]}: ${t.pauseFehlt} Minuten Pause fehlen (§ 4 ArbZG).`] : []),
    ...(t.zuLang ? [`${TAGE[i]}: mehr als 10 Stunden Arbeit (§ 3 ArbZG).`] : []),
    ...(t.ruheZuKurz ? [`${TAGE[i]} auf ${TAGE[i + 1]}: weniger als 11 Stunden Ruhezeit (§ 5 ArbZG).`] : []),
  ]);

  return (
    <div className="card" style={{ padding: "clamp(12px, 3vw, 20px)" }}>
      <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
        <p className="uer-mobile-hint" aria-hidden="true">Je Tag: Beginn · Ende · Pause in Minuten</p>
        <div className="uer-row uer-head" aria-hidden="true">
          <span>Tag</span><span>Beginn</span><span>Ende</span><span>Pause (min)</span><span style={{ textAlign: "right" }}>Stunden</span>
        </div>
        {woche.map((t, i) => (
          <div key={TAGE[i]} className="uer-row">
            <span style={{ fontWeight: 600, fontSize: 14 }}>{TAGE[i]}</span>
            <input className="input" type="time" aria-label={`${TAGE[i]} Beginn`} value={t.start} onChange={(e) => setTag(i, { start: e.target.value })} />
            <input className="input" type="time" aria-label={`${TAGE[i]} Ende`} value={t.end} onChange={(e) => setTag(i, { end: e.target.value })} />
            <input className="input" type="number" min={0} max={240} inputMode="numeric" aria-label={`${TAGE[i]} Pause in Minuten`} value={t.pause} onChange={(e) => setTag(i, { pause: e.target.value })} />
            <span style={{ textAlign: "right", fontSize: 14 }}>{r[i]!.arbeit ? alsStunden(r[i]!.arbeit) : "–"}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        <button type="button" className="btn" style={{ fontSize: 14 }} onClick={() => setWoche((w) => w.map((t, i) => (i > 0 && i < 5 ? { ...w[0]! } : t)))}>
          Montag auf Di bis Fr übernehmen
        </button>
        <button type="button" className="btn" style={{ fontSize: 14 }} onClick={pausenEintragen}>Mindestpausen eintragen</button>
        <button type="button" className="btn" style={{ fontSize: 14 }} onClick={() => setWoche(TAGE.map(() => LEER))}>Alles leeren</button>
      </div>

      <div aria-live="polite" style={{ padding: 18, borderRadius: 10, background: "var(--surface2)" }}>
        <div className="label" style={{ marginBottom: 4 }}>Arbeitszeit zusammen, ohne Pausen</div>
        <div style={{ fontSize: "clamp(28px, 8vw, 40px)", fontWeight: 500 }}>{alsStunden(summe)} Std.</div>
        <div style={{ fontSize: 14, color: "var(--muted)", marginTop: 4 }}>als Dezimalzahl: {alsDezimal(summe)} Stunden</div>
      </div>
      {hinweise.length > 0 && (
        <ul role="alert" style={{
          margin: "12px 0 0", padding: "10px 12px 10px 28px", borderRadius: 10, fontSize: 14, lineHeight: 1.6,
          background: "color-mix(in srgb, var(--orange) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--orange) 35%, transparent)",
        }}>
          {hinweise.map((h) => <li key={h}>{h}</li>)}
        </ul>
      )}
    </div>
  );
}
