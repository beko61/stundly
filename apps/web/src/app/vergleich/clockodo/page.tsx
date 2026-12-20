import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import Link from "next/link";
import { BETA_END_DATE_LABEL, FREE_UNTIL_TEXT } from "@/lib/beta";
import { BETA_PRICE_LINE, PLAN_PRICES, euro } from "@/lib/pricing";
import { SCANS_PER_MONTH } from "@/lib/plan/entitlements";
import { STUNDLY } from "@/components/marketing/Vergleich";

import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
export const metadata: Metadata = pageMeta({
  path: "/vergleich/clockodo",
  title: "Stundly vs. Clockodo — Zeiterfassung für Handwerker",
  description: "Ehrlicher Vergleich Stundly und Clockodo für deutsche Handwerksbetriebe: Preis, Notdienst, Brutto→Netto, Export.",
  ogTitle: "Stundly vs. Clockodo — Handwerker-Vergleich",
  ogDescription: "Ehrlicher Feature-Vergleich für Handwerksbetriebe.",
  keywords: [
    "Stundly Clockodo Vergleich",
    "Zeiterfassung Vergleich Handwerker",
    "Alternative zu Clockodo",
    "Clockodo günstiger",
  ],
});

// Bilinçli olarak sadece objektif, doğrulanabilir kriterlere odaklandık.
// Rakip hakkında iddia edilen her nokta clockodo.com'un kendi Preisseite +
// Feature-Beschreibungen'inden alındı (Stand: Juli 2026). Preise + Free-Tarif am 16.12.2026
// auf https://www.clockodo.com/de/preise/ geprüft (Denetim #28). Stundly-Preise nur aus lib/pricing.ts.
interface Row {
  category: string;
  stundly:  string;
  clockodo: string;
  advantage?: "stundly" | "clockodo" | "tie";
}

const rows: Row[] = [
  { category: "Kostenloser Tarif",           stundly: "Basic, dauerhaft kostenlos", clockodo: "Free-Tarif für 1 Nutzer, mit weniger Funktionen" },
  { category: "Preis pro Monat (regulär)",   stundly: `${euro(PLAN_PRICES.individual.monthly)} (Plus, eine Person), Endpreis`, clockodo: "ab 4 € pro Nutzer (Arbeitszeit Basic), zzgl. MwSt." },
  { category: "Tarif für Betriebe",          stundly: `${euro(PLAN_PRICES.team.monthly)} pauschal für bis zu 10 Mitarbeiter, Endpreis`, clockodo: "je Nutzer, zzgl. MwSt." },
  { category: "Kostenlose Testphase",        stundly: `kostenlos bis ${BETA_END_DATE_LABEL}. ${STUNDLY.test}`, clockodo: "14 Tage", advantage: "tie" },
  { category: "Zielgruppe",                  stundly: "Handwerksbetriebe",     clockodo: "Alle Branchen",     advantage: "stundly" },
  { category: "Sprache",                     stundly: "Deutsch",               clockodo: "Deutsch",           advantage: "tie" },
  { category: "Server-Standort",             stundly: "EU (Frankfurt)",        clockodo: "EU (Deutschland)",  advantage: "tie" },
  { category: "Server in der EU",            stundly: "Ja",                    clockodo: "Ja",                advantage: "tie" },
  { category: "Notdienst-Verwaltung",        stundly: "mit Wochen-Zuordnung", clockodo: "keine spezielle Funktion", advantage: "stundly" },
  { category: "Brutto→Netto live-Berechnung", stundly: "alle 6 Steuerklassen", clockodo: "keine Netto-Berechnung", advantage: "stundly" },
  { category: "§3 ArbZG 10h-Warnung",        stundly: "inline im Tracker",  clockodo: "nicht dokumentiert", advantage: "stundly" },
  { category: "§3 EntgFG 6-Wochen Krank",    stundly: "automatisch",        clockodo: "nicht dokumentiert", advantage: "stundly" },
  { category: "§5+§7 BUrlG Urlaubskonto",    stundly: "Zwölftelung + Verfall", clockodo: "Urlaubsverwaltung generisch", advantage: "stundly" },
  { category: "Export",                      stundly: "CSV und PDF",        clockodo: "DATEV-Schnittstelle (Add-On)", advantage: "clockodo" },
  { category: "Foto-Scan (KI-OCR)",          stundly: `${SCANS_PER_MONTH.person} pro Monat`, clockodo: "kein KI-Scan",      advantage: "stundly" },
  { category: "Projekt-/Zeitkonto-Tracking", stundly: "Basis (Zeitkonto)",     clockodo: "ausführlich",     advantage: "clockodo" },
  { category: "GPS-Standort-Erfassung",      stundly: "(bewusst weggelassen)", clockodo: "Ja",              advantage: "clockodo" },
  { category: "Kunden/Baustellen-Verwaltung", stundly: "Basis (Notdienst-Kunde-Feld)", clockodo: "ausführlich", advantage: "clockodo" },
  { category: "Mobile App (iOS + Android)",  stundly: STUNDLY.apps, clockodo: "native",     advantage: "tie" },
];

export default function VergleichClockodoPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      {/* Nav */}
      <SiteNav />

      {/* HERO */}
      <section style={{ padding: "40px 24px 24px", maxWidth: 900, margin: "0 auto" }}>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8, fontWeight: 600 }}>
          Ehrlicher Vergleich, Stand Dezember 2026
        </div>
        <h1 style={{ fontSize: "clamp(28px, 5vw, 42px)", fontWeight: 600, lineHeight: 1.15, marginBottom: 16 }}>
          Stundly vs. Clockodo
        </h1>
        <p style={{ fontSize: 16, color: "var(--muted)", lineHeight: 1.7, maxWidth: 640, margin: "0 0 8px" }}>
          Wir sagen dir, wo Clockodo besser ist — und wo Stundly für Handwerksbetriebe
          das bessere Werkzeug ist. Alle Angaben zu Clockodo basieren auf
          <a href="https://www.clockodo.com" target="_blank" rel="nofollow noopener" style={{ color: "var(--accent2)" }}> clockodo.com</a>{" "}
          (Preise und Free-Tarif gelesen am 16. Dezember 2026 auf der Preisseite, Funktionen Stand Juli 2026).
          Preise und Funktionen können sich ändern.
        </p>
      </section>

      {/* SUMMARY */}
      <section style={{ padding: "0 24px 32px", maxWidth: 900, margin: "0 auto" }}>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          <div className="card" style={{
            padding: "18px 20px",
            background: "color-mix(in srgb, var(--accent2) 8%, var(--surface))",
            border: "1px solid color-mix(in srgb, var(--accent2) 30%, transparent)",
          }}>
            <div style={{ fontSize: 12, color: "var(--accent2)", fontWeight: 600, marginBottom: 8 }}>
              Wähle Stundly, wenn du…
            </div>
            <ul style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.85, paddingLeft: 20, margin: 0 }}>
              <li>Handwerksbetrieb bist (Sanitär, Elektro, Bau)</li>
              <li>Notdienst-Einsätze fair abrechnen willst</li>
              <li>dein <strong>Netto live</strong> sehen möchtest</li>
              <li>ArbZG/BUrlG-Warnungen automatisch bekommen willst</li>
            </ul>
          </div>
          <div className="card" style={{ padding: "18px 20px" }}>
            <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 8 }}>
              Bleib bei Clockodo, wenn du…
            </div>
            <ul style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.85, paddingLeft: 20, margin: 0 }}>
              <li>Agentur oder Beratungsfirma bist (Projekte + Stundensatz je Kunde)</li>
              <li>GPS-Standort-Erfassung brauchst</li>
              <li>viele Kunden/Baustellen mit Reports pro Kunde führst</li>
              <li>schon eingerichtet bist und keinen Wechsel willst</li>
            </ul>
          </div>
        </div>
      </section>

      {/* COMPARISON TABLE */}
      <section style={{ padding: "32px 24px 48px", maxWidth: 1000, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 20 }}>
          Feature-für-Feature
        </h2>
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", fontSize: 14, borderCollapse: "collapse", minWidth: 640 }}>
              <thead>
                <tr style={{ background: "var(--surface2)" }}>
                  <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
                    Kategorie
                  </th>
                  <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 12, fontWeight: 600, color: "var(--accent2)" }}>
                    Stundly
                  </th>
                  <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
                    Clockodo
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.category} style={{ borderTop: i > 0 ? "1px solid var(--border)" : "none" }}>
                    <td style={{ padding: "12px 14px", color: "var(--muted)", fontSize: 12 }}>
                      {r.category}
                    </td>
                    <td style={{
                      padding: "12px 14px", fontSize: 12,
                      fontWeight: r.advantage === "stundly" ? 700 : 400,
                      color: r.advantage === "stundly" ? "var(--accent2)" : "var(--text)",
                    }}>
                      {r.stundly}
                    </td>
                    <td style={{
                      padding: "12px 14px", fontSize: 12,
                      fontWeight: r.advantage === "clockodo" ? 700 : 400,
                      color: r.advantage === "clockodo" ? "var(--text)" : "var(--muted)",
                    }}>
                      {r.clockodo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: "24px 24px 80px", maxWidth: 700, margin: "0 auto" }}>
        <div className="card" style={{ padding: "32px 24px" }}>
          <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 10 }}>
            Selber testen — kostenlos
          </h2>
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>
            {FREE_UNTIL_TEXT}. Keine Kreditkarte. {BETA_PRICE_LINE}.
          </p>
          <Link href="/register" className="btn btn-primary" style={{ fontSize: 14, padding: "12px 28px", display: "inline-block" }}>
            Stundly starten
          </Link>
          <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)" }}>
            <Link href="/demo" style={{ color: "var(--accent2)" }}>Erst Demo</Link>
            {" · "}
            <Link href="/handwerker" style={{ color: "var(--accent2)" }}>Für Handwerker</Link>
            {" · "}
            <Link href="/notdienst-verwaltung" style={{ color: "var(--accent2)" }}>Notdienst-Details</Link>
            {" · "}
            <Link href="/vergleich/crewmeister" style={{ color: "var(--accent2)" }}>Vergleich Crewmeister</Link>
            {" · "}
            <Link href="/vergleich/clockin" style={{ color: "var(--accent2)" }}>Vergleich clockin</Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
