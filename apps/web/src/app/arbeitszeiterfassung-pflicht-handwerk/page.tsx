import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { Abschnitt, Punkte, ToolPage, muted } from "@/components/marketing/ToolPage";
import { PflichtCheck } from "@/components/tools/PflichtCheck";

export const metadata: Metadata = {
  title: "Arbeitszeiterfassung: Was ist im Handwerk Pflicht?",
  description:
    "Was Handwerksbetriebe heute aufzeichnen müssen, ob Papier reicht und was das neue Gesetz ändern soll. Mit Schnell-Check und Links zu den Quellen.",
  keywords: [
    "Arbeitszeiterfassung Pflicht", "Arbeitszeiterfassung Handwerk", "Zeiterfassung Pflicht Kleinbetrieb",
    "Arbeitszeiterfassung Pflicht 2026", "Arbeitszeiterfassung Pflicht 2027", "elektronische Zeiterfassung Pflicht",
  ],
  alternates: { canonical: "/arbeitszeiterfassung-pflicht-handwerk" },
  openGraph: {
    title: "Arbeitszeiterfassung: Was ist im Handwerk Pflicht?",
    description: "Was heute gilt, was geplant ist und was du tun kannst.",
    type: "article",
  },
};

/** Bei jeder inhaltlichen Prüfung anpassen (Gesetzgebung läuft, siehe „Was sich ändern soll“) */
const STAND = "12. Dezember 2026";

const quellen = [
  { href: "https://www.bundesarbeitsgericht.de/entscheidung/1-abr-22-21/", label: "Bundesarbeitsgericht, Beschluss vom 13. September 2022, 1 ABR 22/21" },
  { href: "https://www.bmas.de/DE/Arbeit/Arbeitsrecht/Arbeitnehmerrechte/Regelungen-zur-Arbeitszeit/Fragen-und-Antworten/faq-arbeitszeiterfassung.html", label: "Bundesarbeitsministerium: Fragen und Antworten zur Arbeitszeiterfassung" },
  { href: "https://www.gesetze-im-internet.de/arbzg/__16.html", label: "§ 16 Arbeitszeitgesetz" },
  { href: "https://www.gesetze-im-internet.de/arbzg/__22.html", label: "§ 22 Arbeitszeitgesetz (Bußgeld)" },
  { href: "https://www.gesetze-im-internet.de/milog/__17.html", label: "§ 17 Mindestlohngesetz" },
  { href: "https://www.gesetze-im-internet.de/schwarzarbg_2004/__2a.html", label: "§ 2a Schwarzarbeitsbekämpfungsgesetz" },
  { href: "https://www.osborneclarke-arbeitsrecht.de/artikel/neues-zum-arbeitszeitgesetz-was-der-referentenentwurf-des-bmas-vom-18-juni-2026-fur-die-hr-praxis-bedeutet/", label: "Kanzlei Osborne Clarke: Zusammenfassung des Entwurfs vom 18. Juni 2026" },
];

const faq = [
  {
    q: "Gilt die Pflicht auch für kleine Betriebe?",
    a: "Das Bundesarbeitsministerium nennt in seinen Antworten keine Ausnahme für kleine Betriebe. Der Entwurf für das neue Gesetz sieht für Betriebe bis zehn Beschäftigte eine Erleichterung vor, aber nur bei der Form: Sie dürften auf Papier bleiben.",
  },
  {
    q: "Reicht ein Stundenzettel auf Papier?",
    a: "Derzeit ja. Nach Auskunft des Bundesarbeitsministeriums gibt es keine Formvorschrift, die Aufzeichnung kann auch handschriftlich sein.",
  },
  {
    q: "Dürfen meine Leute die Zeiten selbst aufschreiben?",
    a: "Ja, nach Auffassung des Bundesarbeitsministeriums darfst du das Aufschreiben an sie abgeben. Verantwortlich bleibst du. Schau die Zettel also regelmäßig durch.",
  },
  {
    q: "Droht ein Bußgeld?",
    a: "Wer Arbeitszeit über acht Stunden am Werktag nicht aufzeichnet oder die Nachweise nicht zwei Jahre aufbewahrt, riskiert bis zu 30.000 Euro (§ 22 Abs. 1 Nr. 9 und Abs. 2 ArbZG). Kontrolliert wird das von den Behörden der Länder. Sie können auch Nachbesserung verlangen.",
  },
  {
    q: "Ist Vertrauensarbeitszeit noch erlaubt?",
    a: "Ja. Mitarbeiter können Beginn und Ende weiter selbst bestimmen. Aufgezeichnet werden muss die Zeit trotzdem, und Höchstarbeitszeit und Ruhezeit gelten weiter.",
  },
];

const a: React.CSSProperties = { color: "var(--accent2)" };

export default function ArbeitszeiterfassungPflichtPage() {
  return (
    <ToolPage
      h1="Arbeitszeiterfassung: Was ist im Handwerk Pflicht?"
      intro={`Kurz gesagt: Beginn, Ende und Dauer der Arbeit musst du für jeden Mitarbeiter festhalten. Papier ist erlaubt. Stand: ${STAND}.`}
      tool={<PflichtCheck />}
      faq={faq}
      cta={{
        title: "Aufzeichnen, ohne abzutippen",
        text: "Deine Leute tragen am Handy ein oder schreiben weiter auf Papier und du fotografierst den Zettel. Stundly weist auf lange Tage und fehlende Pausen hin.",
      }}
      links={[
        { href: "/stundenzettel-vorlage", label: "Stundenzettel-Vorlage" },
        { href: "/stundenzettel-digitalisieren", label: "Stundenzettel digitalisieren" },
        { href: "/stundenzettel-genehmigen", label: "Stundenzettel genehmigen" },
      ]}
    >
      <Abschnitt titel="Was heute gilt">
        <Punkte punkte={[
          ["Die ganze Arbeitszeit zählt", "Das Bundesarbeitsgericht hat 2022 entschieden, dass Arbeitgeber Beginn und Ende der täglichen Arbeitszeit erfassen müssen. Das folgt aus § 3 Abs. 2 Nr. 1 ArbSchG und gilt schon jetzt, nicht erst mit einem neuen Gesetz."],
          ["Bau und Minijobs: sieben Tage Zeit", "Im Baugewerbe, in anderen Branchen nach § 2a SchwarzArbG wie der Gebäudereinigung und bei Minijobbern in Betrieben müssen Beginn, Ende und Dauer spätestens am siebten Tag nach der Arbeit aufgeschrieben sein (§ 17 Abs. 1 MiLoG)."],
          ["Zwei Jahre aufbewahren", "Das gilt für Aufzeichnungen nach § 16 Abs. 2 ArbZG und nach § 17 Abs. 1 MiLoG. Für Lohnunterlagen können längere Fristen gelten, frag dazu dein Steuerbüro."],
        ]} />
      </Abschnitt>

      <Abschnitt titel="Gehört mein Handwerk zum Baugewerbe?">
        <p style={muted}>
          § 2a SchwarzArbG nennt nur „im Baugewerbe“ und zählt keine einzelnen Berufe auf. Ob dein Betrieb darunter fällt,
          klärst du am besten mit deiner Handwerkskammer oder deinem Steuerbüro. Schreibst du alle Zeiten innerhalb von
          sieben Tagen auf, hältst du die Frist in beiden Fällen ein.
        </p>
      </Abschnitt>

      <Abschnitt titel="Was sich ändern soll">
        <Punkte punkte={[
          ["Der Entwurf", `Das Bundesarbeitsministerium hat am 18. Juni 2026 einen Entwurf vorgelegt. Er ist noch kein Gesetz. Bis ${STAND} haben wir keinen Beschluss gefunden.`],
          ["Elektronisch und am selben Tag", "Beginn, Ende und Dauer sollen noch am Arbeitstag elektronisch aufgezeichnet werden. Auch eine Excel-Tabelle soll reichen."],
          ["Mehr Zeit für kleine Betriebe", "Betriebe bis zehn Beschäftigte sollen dauerhaft auf Papier bleiben dürfen, Betriebe unter 50 Beschäftigten fünf Jahre lang."],
          ["Höhere Bußgelder", "Im Entwurf stehen bis zu 50.000 Euro."],
        ]} />
      </Abschnitt>

      <Abschnitt titel="So fängst du an">
        <Punkte punkte={[
          ["Ein Formular für alle", <>Zum Beispiel unsere <Link href="/stundenzettel-vorlage" style={a}>Stundenzettel-Vorlage</Link> mit Spalten für Beginn, Ende und Pause.</>],
          ["Ein fester Abgabetag", "Jeden Freitag ist besser als am Monatsende. Dann weiß jeder noch, wann Feierabend war."],
          ["Eine Person prüft", "Fehlende Pausen und Tage über zehn Stunden fallen so früh auf."],
        ]} />
      </Abschnitt>

      <Abschnitt titel="Quellen">
        <ul style={{ ...muted, paddingLeft: 20, listStyle: "disc", margin: 0, display: "grid", gap: 6, overflowWrap: "anywhere" }}>
          {quellen.map((q) => <li key={q.href}><a href={q.href} target="_blank" rel="noopener" style={a}>{q.label}</a></li>)}
        </ul>
      </Abschnitt>
    </ToolPage>
  );
}
