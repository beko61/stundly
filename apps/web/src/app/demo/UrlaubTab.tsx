"use client";

import Link from "next/link";
import { DEMO_MONTH, type DemoState, type DemoStats } from "./state";

interface Props {
  stats: DemoStats;
  state: DemoState;
}

/** "Februar 2027": Monat in `plus` Monaten nach dem Demo-Monat */
function monatSpaeter(plus: number): string {
  return new Date(DEMO_MONTH.year, DEMO_MONTH.month - 1 + plus, 1).toLocaleDateString("de-DE", { month: "long", year: "numeric" });
}

export function UrlaubTab({ stats, state }: Props) {
  const anspruch  = 30;
  const genommen  = stats.urlaubCnt;
  const uebrig    = Math.max(0, anspruch - genommen);

  // Genehmigt = die Urlaubstage aus dem Zeit-Tab (zählen in "Genommen"); dazu zwei spätere Beispiele,
  // die noch nicht genommen sind. Vorher feste Daten (03.06. genehmigt) → "Genommen 1" widersprach der Liste.
  const requests = [
    ...state.entries
      .filter((e) => e.day_type === "urlaub")
      .map((e) => e.date)
      .sort()
      .map((d) => ({ when: d.split("-").reverse().join("."), days: 1, status: "genehmigt", comment: "Urlaubstag" })),
    { when: monatSpaeter(2), days: 10, status: "beantragt", comment: "Familienbesuch" },
    { when: monatSpaeter(4), days: 5,  status: "geplant",   comment: "Brückentage" },
  ];

  const STATUS_COLOR: Record<string, string> = {
    genehmigt: "var(--green)", beantragt: "var(--yellow)", geplant: "var(--muted)",
  };
  const STATUS_LABEL: Record<string, string> = {
    genehmigt: "✓ Genehmigt", beantragt: "Wartet auf Freigabe", geplant: "Geplant",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Urlaub</h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>
          Antrag stellen, signieren, PDF herunterladen — alles im Browser.
        </p>
      </div>

      {/* Saldo — live from state */}
      <div style={{
        background: "var(--surface)", border: "1px solid var(--border)",
        borderRadius: 10, padding: 18,
        display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12,
      }}>
        <UrlaubStat label="Anspruch" value={String(anspruch)} sub="Tage / Jahr" />
        <UrlaubStat label="Genommen" value={String(genommen)} sub="Tage" color="var(--blue)" />
        <UrlaubStat label="Übrig"    value={String(uebrig)}   sub="Tage" color="var(--green)" />
      </div>

      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
          <span>Verbraucht</span>
          <span>{genommen} / {anspruch} Tage</span>
        </div>
        <div style={{ height: 10, background: "var(--surface2)", borderRadius: 6, overflow: "hidden" }}>
          <div style={{
            width: `${Math.min(100, (genommen / anspruch) * 100)}%`,
            height: "100%",
            background: "var(--accent)",
          }} />
        </div>
      </div>

      {/* Showcase anträge */}
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10, color: "var(--muted)" }}>
          Beispiel-Anträge
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {requests.map((r, i) => (
            <div key={`${r.when}-${i}`} className="day-entry" style={{ borderColor: STATUS_COLOR[r.status], padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>
                  {r.when}
                </span>
                <span style={{
                  fontSize: 12, color: STATUS_COLOR[r.status], fontWeight: 600,
                  padding: "3px 9px", borderRadius: 10,
                  background: `color-mix(in srgb, ${STATUS_COLOR[r.status]} 12%, transparent)`,
                  whiteSpace: "nowrap",
                }}>
                  {STATUS_LABEL[r.status]}
                </span>
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                {r.days} Tag{r.days > 1 ? "e" : ""} · {r.comment}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ fontSize: 12, color: "var(--muted)", textAlign: "center", marginTop: 8, padding: 12, background: "var(--surface)", borderRadius: 10, border: "1px dashed var(--border)" }}>
        In der echten App: digitale Unterschrift + PDF-Export ·
        Admin-Freigabe per Klick · automatisch in der Zeiterfassung.
        <br/>
        <Link href="/register" style={{ color: "var(--accent2)", fontWeight: 600 }}>
          Konto erstellen, um Anträge zu stellen →
        </Link>
      </div>
    </div>
  );
}

function UrlaubStat({ label, value, sub, color }: { label: string; value: string; sub: string; color?: string }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>{label}</div>
      <div style={{ fontFamily: "var(--font-sans), sans-serif", fontSize: 28, fontWeight: 600, color: color ?? "var(--text)", marginTop: 2 }}>{value}</div>
      <div style={{ fontSize: 12, color: "var(--muted)" }}>{sub}</div>
    </div>
  );
}
