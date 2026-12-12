"use client";

import { useEffect, useRef, useState } from "react";
import type React from "react";
import Link from "next/link";
import type { jsPDF as JsPDF } from "jspdf";
import { BUNDESLAENDER } from "@/lib/utils/feiertage";

/**
 * jsPDF beim Öffnen vorladen, damit der Download synchron im Klick passiert
 * (iOS Safari blockiert Downloads nach einem await).
 */
export function useJsPdf() {
  const ctor = useRef<typeof JsPDF | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    import("jspdf")
      .then((m) => { ctor.current = m.jsPDF; setReady(true); })
      .catch(() => setError("PDF-Erstellung konnte nicht geladen werden. Bitte lade die Seite neu."));
  }, []);

  /** Datei erstellen und Erfolg oder Fehler anzeigen */
  function run(create: (Ctor: typeof JsPDF) => void) {
    if (!ctor.current) return;
    setError(null);
    try {
      create(ctor.current);
      setDone(true);
    } catch {
      setError("Die Datei konnte nicht erstellt werden. Bitte versuche es noch einmal.");
    }
  }
  return { ready, error, done, run };
}

export const formGrid = (min: number): React.CSSProperties => ({
  display: "grid", gap: 12, gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))`, marginBottom: 12,
});

export const grosserButton: React.CSSProperties = { padding: 14, fontSize: 16, justifyContent: "center" };

export function Feld({ id, label, ...input }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div style={{ minWidth: 0 }}>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} className="input" {...input} />
    </div>
  );
}

export function BundeslandFeld({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ minWidth: 0 }}>
      <label className="label" htmlFor={id}>Feiertage (Bundesland)</label>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">keine eintragen</option>
        {Object.entries(BUNDESLAENDER).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </div>
  );
}

export function Kleingedrucktes({ children, error }: { children: React.ReactNode; error: string | null }) {
  return (
    <>
      <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 8, textAlign: "center" }}>{children}</p>
      {error && <p role="alert" style={{ color: "var(--red)", fontSize: 14, marginTop: 8 }}>{error}</p>}
    </>
  );
}

/** Nach dem Download: ein Hinweis auf Stundly */
export function NachDownload({ text, href = "/register?as=company" }: { text: string; href?: string }) {
  return (
    <div role="status" style={{ marginTop: 14, padding: "14px 16px", borderRadius: 10, background: "var(--surface2)", display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
      <span style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.5, flex: "1 1 240px" }}>Heruntergeladen. {text}</span>
      <Link href={href} className="btn btn-primary" style={{ textDecoration: "none" }}>Kostenlos starten</Link>
    </div>
  );
}
