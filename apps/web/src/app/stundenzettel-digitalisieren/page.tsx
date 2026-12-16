import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import Link from "next/link";
import { FotoTab } from "@/app/demo/FotoTab";
import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { BETA_END_DATE_LABEL } from "@/lib/beta";

const REGISTER_HREF = "/register?as=company";

export const metadata: Metadata = pageMeta({
  path: "/stundenzettel-digitalisieren",
  title: "Stundenzettel digitalisieren – Foto statt Abtippen",
  description: "Handschriftliche Stundenzettel fotografieren, Tabelle prüfen, als CSV oder PDF ans Lohnbüro geben. Mit Beispielzettel zum Ausprobieren, ohne Anmeldung.",
  ogTitle: "Stundenzettel digitalisieren – Foto statt Abtippen",
  ogDescription: "Papierzettel fotografieren, Tabelle prüfen, ans Lohnbüro geben. Beispiel zum Ausprobieren.",
  keywords: [
    "Stundenzettel digitalisieren", "Stundenzettel einscannen", "Stundenzettel fotografieren",
    "handschriftliche Stundenzettel auslesen", "Stundenzettel abtippen", "Stundenzettel in Excel übertragen",
  ],
});

const steps = [
  { title: "Zettel fotografieren", desc: "Wochenliste oder Monatszettel, auch mit mehreren Namen auf einem Blatt. Stehen nur Wochentage darauf, wählst du vorher die Woche. Mehrere Seiten fotografierst du nacheinander." },
  { title: "Tabelle prüfen", desc: "Unklare Namen, fehlende Zeiten und doppelte Tage sind rot markiert. Gespeichert wird erst, wenn du alles geklärt hast und auf Speichern tippst." },
  { title: "Ans Lohnbüro geben", desc: "Stunden, Urlaubs- und Krankheitstage stehen pro Mitarbeiter in der Monatsübersicht, als CSV und PDF." },
];

const tipps = [
  ["Beginn und Ende aufschreiben", "Steht nur „8 Std“ da, fehlen Beginn und Ende. Die trägst du dann in der Tabelle nach."],
  ["Pause dazuschreiben", "Eine Pause wird nur übernommen, wenn sie auf dem Zettel steht. Geschätzt wird nichts."],
  ["Namen wie im Betrieb", "„Max M.“ lässt sich zuordnen. Bei Kürzeln wie „T. S.“ wählst du den Mitarbeiter selbst aus."],
  ["Ein Blatt pro Foto", "Das ganze Blatt gerade und bei gutem Licht. Sehr volle Monatslisten lieber in zwei Hälften fotografieren."],
];

const wege: { weg: string; gut: string; link?: { href: string; label: string } }[] = [
  { weg: "In Excel abtippen", gut: "Bei zwei, drei Zetteln im Monat reicht das. Jede Zeit gibst du von Hand ein.", link: { href: "/stundenzettel-excel-vorlage", label: "Kostenlose Excel-Vorlage" } },
  { weg: "Zettel fotografieren", gut: "Deine Leute schreiben weiter auf Papier. Du prüfst, statt abzutippen." },
  { weg: "Gleich am Handy eintragen", gut: "Es gibt keinen Zettel mehr. Jeder trägt seine Zeiten selbst ein, auch ohne Netz auf der Baustelle.", link: { href: "/firma", label: "So geht es mit Stundly" } },
];

const faq = [
  {
    q: "Wird auch Handschrift erkannt?",
    a: "Ja, die Texterkennung liest auch handgeschriebene Zettel. Fehlerfrei ist sie nicht, vor allem bei undeutlicher Schrift. Deshalb siehst du jede Zeile vor dem Speichern und kannst sie korrigieren.",
  },
  {
    q: "Was wird ausgelesen und was nicht?",
    a: "Ausgelesen werden Namen, Tage, Beginn, Ende, Pause, Urlaub und Krank. Baustelle, Tätigkeit und Material werden nicht übernommen. Hochladen kannst du Fotos, keine PDF-Dateien.",
  },
  {
    q: "Brauchen meine Leute dafür ein Handy oder eine App?",
    a: "Nein, sie können weiter auf Papier schreiben. Du legst jeden Mitarbeiter einmal mit Name und E-Mail-Adresse an, damit die Stunden richtig zugeordnet werden. Wer möchte, kann sich später anmelden und selbst eintragen.",
  },
  {
    q: "Kann ich den Papierzettel danach wegwerfen?",
    a: "Heb ihn auf. Stundly speichert nur die Zeiten, nicht das Foto. Aufzeichnungen nach § 16 Abs. 2 ArbZG und § 17 Abs. 1 MiLoG müssen mindestens zwei Jahre aufbewahrt werden. Ob für deine Lohnunterlagen längere Fristen gelten, sagt dir dein Steuerbüro.",
  },
  {
    q: "Wohin geht das Foto?",
    a: "Zur Texterkennung an den Anbieter Anthropic in den USA, und erst, nachdem du das als Arbeitgeber bestätigt hast. Dort wird es in der Regel innerhalb von 30 Tagen gelöscht. Die ausgelesenen Zeiten liegen danach auf Servern in Frankfurt. Einzelheiten stehen in der Datenschutzerklärung.",
  },
  {
    q: "Sehen die Mitarbeiter, was ich eintrage?",
    a: "Ja. Jede übernommene Zeile wird protokolliert und ist für den Mitarbeiter sichtbar. Gibt es an dem Tag schon einen Eintrag, wird er durch den geprüften Wert ersetzt.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

const h2: React.CSSProperties = { fontSize: 22, fontWeight: 600, marginBottom: 14 };
const muted: React.CSSProperties = { fontSize: 14, color: "var(--muted)", lineHeight: 1.7 };

export default function StundenzettelDigitalisierenPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <SiteNav registerHref={REGISTER_HREF} />

      <section style={{ padding: "24px 16px 8px", maxWidth: 760, margin: "0 auto" }}>
        <h1 style={{ fontSize: "clamp(26px, 5vw, 40px)", fontWeight: 600, lineHeight: 1.15, marginBottom: 14 }}>
          Stundenzettel digitalisieren
        </h1>
        <p style={{ fontSize: 16, color: "var(--muted)", lineHeight: 1.7, margin: "0 0 20px" }}>
          Deine Leute schreiben ihre Stunden auf Papier und du tippst sie am Monatsende ab? Mach stattdessen
          ein Foto. Hier siehst du an einem Beispielzettel, wie daraus eine Tabelle wird.
        </p>
      </section>

      <section style={{ padding: "0 16px 32px", maxWidth: 760, margin: "0 auto" }}>
        <FotoTab embedded />
      </section>

      <section style={{ padding: "24px 16px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={h2}>So läuft es mit deinen Zetteln</h2>
        <ol style={{ display: "grid", gap: 12, listStyle: "none", padding: 0, margin: 0 }}>
          {steps.map((s, i) => (
            <li key={s.title} className="card" style={{ padding: "16px 20px" }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{i + 1}. {s.title}</h3>
              <p style={muted}>{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section style={{ padding: "24px 16px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={h2}>Damit der Zettel gut lesbar ist</h2>
        <div className="card" style={{ padding: "18px 20px", display: "grid", gap: 14 }}>
          {tipps.map(([titel, text]) => (
            <p key={titel} style={muted}><strong style={{ color: "var(--text)" }}>{titel}.</strong> {text}</p>
          ))}
          <p style={muted}>
            Noch keinen guten Zettel? <Link href="/stundenzettel-vorlage" style={{ color: "var(--accent2)" }}>Stundenzettel-Vorlage als PDF</Link> mit
            Spalten für Beginn, Ende und Pause.
          </p>
        </div>
      </section>

      <section style={{ padding: "24px 16px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={h2}>Drei Wege weg vom Papier</h2>
        <div className="card" style={{ padding: "4px 20px" }}>
          {wege.map((w, i) => (
            <div key={w.weg} style={{ padding: "14px 0", borderTop: i ? "1px solid var(--border)" : undefined }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{w.weg}</h3>
              <p style={muted}>
                {w.gut}{w.link && <> <Link href={w.link.href} style={{ color: "var(--accent2)" }}>{w.link.label}</Link></>}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: "24px 16px 32px", maxWidth: 760, margin: "0 auto" }}>
        <h2 style={h2}>Häufige Fragen</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {faq.map((f) => (
            <div key={f.q} className="card" style={{ padding: "16px 20px" }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{f.q}</h3>
              <p style={muted}>{f.a}</p>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 14, lineHeight: 1.6 }}>
          Hinweis: Allgemeine Informationen, keine Rechtsberatung.{" "}
          <Link href="/datenschutz" style={{ color: "var(--accent2)" }}>Datenschutzerklärung</Link>
        </p>
      </section>

      <section style={{ padding: "16px 16px 80px", maxWidth: 760, margin: "0 auto" }}>
        <div className="card" style={{ padding: "28px 24px", background: "color-mix(in srgb, var(--accent) 8%, var(--surface))" }}>
          <h2 style={{ ...h2, marginBottom: 10 }}>Nie wieder Stunden abtippen</h2>
          <p style={{ ...muted, marginBottom: 20 }}>
            Betrieb anlegen, Mitarbeiter hinzufügen, ersten Zettel fotografieren. Bis {BETA_END_DATE_LABEL} kostenlos, ohne Kreditkarte.
          </p>
          <Link href={REGISTER_HREF} className="btn btn-primary" style={{ fontSize: 16, padding: "12px 28px", display: "inline-block" }}>
            Kostenlos starten
          </Link>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
