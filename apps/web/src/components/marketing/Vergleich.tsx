import { BETA_END_DATE_LABEL } from "@/lib/beta";
import { TRIAL_DAYS } from "@/lib/plan/entitlements";
import { PLAN_PRICES, euro } from "@/lib/pricing";
import { muted } from "./ToolPage";

export interface VergleichZeile { thema: string; stundly: string; andere: string }

/** Stundly-Seite der Vergleiche an einer Stelle; `andere` kommt nur von der Website des Anbieters. */
export const STUNDLY = {
  preis: `Bis ${BETA_END_DATE_LABEL} kostenlos. Danach ${euro(PLAN_PRICES.team.monthly)} im Monat für bis zu 10 Mitarbeiter, Endpreis.`,
  test: `Basic dauerhaft kostenlos, Plus ${TRIAL_DAYS} Tage gratis ohne Kreditkarte – endet automatisch`,
  apps: "Läuft im Browser und lässt sich auf dem Startbildschirm ablegen",
  offline: "Ja, Zeiten werden später übertragen",
  gps: "Nein, bewusst nicht",
  projekte: "Nein, keine Auswertung nach Projekt",
  urlaub: "Antrag, Genehmigung und Resturlaub",
  schicht: "Nein, nur ein Plan für Notdienst und Rufbereitschaft",
  notdienst: "Wochen reihum einteilen, Einsätze mit Zeiten, Fotos und Unterschrift, Pauschalen",
  foto: "Ja, Papierzettel fotografieren und als Tabelle prüfen",
  export: "CSV und PDF",
  server: "Frankfurt",
};

export function VergleichTabelle({ name, zeilen, quellen }: { name: string; zeilen: VergleichZeile[]; quellen: { href: string; label: string }[] }) {
  return (
    <>
      <div className="card" style={{ padding: "4px 18px" }}>
        {zeilen.map((z, i) => (
          <div key={z.thema} style={{ padding: "14px 0", borderTop: i ? "1px solid var(--border)" : undefined }}>
            <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{z.thema}</p>
            <dl style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 16, margin: 0 }}>
              {([["Stundly", z.stundly], [name, z.andere]] as const).map(([wer, text]) => (
                <div key={wer}>
                  <dt style={{ fontSize: 12, color: "var(--muted)" }}>{wer}</dt>
                  <dd style={{ margin: 0, fontSize: 14, lineHeight: 1.5, overflowWrap: "break-word", hyphens: "auto" }}>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p style={{ ...muted, fontSize: 12, marginTop: 12, overflowWrap: "anywhere" }}>
        Angaben zu {name} von der Website des Anbieters, gelesen am 12. Dezember 2026:{" "}
        {quellen.map((q, i) => (
          <span key={q.href}>{i > 0 && ", "}<a href={q.href} target="_blank" rel="nofollow noopener" style={{ color: "var(--accent2)" }}>{q.label}</a></span>
        ))}. „Nicht genannt“ heißt: Auf diesen Seiten steht dazu nichts. Preise und Funktionen können sich ändern.
      </p>
    </>
  );
}
