"use client";

import { useState } from "react";
import { VERTRAEGE, vertragLabel, type Vertrag } from "@/lib/kuendigung";

interface Ergebnis {
  name: string;
  email: string;
  vertrag: string;
  firma: string;
  art: string;
  grund: string;
  wunsch: string;
  eingang: string;
  vertragsende: string;
  hinweis: string;
  mailGesendet: boolean;
}

// Druck/PDF: nur der Beleg (globals.css bleibt unberührt)
const PRINT_CSS = `
@media print {
  .no-print { display: none !important; }
  body { background: #fff !important; }
  #kuendigung-beleg { border: none !important; box-shadow: none !important; color: #000 !important; }
  #kuendigung-beleg * { color: #000 !important; }
}`;

export function KuendigungForm() {
  const [art, setArt] = useState<"ordentlich" | "ausserordentlich">("ordentlich");
  const [grund, setGrund] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [vertrag, setVertrag] = useState<Vertrag | "">("");
  const [firma, setFirma] = useState("");
  const [zeitpunkt, setZeitpunkt] = useState<"frueh" | "datum">("frueh");
  const [datum, setDatum] = useState("");
  const [bestaetigungEmail, setBestaetigungEmail] = useState("");
  // Bestätigungsadresse folgt der Kontoadresse, bis sie selbst geändert wird
  const [bestaetigungEigen, setBestaetigungEigen] = useState(false);
  const [website, setWebsite] = useState(""); // Honeypot
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  async function absenden(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/kuendigung", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          art, grund, name, email, vertrag, firma,
          wirksamZum: zeitpunkt === "datum" ? datum : "",
          bestaetigungEmail, website,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.eingang) {
        setError(json?.error ?? "Die Kündigung konnte nicht gesendet werden. Bitte schreib an info@stundly.de.");
        return;
      }
      setErgebnis(json as Ergebnis);
      window.scrollTo({ top: 0 });
    } catch {
      setError("Keine Verbindung. Bitte versuch es noch einmal oder schreib an info@stundly.de.");
    } finally {
      setBusy(false);
    }
  }

  if (ergebnis) {
    const zeilen: [string, string][] = [
      ["Name", ergebnis.name],
      ["E-Mail des Stundly-Kontos", ergebnis.email],
      ["Vertrag", ergebnis.vertrag],
      ...(ergebnis.firma ? [["Firma", ergebnis.firma] as [string, string]] : []),
      ["Art der Kündigung", ergebnis.art],
      ...(ergebnis.grund ? [["Kündigungsgrund", ergebnis.grund] as [string, string]] : []),
      ["Gewünschter Zeitpunkt", ergebnis.wunsch],
      ["Eingang der Kündigung", ergebnis.eingang],
      ["Vertragsende", ergebnis.vertragsende],
    ];
    return (
      <>
        <style>{PRINT_CSS}</style>
        <div id="kuendigung-beleg" className="card" style={{ padding: "24px 22px" }} role="status">
          <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Deine Kündigung ist eingegangen</h2>
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6, marginBottom: 16 }}>
            Abgegeben am {ergebnis.eingang} bei Stundly (Yusuf Bektas, Tiergarten 122, 30559 Hannover, info@stundly.de).
          </p>
          <dl style={{ margin: 0, display: "grid", gap: 10 }}>
            {zeilen.map(([l, v]) => (
              <div key={l}>
                <dt style={{ fontSize: 12, color: "var(--muted)" }}>{l}</dt>
                <dd style={{ margin: 0, fontSize: 14, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{v}</dd>
              </div>
            ))}
          </dl>
          {ergebnis.hinweis && (
            <p style={{ fontSize: 13, lineHeight: 1.6, marginTop: 16 }}>{ergebnis.hinweis}</p>
          )}
          <p style={{ fontSize: 13, lineHeight: 1.6, marginTop: 12, color: "var(--muted)" }}>
            {ergebnis.mailGesendet
              ? "Die Bestätigung haben wir dir zusätzlich per E-Mail geschickt."
              : "Die Bestätigungs-E-Mail konnte gerade nicht verschickt werden. Deine Kündigung ist trotzdem eingegangen — bitte speichere diese Seite."}
          </p>
          <button
            type="button"
            className="btn btn-primary no-print"
            onClick={() => window.print()}
            style={{ width: "100%", padding: 12, marginTop: 16 }}
          >
            Als PDF speichern / Drucken
          </button>
        </div>
      </>
    );
  }

  return (
    <form onSubmit={absenden} className="card" style={{ padding: "24px 22px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend className="label">Art der Kündigung</legend>
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, marginTop: 6 }}>
            <input type="radio" name="art" value="ordentlich" checked={art === "ordentlich"} onChange={() => setArt("ordentlich")} />
            Ordentliche Kündigung
          </label>
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, marginTop: 6 }}>
            <input type="radio" name="art" value="ausserordentlich" checked={art === "ausserordentlich"} onChange={() => setArt("ausserordentlich")} />
            Außerordentliche Kündigung (aus wichtigem Grund)
          </label>
        </fieldset>

        {art === "ausserordentlich" && (
          <div>
            <label className="label" htmlFor="k-grund">Kündigungsgrund</label>
            <textarea
              id="k-grund" className="input" value={grund} onChange={(e) => setGrund(e.target.value)}
              required minLength={3} maxLength={2000} rows={4}
              style={{ fontFamily: "inherit", resize: "vertical" }}
            />
          </div>
        )}

        <div>
          <label className="label" htmlFor="k-name">Dein Name</label>
          <input id="k-name" className="input" type="text" value={name} onChange={(e) => setName(e.target.value)}
                 required minLength={2} maxLength={200} autoComplete="name" />
        </div>

        <div>
          <label className="label" htmlFor="k-email">E-Mail-Adresse deines Stundly-Kontos</label>
          <input id="k-email" className="input" type="email" value={email}
                 onChange={(e) => { setEmail(e.target.value); if (!bestaetigungEigen) setBestaetigungEmail(e.target.value); }}
                 required maxLength={254} autoComplete="email" />
        </div>

        <div>
          <label className="label" htmlFor="k-vertrag">Welchen Vertrag kündigst du?</label>
          <select id="k-vertrag" className="input" value={vertrag} onChange={(e) => setVertrag(e.target.value as Vertrag)} required>
            <option value="" disabled>Bitte wählen</option>
            {VERTRAEGE.map((v) => <option key={v} value={v}>{vertragLabel(v)}</option>)}
          </select>
        </div>

        {vertrag && vertrag !== "individual" && (
          <div>
            <label className="label" htmlFor="k-firma">Firmenname (optional)</label>
            <input id="k-firma" className="input" type="text" value={firma} onChange={(e) => setFirma(e.target.value)} maxLength={200} autoComplete="organization" />
          </div>
        )}

        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend className="label">Wann soll die Kündigung wirken?</legend>
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, marginTop: 6 }}>
            <input type="radio" name="zeitpunkt" checked={zeitpunkt === "frueh"} onChange={() => setZeitpunkt("frueh")} />
            Zum frühestmöglichen Zeitpunkt
          </label>
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, marginTop: 6 }}>
            <input type="radio" name="zeitpunkt" checked={zeitpunkt === "datum"} onChange={() => setZeitpunkt("datum")} />
            Zu einem bestimmten Datum
          </label>
          {zeitpunkt === "datum" && (
            <input aria-label="Datum, zu dem die Kündigung wirken soll" className="input" type="date" value={datum}
                   onChange={(e) => setDatum(e.target.value)} required style={{ marginTop: 8 }} />
          )}
        </fieldset>

        <div>
          <label className="label" htmlFor="k-bestaetigung">E-Mail-Adresse für die Kündigungsbestätigung</label>
          <input id="k-bestaetigung" className="input" type="email" value={bestaetigungEmail}
                 onChange={(e) => { setBestaetigungEmail(e.target.value); setBestaetigungEigen(true); }} required maxLength={254} autoComplete="email" />
        </div>

        <input
          type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1} autoComplete="off" aria-hidden="true"
          style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }}
        />

        {error && (
          <div role="alert" style={{
            padding: "10px 12px", borderRadius: 8, fontSize: 13,
            background: "color-mix(in srgb, var(--red) 12%, transparent)",
            border: "1px solid color-mix(in srgb, var(--red) 30%, transparent)", color: "var(--red)",
          }}>
            {error}
          </div>
        )}

        <button type="submit" className="btn btn-primary" disabled={busy} aria-busy={busy} style={{ width: "100%", padding: 14, fontSize: 16 }}>
          jetzt kündigen
        </button>
      </div>
    </form>
  );
}
