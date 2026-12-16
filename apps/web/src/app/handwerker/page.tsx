import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import Link from "next/link";
import { FREE_UNTIL_TEXT } from "@/lib/beta";
import { BETA_PRICE_LINE } from "@/lib/pricing";

import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { LineIcon, type LineIconName } from "@/components/marketing/LineIcon";
export const metadata: Metadata = pageMeta({
  path: "/handwerker",
  title: "Zeiterfassung für Handwerker",
  description: "Zeiterfassung speziell für deutsche Handwerksbetriebe: Notdienst-Verwaltung, Brutto→Netto live, ArbZG-Warnungen, CSV fürs Lohnbüro. Solo & KMU.",
  ogTitle: "Zeiterfassung für Handwerker — Stundly",
  ogDescription: "Für Solo-Handwerker und KMU-Betriebe. Notdienst, Brutto→Netto live, Server in Frankfurt (EU).",
  keywords: [
    "Zeiterfassung Handwerker",
    "Arbeitszeiterfassung Handwerksbetrieb",
    "Stundenzettel Handwerk",
    "Notdienst Erfassung",
    "Handwerker App",
  ],
});

const painPoints = [
  {
    problem: "Notdienst-Stunden gehen unter",
    solution:
      "Trag deine Wochenend- und Nacht-Einsätze mit einem Klick ein. Stundly ordnet jede Notdienst-Woche dem richtigen Monat zu.",
  },
  {
    problem: "Excel-Chaos am Monatsende",
    solution:
      "Stundenzettel am Handy — Baustelle, Kunde, Notiz. Am Monatsende ein PDF + eine CSV für deinen Steuerberater.",
  },
  {
    problem: "Was bleibt am Ende netto?",
    solution:
      "Brutto→Netto live berechnet. Steuerklasse, SV-Beiträge, Notdienst-Bonus — alles in einer Ansicht.",
  },
  {
    problem: "Angst vor der Betriebsprüfung",
    solution:
      "Automatische Warnungen bei §3 ArbZG (10h Tagesgrenze), §5 Ruhezeit, §3 EntgFG (6 Wochen krank), §7 BUrlG (Urlaubs­übertrag).",
  },
];

const features: { icon: LineIconName; title: string; desc: string }[] = [
  { icon: "siren", title: "Notdienst mit Wochen-Zuordnung",
    desc: "Sa–So-Einsatz? Die ganze Woche zählt automatisch zum Monat ihres Sonntags. Bezahlt wird der Bonus mit dem Brutto des Folgemonats." },
  { icon: "camera", title: "Foto-Scan (KI)",
    desc: "Papier-Stundenzettel abfotografiert, KI liest Datum + Uhrzeiten. Bei Kunden vor Ort ideal." },
  { icon: "sun", title: "Urlaub PDF mit Unterschrift",
    desc: "Antrag ausfüllen, Unterschrift auf dem Handy, PDF über das Teilen-Menü an deinen Vorgesetzten schicken." },
  { icon: "euro", title: "Brutto → Netto live",
    desc: "Alle 6 Steuerklassen, aktueller Grundfreibetrag, Kirchensteuer, Pflegeversicherung mit/ohne Kind." },
  { icon: "chart", title: "CSV fürs Lohnbüro",
    desc: "Monatliche CSV mit Stunden und Bruttolohn. Das passende Format stimmst du vorab mit deinem Lohnbüro ab." },
  { icon: "scale", title: "Hinweise zum Arbeitsrecht",
    desc: "ArbZG, EntgFG, BUrlG — automatische Warnungen im Tracker und im Wochen-Bericht." },
];

export default function HandwerkerLandingPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      {/* Nav */}
      <SiteNav />

      {/* HERO */}
      <section style={{ padding: "48px 24px 32px", maxWidth: 900, margin: "0 auto" }}>

        <h1 style={{ fontSize: "clamp(30px, 5vw, 48px)", fontWeight: 600, lineHeight: 1.15, marginBottom: 20 }}>
          Zeiterfassung für Handwerker mit Notdienst und Netto
        </h1>
        <p style={{ fontSize: 18, color: "var(--muted)", lineHeight: 1.7, maxWidth: 640, margin: "0 0 32px" }}>
          Stundly ist eine Zeiterfassung, die deinen <strong style={{ color: "var(--text)" }}>Notdienst-Bonus</strong> richtig zuordnet
          und dein <strong style={{ color: "var(--text)" }}>Netto live</strong> berechnet.
          Für Solo-Handwerker, kleine Betriebe (5–30 MA) und Notdienst-Rotationen.
        </p>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/register" className="btn btn-cta" style={{ fontSize: 16, padding: "12px 24px" }}>
            Kostenlos starten
          </Link>
          <Link href="/demo" className="btn" style={{
            fontSize: 16, padding: "12px 24px",
            background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)",
          }}>
            Live-Demo
          </Link>
        </div>
      </section>

      {/* PAIN POINTS */}
      <section style={{ padding: "48px 24px", maxWidth: 900, margin: "0 auto" }}>
        <h2 style={{ fontSize: 28, fontWeight: 600, marginBottom: 12 }}>
          Typische Probleme im Alltag
        </h2>
        <div style={{ display: "grid", gap: 14 }}>
          {painPoints.map((p) => (
            <div key={p.problem} className="card" style={{ padding: "18px 22px" }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--red)", marginBottom: 6 }}>
                {p.problem}
              </div>
              <div style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.6 }}>
                {p.solution}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section style={{ padding: "16px 24px 64px", maxWidth: 1100, margin: "0 auto" }}>
        <h2 style={{ fontSize: 28, fontWeight: 600, marginBottom: 40 }}>
          Was Stundly kann
        </h2>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
          {features.map((f) => (
            <div key={f.title} className="card" style={{ padding: 20 }}>
              <div style={{ marginBottom: 12 }}><LineIcon name={f.icon} /></div>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{f.title}</h3>
              <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: "48px 24px 80px", maxWidth: 700, margin: "0 auto" }}>
        <div className="card" style={{ padding: "36px 28px" }}>
          <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 12 }}>
            Kostenlos ausprobieren
          </h2>
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
            {FREE_UNTIL_TEXT}. Keine Kreditkarte,
            keine Verpflichtung. {BETA_PRICE_LINE}.
          </p>
          <Link href="/register" className="btn btn-primary" style={{ fontSize: 16, padding: "12px 28px", display: "inline-block" }}>
            Jetzt registrieren
          </Link>
          <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)" }}>
            <Link href="/demo" style={{ color: "var(--accent2)" }}>Oder erst die Demo ansehen</Link>
            {" · "}
            <Link href="/notdienst-verwaltung" style={{ color: "var(--accent2)" }}>Notdienst-Details</Link>
            {" · "}
            <Link href="/vergleich/clockodo" style={{ color: "var(--accent2)" }}>Vergleich Clockodo</Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
