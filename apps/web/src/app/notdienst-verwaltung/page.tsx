import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import Link from "next/link";
import { FREE_UNTIL_TEXT } from "@/lib/beta";
import { BETA_PRICE_LINE } from "@/lib/pricing";

import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
export const metadata: Metadata = pageMeta({
  path: "/notdienst-verwaltung",
  title: "Notdienst-Verwaltung für Handwerker",
  description: "Notdienst-Einsätze richtig erfassen: automatische Wochen-Zuordnung zum Monat, Bonus-Berechnung, Handy-Eintrag. Speziell für Sanitär, Elektro, Heizungsbau.",
  ogTitle: "Notdienst-Verwaltung für Handwerker",
  ogDescription: "Wochen-Zuordnung, Bonus-Berechnung, Handy-Eintrag — für Sanitär, Elektro, Heizungsbau.",
  keywords: [
    "Notdienst Erfassung",
    "Notdienst Verwaltung Handwerker",
    "Rufbereitschaft App",
    "Notdienst Bonus berechnen",
    "Wochenend-Einsatz Handwerker",
  ],
});

const problems = [
  {
    q: "Wann gehört ein Wochenend-Notdienst zu welchem Monat?",
    a: "Bei Stundly: Der Monat des Wochen-Sonntags. Beispiel: Notdienst-Woche 28. April – 4. Mai → komplett Mai. Kein manuelles Verschieben, keine Verwirrung bei der Lohnabrechnung.",
  },
  {
    q: "Wie viel Bonus zahle ich pro Einsatz?",
    a: "Du legst €/Tag in den Lohn-Einstellungen fest. Jeder Einsatz zählt automatisch. Am Monatsende siehst du Anzahl Einsätze × Bonus im Brutto-Aufschlag.",
  },
  {
    q: "Wann wurde der Notdienst bezahlt?",
    a: "Ein Klick auf das Symbol neben dem Einsatz. Grün = bezahlt, gelb = offen. Am Monatsende ein Blick — was ist noch offen?",
  },
  {
    q: "Was ist mit Rufbereitschaft (kein Einsatz)?",
    a: "Als Betrieb planst du die Rufbereitschaft wochenweise, auch reihum. Jeder Mitarbeiter sieht seine Woche im Kalender. Einsätze trägt er mit Uhrzeit ein, das bloße Bereitsein zählt nicht als Arbeitszeit. Nutzt du Stundly allein, trägst du nur die Einsätze ein.",
  },
];

export default function NotdienstLandingPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      {/* Nav */}
      <SiteNav />

      {/* HERO */}
      <section style={{ padding: "48px 24px 32px", maxWidth: 900, margin: "0 auto" }}>
        <div style={{
          display: "inline-block",
          background: "color-mix(in srgb, var(--orange) 12%, transparent)",
          border: "1px solid color-mix(in srgb, var(--orange) 30%, transparent)",
          borderRadius: 10, padding: "6px 14px", marginBottom: 24,
          fontSize: 12, fontWeight: 600, color: "var(--orange)",
        }}>
          Notdienst richtig verwalten
        </div>

        <h1 style={{ fontSize: "clamp(28px, 5vw, 44px)", fontWeight: 600, lineHeight: 1.15, marginBottom: 20 }}>
          Notdienst-Verwaltung mit <br />
          <span style={{ color: "var(--orange)" }}>Wochen-Zuordnung</span> und Bonus-Berechnung
        </h1>
        <p style={{ fontSize: 16, color: "var(--muted)", lineHeight: 1.7, maxWidth: 640, margin: "0 0 32px" }}>
          Für Sanitär, Elektro, Heizungsbau: eine Notdienst-Woche zählt zu dem Monat,
          in dem ihr Sonntag liegt. Stundly ordnet das automatisch zu
          und rechnet den Bonus (€/Tag) in dein Brutto ein.
        </p>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/demo?tab=zeit" className="btn btn-primary" style={{ fontSize: 16, padding: "12px 24px" }}>
            Live-Demo öffnen
          </Link>
          <Link href="/register" className="btn" style={{
            fontSize: 16, padding: "12px 24px",
            background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)",
          }}>
            Konto erstellen
          </Link>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ padding: "40px 24px", maxWidth: 900, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 40 }}>
          So funktioniert es
        </h2>
        <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          {[
            { step: "1", title: "Notdienst-Eintrag anlegen",
              desc: "Am Handy auf den Tag tippen → „+ Notdienst hinzufügen“. Uhrzeit, Kunde, Notiz — fertig." },
            { step: "2", title: "Wochen-Regel automatisch",
              desc: "Der Einsatz gehört zu dem Kalendermonat, in dem der Wochen-Sonntag liegt. Kein Verschieben nötig." },
            { step: "3", title: "Bonus wird berechnet",
              desc: "Anzahl Einsätze × dein €/Tag Bonus (aus Lohn-Einstellungen). Fließt in Brutto → Netto." },
            { step: "4", title: "Bezahlt-Status verwalten",
              desc: "Bezahlt oder offen mit einem Tap. Am Monatsende siehst du, was noch aussteht." },
          ].map((s) => (
            <div key={s.step} className="card" style={{ padding: 20 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 999,
                background: "var(--orange)", color: "var(--on-accent)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 14, fontWeight: 600, marginBottom: 10,
              }}>{s.step}</div>
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{s.title}</h3>
              <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section style={{ padding: "48px 24px 32px", maxWidth: 800, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 32 }}>
          Häufige Fragen
        </h2>
        <div style={{ display: "grid", gap: 12 }}>
          {problems.map((p) => (
            <div key={p.q} className="card" style={{ padding: "18px 22px" }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
                {p.q}
              </div>
              <div style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.7 }}>
                {p.a}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: "40px 24px 80px", maxWidth: 700, margin: "0 auto" }}>
        <div className="card" style={{ padding: "32px 24px", background: "color-mix(in srgb, var(--orange) 6%, var(--surface))" }}>
          <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 10 }}>
            Notdienst richtig erfassen — kostenlos testen
          </h2>
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>
            {FREE_UNTIL_TEXT}. Keine Kreditkarte. {BETA_PRICE_LINE}.
          </p>
          <Link href="/register" className="btn btn-primary" style={{ fontSize: 14, padding: "12px 28px", display: "inline-block" }}>
            Kostenlos starten
          </Link>
          <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)" }}>
            <Link href="/handwerker" style={{ color: "var(--accent2)" }}>Für Handwerker</Link>
            {" · "}
            <Link href="/vergleich/clockodo" style={{ color: "var(--accent2)" }}>Vergleich Clockodo</Link>
            {" · "}
            <Link href="/zuschlagsrechner" style={{ color: "var(--accent2)" }}>Zuschlagsrechner</Link>
            {" · "}
            <Link href="/rufbereitschaft-verguetung" style={{ color: "var(--accent2)" }}>Rufbereitschaft-Vergütung</Link>
            {" · "}
            <Link href="/ueberstundenrechner" style={{ color: "var(--accent2)" }}>Überstundenrechner</Link>
            {" · "}
            <Link href="/notdienstplan-vorlage" style={{ color: "var(--accent2)" }}>Notdienstplan-Vorlage</Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
