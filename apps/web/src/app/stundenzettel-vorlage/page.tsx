import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import Link from "next/link";
import { FREE_UNTIL_TEXT } from "@/lib/beta";
import { StundenzettelVorlageForm } from "@/components/tools/StundenzettelVorlageForm";
import { aktuellerMonat } from "@/lib/utils/monat";

import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
export const metadata: Metadata = pageMeta({
  path: "/stundenzettel-vorlage",
  title: "Stundenzettel-Vorlage 2027 und 2026 – kostenlos als PDF",
  description: "Stundenzettel als PDF zum Ausdrucken: einzelner Monat oder alle 12 Monate in einer Datei, mit den Feiertagen deines Bundeslands. Mit Beispiel, ohne Anmeldung.",
  ogTitle: "Stundenzettel-Vorlage – kostenlos als PDF",
  ogDescription: "Monat wählen, Feiertage automatisch, sofort als PDF herunterladen.",
  keywords: [
    "Stundenzettel Vorlage", "Stundenzettel PDF", "Stundenzettel kostenlos", "Stundenzettel 2026", "Stundenzettel 2027",
    "Arbeitszeitnachweis Vorlage", "Stundennachweis Vorlage", "Stundenzettel zum Ausdrucken",
  ],
});

const faq = [
  {
    q: "Was muss auf einem Stundenzettel stehen?",
    a: "Mindestens Name, Datum, Beginn und Ende der Arbeitszeit sowie die Pausen — daraus ergibt sich die tägliche Arbeitszeit. Sinnvoll sind außerdem Tätigkeit oder Baustelle, Summen für den Monat und die Unterschriften von Mitarbeiter und Vorgesetztem.",
  },
  {
    q: "Ist Arbeitszeiterfassung Pflicht?",
    a: "Ja. Nach dem Bundesarbeitsgericht (Beschluss vom 13. September 2022, 1 ABR 22/21) müssen Arbeitgeber die Arbeitszeit ihrer Beschäftigten erfassen. Schon vorher galten Aufzeichnungspflichten, z. B. für Arbeitszeit über 8 Stunden pro Werktag (§ 16 Abs. 2 ArbZG).",
  },
  {
    q: "Wer muss Stundenzettel besonders genau führen?",
    a: "Für Minijobber und Branchen nach § 2a Schwarzarbeitsbekämpfungsgesetz — etwa Bau-, Gaststätten- oder Gebäudereinigungsgewerbe — müssen Beginn, Ende und Dauer der täglichen Arbeitszeit spätestens nach sieben Tagen aufgezeichnet und mindestens zwei Jahre aufbewahrt werden (§ 17 MiLoG).",
  },
  {
    q: "Wie lange muss ich Stundenzettel aufbewahren?",
    a: "Aufzeichnungen nach § 16 Abs. 2 ArbZG und § 17 MiLoG mindestens zwei Jahre. Wer Überstunden einfordern will, sollte seine eigenen Aufzeichnungen ebenfalls aufheben: Im Streitfall müssen Arbeitnehmer geleistete Überstunden nachweisen.",
  },
  {
    q: "Geht das auch digital?",
    a: "Ja — ein Stundenzettel muss nicht auf Papier sein. Mit einer App wie Stundly trägst du Beginn, Ende und Pause am Handy ein; Stunden, Überstunden und der Monatsbericht als PDF entstehen automatisch.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

const beispiel = [
  ["Mo 04.01.", "07:00", "16:00", "60", "8,00", "Bad Schmidt, Rohinstallation"],
  ["Di 05.01.", "07:00", "16:30", "60", "8,50", "Bad Schmidt, Rohinstallation"],
  ["Mi 06.01.", "07:30", "16:00", "30", "8,00", "Wartung Heizung, 3 Kunden"],
  ["Do 07.01.", "", "", "", "8,00", "Urlaub"],
  ["Fr 08.01.", "07:00", "13:30", "30", "6,00", "Lager, Werkzeug"],
];

export default function StundenzettelVorlagePage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <SiteNav />

      <section style={{ padding: "24px 16px 8px", maxWidth: 860, margin: "0 auto" }}>
        <h1 style={{ fontSize: "clamp(26px, 5vw, 40px)", fontWeight: 600, lineHeight: 1.15, marginBottom: 14 }}>
          Stundenzettel-Vorlage 2027 und 2026 als PDF
        </h1>
        <p style={{ fontSize: 16, color: "var(--muted)", lineHeight: 1.7, maxWidth: 620, margin: "0 0 24px" }}>
          Monat wählen, Feiertage deines Bundeslands werden automatisch eingetragen — fertig ist dein
          Stundenzettel zum Ausdrucken. Kostenlos, ohne Anmeldung.
        </p>
      </section>

      <section style={{ padding: "0 16px 32px", maxWidth: 760, margin: "0 auto" }}>
        <StundenzettelVorlageForm stand={aktuellerMonat()} />
      </section>

      <section style={{ padding: "24px 16px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 14 }}>Das steht auf der Vorlage</h2>
        <div className="card" style={{ padding: "18px 20px", fontSize: 14, color: "var(--muted)", lineHeight: 1.8 }}>
          <p>• Alle Tage des Monats mit Wochentag — Wochenenden grau, Feiertage gelb mit Namen</p>
          <p>• Spalten für Beginn, Ende, Pause, Stunden und Tätigkeit / Baustelle</p>
          <p>• Summenzeile, Felder für Soll-Stunden, Überstunden, Urlaub und Krankheit</p>
          <p>• Unterschriftsfelder für Mitarbeiter/in und Vorgesetzte/n</p>
        </div>
        <p style={{ fontSize: 14, color: "var(--muted)", marginTop: 10 }}>
          Lieber am PC rechnen lassen? <Link href="/stundenzettel-excel-vorlage" style={{ color: "var(--accent2)" }}>Stundenzettel als Excel-Vorlage mit Formeln</Link>
        </p>
      </section>

      <section style={{ padding: "24px 16px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 6 }}>Stundenzettel richtig ausfüllen: ein Beispiel</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.7, marginBottom: 12 }}>
          Stunden = Ende minus Beginn minus Pause. 7:00 bis 16:30 Uhr mit 60 Minuten Pause sind 8,5 Stunden.
        </p>
        <div className="card" style={{ padding: 0, overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 520, fontSize: 14, borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--surface2)", textAlign: "left" }}>
                {["Tag", "Beginn", "Ende", "Pause", "Stunden", "Tätigkeit"].map((t) => <th key={t} style={{ padding: "10px 12px", fontSize: 12, fontWeight: 600 }}>{t}</th>)}
              </tr>
            </thead>
            <tbody>
              {beispiel.map((z) => (
                <tr key={z[0]} style={{ borderTop: "1px solid var(--border)" }}>
                  {z.map((v, k) => <td key={k} style={{ padding: "10px 12px", whiteSpace: k < 5 ? "nowrap" : undefined }}>{v}</td>)}
                </tr>
              ))}
              <tr style={{ borderTop: "1px solid var(--border)", fontWeight: 600 }}>
                <td colSpan={4} style={{ padding: "10px 12px" }}>Summe der Woche</td><td style={{ padding: "10px 12px" }}>38,50</td><td />
              </tr>
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.7, marginTop: 12 }}>
          Zum Nachrechnen: <Link href="/arbeitszeitrechner" style={{ color: "var(--accent2)" }}>Arbeitszeitrechner mit Pause</Link>.
          Was du aufzeichnen musst: <Link href="/arbeitszeiterfassung-pflicht-handwerk" style={{ color: "var(--accent2)" }}>Arbeitszeiterfassung im Handwerk</Link>.
        </p>
      </section>

      <section style={{ padding: "24px 16px 32px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 14 }}>Häufige Fragen zum Stundenzettel</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {faq.map((f) => (
            <div key={f.q} className="card" style={{ padding: "16px 20px" }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{f.q}</h3>
              <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.7 }}>{f.a}</p>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 14, lineHeight: 1.6 }}>
          Hinweis: Allgemeine Informationen, keine Rechtsberatung. Maßgeblich sind Arbeits- und Tarifvertrag.
        </p>
      </section>

      <section style={{ padding: "16px 16px 80px", maxWidth: 700, margin: "0 auto" }}>
        <div className="card" style={{ padding: "32px 24px", background: "color-mix(in srgb, var(--accent) 8%, var(--surface))" }}>
          <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 10 }}>
            Stundenzettel ohne Zettel
          </h2>
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>
            Mit Stundly erfasst du Arbeitszeit, Urlaub und Notdienste in Sekunden am Handy — der
            Stundenzettel entsteht automatisch als PDF, Überstunden sind immer ausgerechnet.
            {FREE_UNTIL_TEXT}.
          </p>
          <Link href="/register" className="btn btn-primary" style={{ fontSize: 16, padding: "12px 28px", display: "inline-block" }}>
            Kostenlos starten
          </Link>
          <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)" }}>
            <Link href="/ueberstundenrechner" style={{ color: "var(--accent2)" }}>Überstundenrechner</Link>
            {" · "}
            <Link href="/handwerker" style={{ color: "var(--accent2)" }}>Für Handwerker</Link>
            {" · "}
            <Link href="/stundenzettel-genehmigen" style={{ color: "var(--accent2)" }}>Stundenzettel genehmigen</Link>
            {" · "}
            <Link href="/stundenzettel-digitalisieren" style={{ color: "var(--accent2)" }}>Stundenzettel digitalisieren</Link>
            {" · "}
            <Link href="/demo" style={{ color: "var(--accent2)" }}>Live-Demo</Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
