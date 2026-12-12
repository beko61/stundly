"use client";

import { useState } from "react";

const PUNKTE: { frage: string; tun: string }[] = [
  { frage: "Beginn, Ende und Dauer werden für jeden Mitarbeiter und jeden Tag notiert", tun: "Führe für alle eine Aufzeichnung mit Beginn, Ende und Dauer ein. Nur die Überstunden zu notieren reicht laut Bundesarbeitsministerium nicht." },
  { frage: "Die Zeiten stehen spätestens nach sieben Tagen fest", tun: "Setz eine feste Abgabe, zum Beispiel jeden Freitag. Für Minijobber und das Baugewerbe ist die Sieben-Tage-Frist Pflicht (§ 17 Abs. 1 MiLoG)." },
  { frage: "Die Aufzeichnungen werden mindestens zwei Jahre aufbewahrt", tun: "Leg eine Ablage je Jahr an und wirf vor Ablauf von zwei Jahren nichts weg (§ 16 Abs. 2 ArbZG, § 17 Abs. 1 MiLoG)." },
  { frage: "Pausen werden eingehalten: 30 Minuten bei mehr als 6 Stunden, 45 Minuten bei mehr als 9 Stunden", tun: "Lass die Pausen mit aufschreiben, dann siehst du, wo sie fehlen (§ 4 ArbZG)." },
  { frage: "Niemand arbeitet mehr als 10 Stunden am Tag, und dazwischen liegen 11 Stunden Ruhe", tun: "Prüfe lange Tage und Notdienst-Nächte und plane den nächsten Arbeitsbeginn später (§§ 3, 5 ArbZG)." },
  { frage: "Jemand im Betrieb schaut die Zeiten regelmäßig durch", tun: "Bestimme eine Person. Das Aufschreiben darfst du abgeben, verantwortlich bleibst du." },
];

export function PflichtCheck() {
  const [ja, setJa] = useState<boolean[]>(PUNKTE.map(() => false));
  const offen = PUNKTE.filter((_, i) => !ja[i]);

  return (
    <div className="card" style={{ padding: "clamp(14px, 3vw, 22px)" }}>
      <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>Schnell-Check für deinen Betrieb</h2>
      <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 12 }}>Hake ab, was bei euch schon läuft.</p>
      {PUNKTE.map((p, i) => (
        <label key={p.frage} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "12px 0", fontSize: 14, lineHeight: 1.5, cursor: "pointer", borderTop: i ? "1px solid var(--border)" : undefined }}>
          <input type="checkbox" checked={ja[i]} onChange={(e) => setJa((v) => v.map((x, j) => (j === i ? e.target.checked : x)))} style={{ width: 20, height: 20, flexShrink: 0, accentColor: "var(--accent)" }} />
          {p.frage}
        </label>
      ))}
      <div aria-live="polite" style={{ marginTop: 12, padding: "14px 16px", borderRadius: 10, background: "var(--surface2)", fontSize: 14, lineHeight: 1.6 }}>
        {offen.length === 0 ? (
          <strong>Alle sechs Punkte sind abgehakt.</strong>
        ) : (
          <>
            <strong>{offen.length} {offen.length === 1 ? "Punkt ist" : "Punkte sind"} noch offen. Das hilft:</strong>
            <ul style={{ margin: "8px 0 0", paddingLeft: 20, listStyle: "disc", color: "var(--muted)", display: "grid", gap: 6 }}>
              {offen.map((p) => <li key={p.frage}>{p.tun}</li>)}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
