import type { Metadata } from "next";
import Link from "next/link";
import { Abschnitt, Punkte, ToolPage } from "@/components/marketing/ToolPage";
import { NotdienstplanForm } from "@/components/tools/NotdienstplanForm";

export const metadata: Metadata = {
  title: "Notdienstplan-Vorlage – kostenlos als Excel und PDF",
  description:
    "Namen eintragen, Wochen reihum verteilen, Feiertage deines Bundeslands sehen, einzelne Wochen tauschen. Notdienstplan als Excel oder PDF, ohne Anmeldung.",
  keywords: [
    "Notdienstplan Vorlage", "Notdienstplan Excel", "Bereitschaftsplan Vorlage", "Rufbereitschaft Plan Excel",
    "Bereitschaftsplan Excel kostenlos", "Notdienstplan Handwerk", "Notdienstplan 2027",
  ],
  alternates: { canonical: "/notdienstplan-vorlage" },
  openGraph: {
    title: "Notdienstplan-Vorlage als Excel und PDF",
    description: "Namen eintragen, Wochen werden reihum verteilt, Feiertage sind markiert.",
    type: "website",
  },
};

const faq = [
  {
    q: "Wie verteile ich Feiertage gerecht?",
    a: "Unter dem Plan steht, wie viele Wochen und wie viele Feiertage jeder hat. Hat einer zu viele, tauschst du einzelne Wochen im Plan. In der Excel-Datei zählt das Blatt „Verteilung“ nach jedem Tausch neu.",
  },
  {
    q: "Kann die Notdienstwoche auch freitags wechseln?",
    a: "Ja. Wähle als ersten Tag einfach einen Freitag. Jede Woche im Plan dauert sieben Tage ab diesem Wochentag. Die Kalenderwoche richtet sich nach dem ersten Tag.",
  },
  {
    q: "Welche Ruhezeit gilt nach einem Einsatz in der Nacht?",
    a: "Nach der Arbeit müssen mindestens elf Stunden Ruhezeit ohne Unterbrechung liegen (§ 5 Abs. 1 ArbZG). Ein Tarifvertrag kann für Rufbereitschaft andere Regeln zulassen, wenn es dafür einen Zeitausgleich gibt (§ 7 Abs. 2 Nr. 1 ArbZG). Schau deshalb in deinen Tarifvertrag.",
  },
  {
    q: "Werden meine Daten gespeichert?",
    a: "Nein. Der Plan entsteht in deinem Browser. Die Namen werden nicht an uns geschickt. Wenn du die Seite schließt, sind die Eingaben weg, also lade die Datei vorher herunter.",
  },
];

export default function NotdienstplanVorlagePage() {
  return (
    <ToolPage
      h1="Notdienstplan-Vorlage für Excel und PDF"
      intro="Trag die Namen ein und der Plan verteilt die Wochen reihum. Feiertage sind markiert, einzelne Wochen tauschst du mit einem Tipp."
      tool={<NotdienstplanForm />}
      faq={faq}
      cta={{
        title: "Den Plan nicht mehr herumschicken",
        text: "In Stundly teilst du die Wochen reihum ein, jeder sieht seine am Handy. Einsätze kommen mit Zeiten, Fotos und Unterschrift zurück.",
      }}
      links={[
        { href: "/notdienst-verwaltung", label: "Notdienst verwalten" },
        { href: "/rufbereitschaft-verguetung", label: "Rufbereitschaft: Vergütung" },
        { href: "/notdienstpauschale-rechner", label: "Notdienstpauschale berechnen" },
      ]}
    >
      <Abschnitt titel="Das steht in der Excel-Datei">
        <Punkte punkte={[
          ["Blatt „Notdienstplan“", "Kalenderwoche, Zeitraum, Name und Feiertage. Für Vertretung, Telefonnummer und Bemerkung sind Spalten frei."],
          ["Blatt „Verteilung“", "Wochen und Feiertage pro Person, mit Formeln. Überschreibst du im Plan einen Namen, stimmt die Zählung trotzdem."],
          ["PDF zum Aushängen", "Derselbe Plan auf A4. Ein halbes Jahr passt auf eine Seite."],
        ]} />
      </Abschnitt>
      <Abschnitt titel="Auch als Rufbereitschaftsplan">
        <Punkte punkte={[
          ["Gleicher Aufbau", "Ob es bei euch Notdienst, Bereitschaft oder Rufbereitschaft heißt: Eine Person ist eine Woche lang dran, danach kommt die nächste."],
          ["Was die Woche bringt", <>Pauschale und Einsätze rechnest du im <Link href="/rufbereitschaft-verguetung" style={{ color: "var(--accent2)" }}>Rechner für die Rufbereitschaft</Link> durch.</>],
        ]} />
      </Abschnitt>
      <Abschnitt titel="Bevor du den Plan aushängst">
        <Punkte punkte={[
          ["Urlaub abgleichen", <>Leg die <Link href="/urlaubsantrag-vorlage" style={{ color: "var(--accent2)" }}>Urlaubsanträge</Link> daneben und tausch Wochen, in denen jemand weg ist.</>],
          ["Wechsel festlegen", "Schreib dazu, um wie viel Uhr das Notdienst-Telefon übergeben wird."],
          ["Vertretung eintragen", "Wird jemand krank, muss schnell klar sein, wer einspringt."],
          ["Bezahlung klären", "Ob es eine Pauschale, Stundenlohn oder beides gibt, gehört in den Vertrag und nicht in den Plan."],
        ]} />
      </Abschnitt>
    </ToolPage>
  );
}
