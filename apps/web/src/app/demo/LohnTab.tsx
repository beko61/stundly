"use client";

import Link from "next/link";
import type { DemoStats, DemoState } from "./state";
import { fmtEUR, DEMO_MONTH } from "./state";

interface Props {
  stats: DemoStats;
  state: DemoState;
}

export function LohnTab({ stats, state }: Props) {
  const rv = stats.brutto * 0.093;
  const av = stats.brutto * 0.013;
  // Arbeitnehmeranteile 2026: KV 14,6 % + Ø-Zusatzbeitrag 2,9 % (BMG) → 8,75 %; PV 3,6 % + 0,6 % Kinderlos (BMG) → 2,4 %;
  // RV 18,6 % → 9,3 %, AV 2,6 % → 1,3 % (DRV). Lohnsteuer = Rest bis zur pauschalen Demo-Schätzung (state.ts NETTO_FACTOR).
  const kv = stats.brutto * 0.0875;
  const pv = stats.brutto * 0.024;
  const totalAbzug = stats.brutto - stats.netto;
  const lohnsteuer = totalAbzug - rv - av - kv - pv; // Rest, damit die Zeilen genau „Gesamt“ ergeben

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>{DEMO_MONTH.label} — Live</h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>
          Brutto → Netto auf Basis deiner Zeit-Einträge. Stundenlohn:
          <strong style={{ color: "var(--text)" }}> {state.settings.hourly_rate} €/h</strong>
          {" · "}Steuerklasse I, keine Kirche, ohne Kinder.
        </p>
      </div>

      {/* HERO: Brutto → Netto (live) */}
      <div style={{
        display: "grid", gridTemplateColumns: "1fr auto 1fr",
        gap: 12, alignItems: "center",
        padding: 18, background: "var(--surface)",
        border: "1px solid var(--border)", borderRadius: 10,
      }}>
        <div style={{
          textAlign: "center",
          background: "color-mix(in srgb, var(--green) 14%, transparent)",
          borderRadius: 10, padding: "16px 8px",
        }}>
          <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 4 }}>Brutto</div>
          <div style={{ fontFamily: "var(--font-sans), sans-serif", fontSize: 22, fontWeight: 600, color: "var(--green)" }}>
            {fmtEUR(stats.brutto)} €
          </div>
        </div>
        <div style={{ fontSize: 22, color: "var(--muted)" }}>→</div>
        <div style={{
          textAlign: "center",
          background: "color-mix(in srgb, var(--accent2) 14%, transparent)",
          borderRadius: 10, padding: "16px 8px",
        }}>
          <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 4 }}>Netto</div>
          <div style={{ fontFamily: "var(--font-sans), sans-serif", fontSize: 22, fontWeight: 600, color: "var(--accent2)" }}>
            {fmtEUR(stats.netto)} €
          </div>
        </div>
      </div>

      {/* Abzüge (live) */}
      <div style={{
        background: "color-mix(in srgb, var(--red) 6%, var(--surface))",
        border: "1px solid color-mix(in srgb, var(--red) 25%, transparent)",
        borderRadius: 10, padding: 16,
      }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--red)", marginBottom: 10 }}>
          Abzüge (geschätzt, Beitragssätze 2026)
        </div>
        {[
          { label: "Lohnsteuer (St-Kl. I, geschätzt)", value: lohnsteuer },
          { label: "Rentenversicherung (9,3 %)",     value: rv },
          { label: "Krankenvers. (8,75 %, Ø-Zusatzbeitrag)", value: kv },
          { label: "Arbeitslosenvers. (1,3 %)",      value: av },
          { label: "Pflegevers. (2,4 %, ohne Kinder)", value: pv },
        ].map((a) => (
          <div key={a.label} style={{
            display: "flex", justifyContent: "space-between", alignItems: "baseline",
            padding: "6px 0", borderBottom: "1px solid color-mix(in srgb, var(--red) 12%, transparent)",
            fontSize: 14,
          }}>
            <span style={{ color: "var(--text)" }}>{a.label}</span>
            <span style={{ fontFamily: "var(--font-sans), sans-serif", color: "var(--red)", fontWeight: 600 }}>
              −{a.value.toFixed(2).replace(".", ",")} €
            </span>
          </div>
        ))}
        <div style={{
          display: "flex", justifyContent: "space-between",
          marginTop: 10, paddingTop: 10, borderTop: "2px solid color-mix(in srgb, var(--red) 30%, transparent)",
          fontSize: 14, fontWeight: 600,
        }}>
          <span>Gesamt</span>
          <span style={{ fontFamily: "var(--font-sans), sans-serif", color: "var(--red)" }}>
            −{totalAbzug.toFixed(2).replace(".", ",")} €
          </span>
        </div>
      </div>

      <div style={{ fontSize: 12, color: "var(--muted)", textAlign: "center", lineHeight: 1.6 }}>
        Schätzung — in der echten App nutzt Stundly EStG §32a + reale SV-Beiträge,
        deinen Stundenlohn, deine Steuerklasse, Kinder, Kirchensteuer.
        <br/>
        <Link href="/register" style={{ color: "var(--accent2)", fontWeight: 600 }}>
          Konto erstellen und mit deinen Werten rechnen
        </Link>
      </div>
    </div>
  );
}
