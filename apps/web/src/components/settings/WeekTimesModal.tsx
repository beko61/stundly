"use client";

import { useState } from "react";
import { useModalA11y } from "@/hooks/useModalA11y";
import { validateWorkTimes } from "@/lib/validation/timeEntry";
import {
  defaultTimesFor, getDefaultForDow, WEEK_ORDER, withDays, type DayTimes, type StandardTimes,
} from "@/lib/utils/standardTimes";

interface Row { on: boolean; start: string; end: string; pause: string }

/** Standardzeiten: alle 7 Tage einzeln einstellen (Häkchen weg = frei). Speichert erst mit "Speichern". */
export function WeekTimesModal({ std, onSave, onClose }: {
  std: StandardTimes;
  onSave: (next: StandardTimes) => void;
  onClose: () => void;
}) {
  const ref = useModalA11y<HTMLDivElement>({ onClose });
  const [rows, setRows] = useState<Record<number, Row>>(() => Object.fromEntries(
    WEEK_ORDER.map(({ dow }) => {
      const v = defaultTimesFor(dow, std); // freier Tag: Vorschlag, sobald das Häkchen gesetzt wird
      return [dow, { on: !!getDefaultForDow(dow, std), start: v.start, end: v.end, pause: String(v.pause) }];
    }),
  ));
  const [error, setError] = useState<string | null>(null);
  const set = (dow: number, patch: Partial<Row>) => {
    setError(null);
    setRows((p) => ({ ...p, [dow]: { ...p[dow]!, ...patch } }));
  };

  function save() {
    const days: (DayTimes | null)[] = Array(7).fill(null);
    for (const { dow, label } of WEEK_ORDER) {
      const r = rows[dow]!;
      if (!r.on) continue;
      const pause = parseInt(r.pause, 10) || 0;
      const invalid = validateWorkTimes(r.start, r.end, pause);
      if (invalid) { setError(`${label}: ${invalid}`); return; }
      days[dow] = { start: r.start, end: r.end, pause };
    }
    if (!days.some(Boolean)) { setError("Bitte mindestens einen Arbeitstag auswählen."); return; }
    onSave(withDays(days));
  }

  const cell = { minWidth: 0, paddingInline: 6, textAlign: "center" } as const;

  return (
    <div className="modal-backdrop">
      <div ref={ref} className="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="week-times-title" style={{ maxWidth: 480 }}>
        <h2 id="week-times-title" style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>Zeiten pro Wochentag</h2>
        <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>Häkchen weg = freier Tag. Pause in Minuten.</p>

        <div style={{ display: "grid", gridTemplateColumns: "56px minmax(0,1fr) minmax(0,1fr) 56px", gap: 6, alignItems: "center" }}>
          <span />
          {["Beginn", "Ende", "Pause"].map((t) => (
            <span key={t} style={{ fontSize: 12, color: "var(--muted)", textAlign: "center" }}>{t}</span>
          ))}
          {WEEK_ORDER.map(({ dow, label }) => {
            const r = rows[dow]!;
            return (
              <div key={dow} style={{ display: "contents" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
                  <input type="checkbox" checked={r.on} onChange={(e) => set(dow, { on: e.target.checked })}
                    aria-label={`${label} arbeiten`} style={{ width: 18, height: 18, accentColor: "var(--accent)" }} />
                  {label}
                </label>
                {r.on ? (
                  <>
                    <input className="input" type="time" aria-label={`${label} Beginn`} value={r.start} style={cell}
                      onChange={(e) => set(dow, { start: e.target.value })} />
                    <input className="input" type="time" aria-label={`${label} Ende`} value={r.end} style={cell}
                      onChange={(e) => set(dow, { end: e.target.value })} />
                    <input className="input" type="number" inputMode="numeric" min={0} max={240} aria-label={`${label} Pause in Minuten`}
                      value={r.pause} style={cell} onChange={(e) => set(dow, { pause: e.target.value })} />
                  </>
                ) : (
                  <span style={{ gridColumn: "2 / -1", textAlign: "center", fontSize: 14, color: "var(--muted)" }}>frei</span>
                )}
              </div>
            );
          })}
        </div>

        {error && <p role="alert" style={{ marginTop: 12, fontSize: 14, color: "var(--red)" }}>{error}</p>}

        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button type="button" className="btn" onClick={onClose}
            style={{ flex: 1, background: "var(--surface)", border: "1px solid var(--border)" }}>Abbrechen</button>
          <button type="button" className="btn btn-primary" onClick={save} style={{ flex: 2 }}>Speichern</button>
        </div>
      </div>
    </div>
  );
}
