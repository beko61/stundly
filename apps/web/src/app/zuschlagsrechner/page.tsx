import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import Link from "next/link";
import { FREE_UNTIL_TEXT } from "@/lib/beta";
import { ZuschlagRechner } from "@/components/tools/ZuschlagRechner";

import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
export const metadata: Metadata = pageMeta({
  path: "/zuschlagsrechner",
  title: "Zuschlagsrechner: Nacht-, Sonntags- & Feiertagszuschlag",
  description: "Steuerfreie Zuschläge nach § 3b EStG berechnen: Nacht (25 %/40 %), Sonntag (50 %), Feiertag (125 %/150 %) – minutengenau für Notdienst und Schicht.",
  ogTitle: "Zuschlagsrechner – steuerfreie Nacht-, Sonntags- & Feiertagszuschläge",
  ogDescription: "Einsatzzeit eingeben, steuerfreie Zuschläge nach § 3b EStG sofort sehen. Ideal für Notdienst.",
  keywords: [
    "Zuschlagsrechner", "Nachtzuschlag berechnen", "Sonntagszuschlag berechnen", "Feiertagszuschlag",
    "steuerfreie Zuschläge", "§ 3b EStG Rechner", "Notdienst Zuschlag", "Nachtzuschlag steuerfrei",
  ],
});

const faq = [
  {
    q: "Welche Zuschläge sind steuerfrei?",
    a: "Nach § 3b EStG sind Zuschläge für tatsächlich geleistete Arbeit steuerfrei bis: Nachtarbeit (20–6 Uhr) 25 %, Sonntagsarbeit 50 %, gesetzliche Feiertage und Silvester ab 14 Uhr 125 %, Heiligabend ab 14 Uhr, 1. und 2. Weihnachtstag sowie 1. Mai 150 % des Grundlohns.",
  },
  {
    q: "Ist der Nachtzuschlag steuerfrei?",
    a: "Ja, für Arbeit zwischen 20 und 6 Uhr bis 25 % des Grundlohns (unter Umständen 40 %, siehe unten). Beispiel: 20 € Stundenlohn, 2 Stunden Einsatz um 23 Uhr → bis zu 10 € Nachtzuschlag steuerfrei. Was der Arbeitgeber darüber hinaus zahlt, ist normal steuerpflichtig.",
  },
  {
    q: "Ist der Sonntagszuschlag steuerfrei?",
    a: "Ja, für Arbeit am Sonntag zwischen 0 und 24 Uhr bis 50 % des Grundlohns. Beispiel: 20 € Stundenlohn, 4 Stunden Notdienst am Sonntag → bis zu 40 € steuerfrei. Fällt in die Sonntagsstunden auch Nachtarbeit, kommt der Nachtzuschlag zusätzlich hinzu.",
  },
  {
    q: "Ist der Feiertagszuschlag steuerfrei?",
    a: "Ja, für Arbeit an gesetzlichen Feiertagen bis 125 % des Grundlohns, am 24. Dezember ab 14 Uhr, am 25. und 26. Dezember sowie am 1. Mai bis 150 %. Es zählen die Feiertage am Ort der Arbeitsstätte – deshalb fragt der Rechner nach dem Bundesland. Beispiel: 20 € Stundenlohn, 3 Stunden am Ostermontag → bis zu 75 € steuerfrei.",
  },
  {
    q: "Wann gibt es 40 % Nachtzuschlag?",
    a: "Wenn die Nachtarbeit vor 0 Uhr begonnen hat, sind für die Zeit von 0 bis 4 Uhr bis zu 40 % steuerfrei. Außerdem zählt dann die Zeit von 0 bis 4 Uhr nach einem Sonntag oder Feiertag noch als Sonntags- bzw. Feiertagsarbeit.",
  },
  {
    q: "Kann man Nacht- und Sonntagszuschlag kombinieren?",
    a: "Ja. Der Nachtzuschlag kann neben dem Sonntags- oder Feiertagszuschlag steuerfrei gezahlt werden. Fällt ein Feiertag auf einen Sonntag, ist aber nur der Feiertagszuschlag steuerfrei – nicht beide zusammen.",
  },
  {
    q: "Gibt es eine Obergrenze?",
    a: "Ja. Der Grundlohn wird für die Steuerfreiheit mit höchstens 50 € pro Stunde angesetzt. Sozialversicherungsfrei sind die Zuschläge nur, soweit der Grundlohn 25 € pro Stunde nicht übersteigt – darüber werden Beiträge fällig.",
  },
  {
    q: "Ist eine Notdienst- oder Rufbereitschaftspauschale steuerfrei?",
    a: "Eine Pauschale ohne Bezug zu konkret geleisteten Nacht-, Sonntags- oder Feiertagsstunden ist nicht nach § 3b EStG steuerfrei. Steuerfrei sind nur Zuschläge für die tatsächlich gearbeitete Zeit – deshalb ist es wichtig, jeden Einsatz mit Beginn und Ende aufzuschreiben.",
  },
  {
    q: "Zählt Rufbereitschaft als Arbeitszeit?",
    a: "In der Regel zählt bei Rufbereitschaft nur die tatsächliche Einsatzzeit als Arbeitszeit. Nur wenn die Einschränkungen in der Bereitschaftszeit sehr stark sind (z. B. eine sehr kurze Reaktionszeit), kann auch die Bereitschaft selbst Arbeitszeit sein (EuGH, Urteile vom 9. März 2021).",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

const euro = (v: number) => v.toLocaleString("de-DE", { style: "currency", currency: "EUR" });

export default function ZuschlagsrechnerPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <SiteNav />

      <section style={{ padding: "24px 16px 8px", maxWidth: 860, margin: "0 auto" }}>
        <h1 style={{ fontSize: "clamp(26px, 5vw, 40px)", fontWeight: 600, lineHeight: 1.15, marginBottom: 14 }}>
          Zuschlags{"­"}rechner
        </h1>
        <p style={{ fontSize: 16, color: "var(--muted)", lineHeight: 1.7, maxWidth: 640, margin: "0 0 24px" }}>
          Notdienst in der Nacht, am Sonntag oder an Feiertagen? Gib deinen Einsatz ein — der Rechner zeigt
          minutengenau, welche Zuschläge nach § 3b EStG steuerfrei sind. Kostenlos, ohne Anmeldung.
        </p>
      </section>

      <section style={{ padding: "0 16px 32px", maxWidth: 860, margin: "0 auto" }}>
        <ZuschlagRechner />
      </section>

      <section style={{ padding: "24px 16px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 14 }}>Steuerfreie Zuschläge auf einen Blick</h2>
        <div className="card" style={{ padding: "18px 20px", fontSize: 14, color: "var(--muted)", lineHeight: 1.8 }}>
          <p>• <strong style={{ color: "var(--text)" }}>Nachtarbeit 20–6 Uhr:</strong> 25 % — von 0 bis 4 Uhr 40 %, wenn vor 0 Uhr begonnen</p>
          <p>• <strong style={{ color: "var(--text)" }}>Sonntag:</strong> 50 %</p>
          <p>• <strong style={{ color: "var(--text)" }}>Gesetzlicher Feiertag, Silvester ab 14 Uhr:</strong> 125 %</p>
          <p>• <strong style={{ color: "var(--text)" }}>Heiligabend ab 14 Uhr, 25./26. Dezember, 1. Mai:</strong> 150 %</p>
          <p>• <strong style={{ color: "var(--text)" }}>Grundlohn:</strong> höchstens 50 €/h (Steuer), 25 €/h (Sozialversicherung)</p>
          <p style={{ marginTop: 8 }}>
            Welche Feiertage gelten, hängt vom Bundesland des Arbeitsorts ab. Steuerfrei ist höchstens, was der
            Betrieb tatsächlich als Zuschlag zahlt — die Sätze sind Obergrenzen, kein Anspruch.
          </p>
        </div>
      </section>

      <section id="nachtzuschlag" style={{ padding: "24px 16px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 14 }}>Nachtzuschlag berechnen</h2>
        <div className="card" style={{ padding: "18px 20px", fontSize: 14, color: "var(--muted)", lineHeight: 1.7, display: "grid", gap: 14 }}>
          <p style={{ color: "var(--text)", fontWeight: 600 }}>Stundenlohn × Nachtstunden × Zuschlag in % = Nachtzuschlag</p>
          <p>
            <strong style={{ color: "var(--text)" }}>Beispiel:</strong> Nachtschicht von Dienstag 22 Uhr bis Mittwoch 6 Uhr, 20 € Stundenlohn,
            ohne Pause gerechnet. Von 22 bis 0 Uhr und von 4 bis 6 Uhr sind es 4 Stunden × 20 € × 25 % = 20 €, von 0 bis 4 Uhr
            4 Stunden × 20 € × 40 % = 32 €. Zusammen bleiben bis zu <strong style={{ color: "var(--text)" }}>52 € steuerfrei</strong>.
          </p>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <caption style={{ textAlign: "left", fontSize: 12, marginBottom: 6 }}>Steuerfreier Nachtzuschlag pro Stunde, höchstens</caption>
            <thead>
              <tr style={{ fontSize: 12 }}>
                <th scope="col" style={{ textAlign: "left", padding: "6px 4px" }}>Stundenlohn</th>
                <th scope="col" style={{ textAlign: "right", padding: "6px 4px" }}>25 %</th>
                <th scope="col" style={{ textAlign: "right", padding: "6px 4px" }}>40 % (0–4 Uhr)</th>
              </tr>
            </thead>
            <tbody>
              {[15, 18, 20, 25, 30].map((lohn) => (
                <tr key={lohn} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "8px 4px", color: "var(--text)" }}>{lohn} €</td>
                  <td style={{ padding: "8px 4px", textAlign: "right" }}>{euro(lohn * 0.25)}</td>
                  <td style={{ padding: "8px 4px", textAlign: "right" }}>{euro(lohn * 0.4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: "var(--text)" }}>Wie viel Nachtzuschlag steht mir zu?</h3>
          <p>
            Das regelt zuerst der Tarif- oder Arbeitsvertrag. Gibt es keine tarifliche Regelung, müssen Betriebe Nachtarbeitnehmern
            nach § 6 Abs. 5 ArbZG bezahlte freie Tage oder einen angemessenen Zuschlag geben. Das Bundesarbeitsgericht hält
            in der Regel 25 % für angemessen, bei dauerhafter Nachtarbeit 30 %{" "}
            (<a href="https://www.bundesarbeitsgericht.de/entscheidung/10-azr-423-14/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent2)" }}>Urteil vom 9.12.2015, 10 AZR 423/14</a>).
          </p>
          <p>
            Als Nachtarbeitnehmer gilt, wer normalerweise in Wechselschicht nachts arbeitet oder an mindestens 48 Tagen im Jahr.
            Die Nachtzeit geht hier von 23 bis 6 Uhr, bei der Steuer dagegen schon ab 20 Uhr. Ein einzelner Notdienst-Einsatz
            in der Nacht begründet diesen gesetzlichen Anspruch also meist nicht.
          </p>
        </div>
      </section>

      <section style={{ padding: "24px 16px 32px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 14 }}>Häufige Fragen zu Zuschlägen</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {faq.map((f) => (
            <div key={f.q} className="card" style={{ padding: "16px 20px" }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{f.q}</h3>
              <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.7 }}>{f.a}</p>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 14, lineHeight: 1.6 }}>
          Hinweis: Die Berechnung ist eine Orientierung und ersetzt keine Steuer- oder Rechtsberatung. Maßgeblich sind
          § 3b EStG, die Lohnsteuer-Richtlinien sowie dein Arbeits- oder Tarifvertrag.
        </p>
      </section>

      <section style={{ padding: "16px 16px 80px", maxWidth: 700, margin: "0 auto" }}>
        <div className="card" style={{ padding: "32px 24px", background: "color-mix(in srgb, var(--accent) 8%, var(--surface))" }}>
          <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 10 }}>
            Jeden Notdienst-Einsatz sauber festhalten
          </h2>
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>
            Zuschläge gibt es nur für nachgewiesene Zeiten. Mit Stundly trägst du jeden Einsatz in Sekunden am Handy ein —
            mit Uhrzeit, Fotos und Kundenunterschrift, auch ohne Netz. Am Monatsende fertig als PDF.
            {FREE_UNTIL_TEXT}.
          </p>
          <Link href="/register" className="btn btn-primary" style={{ fontSize: 16, padding: "12px 28px", display: "inline-block" }}>
            Kostenlos starten
          </Link>
          <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)" }}>
            <Link href="/notdienst-verwaltung" style={{ color: "var(--accent2)" }}>Notdienst-Verwaltung</Link>
            {" · "}
            <Link href="/ueberstundenrechner" style={{ color: "var(--accent2)" }}>Überstundenrechner</Link>
            {" · "}
            <Link href="/rufbereitschaft-verguetung" style={{ color: "var(--accent2)" }}>Rufbereitschaft</Link>
            {" · "}
            <Link href="/notdienstpauschale-rechner" style={{ color: "var(--accent2)" }}>Notdienstpauschale netto</Link>
            {" · "}
            <Link href="/stundenzettel-vorlage" style={{ color: "var(--accent2)" }}>Stundenzettel-Vorlage</Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
