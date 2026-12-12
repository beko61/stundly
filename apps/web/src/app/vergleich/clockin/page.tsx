import type { Metadata } from "next";
import { Abschnitt, Punkte, ToolPage } from "@/components/marketing/ToolPage";
import { STUNDLY, VergleichTabelle, type VergleichZeile } from "@/components/marketing/Vergleich";

export const metadata: Metadata = {
  title: "Stundly oder clockin? Vergleich für Handwerker",
  description:
    "clockin und Stundly im Vergleich: Preis, Baustellen-Doku, GPS, Notdienst, Papierzettel und DATEV. Mit klarer Empfehlung, wann clockin besser passt.",
  keywords: ["clockin Alternative", "Stundly clockin Vergleich", "clockin Preise", "Zeiterfassung Baustelle Vergleich"],
  alternates: { canonical: "/vergleich/clockin" },
  openGraph: {
    title: "Stundly oder clockin?",
    description: "Vergleich für Handwerksbetriebe, mit Angaben von der Website des Anbieters.",
    type: "website",
  },
};

const zeilen: VergleichZeile[] = [
  { thema: "Preis", stundly: STUNDLY.preis, andere: "Bei monatlicher Zahlung 4,20 € (Starter), 7,20 € (Pro) und 14,40 € (Expert) pro Nutzer und Monat, zuzüglich MwSt. Mit längerer Laufzeit günstiger. Unter 5 Nutzern kommen 10 € im Monat dazu." },
  { thema: "Testphase", stundly: STUNDLY.test, andere: "14 Tage, endet automatisch" },
  { thema: "App", stundly: STUNDLY.apps, andere: "Android und iOS, dazu Terminal mit QR-Code" },
  { thema: "Ohne Internet", stundly: STUNDLY.offline, andere: "Ja" },
  { thema: "GPS-Standort", stundly: STUNDLY.gps, andere: "Ja, ab dem Paket Pro" },
  { thema: "Projekte und Baustellen-Doku", stundly: STUNDLY.projekte, andere: "Ja, Modul ab 39 € im Monat, mit Fotos, Checklisten und Unterschrift" },
  { thema: "Urlaub", stundly: STUNDLY.urlaub, andere: "Ja, Antrag in der App" },
  { thema: "Schichtplan", stundly: STUNDLY.schicht, andere: "Ja, Modul ab 24 € im Monat" },
  { thema: "Notdienst und Rufbereitschaft", stundly: STUNDLY.notdienst, andere: "Nicht genannt" },
  { thema: "Papierzettel per Foto einlesen", stundly: STUNDLY.foto, andere: "Nicht genannt" },
  { thema: "Export", stundly: STUNDLY.export, andere: "Excel, CSV und direkt an DATEV" },
];

const faq = [
  {
    q: "Was kostet clockin für fünf Leute?",
    a: "Im Paket Starter sind es bei monatlicher Zahlung 5 mal 4,20 €, also 21 € im Monat zuzüglich MwSt. Module wie Projekte oder Schichtplanung kosten extra. Stundly kostet nach der kostenlosen Zeit einen festen Betrag für bis zu zehn Mitarbeiter.",
  },
  {
    q: "Kann Stundly Baustellen dokumentieren?",
    a: "Nur beim Notdienst: Zum Einsatz gehören Fotos, Bericht und Unterschrift. Eine Projektakte für jede Baustelle gibt es bei Stundly nicht. Dafür ist clockin die bessere Wahl.",
  },
  {
    q: "Wer hat diesen Vergleich geschrieben?",
    a: "Wir von Stundly. Deshalb stehen die Quellen unter der Tabelle und du findest hier auch, was wir nicht können.",
  },
];

export default function VergleichClockinPage() {
  return (
    <ToolPage
      h1="Stundly oder clockin?"
      intro="clockin ist stark bei Baustellen-Doku und DATEV. Stundly ist kleiner und hat zwei andere Schwerpunkte: Papierzettel per Foto einlesen und Notdienst abrechnen."
      tool={(
        <VergleichTabelle
          name="clockin"
          zeilen={zeilen}
          quellen={[
            { href: "https://www.clockin.de/preise", label: "Preise" },
            { href: "https://www.clockin.de/funktionen-von-clockin/funktionsuebersicht-clockin", label: "Funktionsübersicht" },
            { href: "https://www.clockin.de/funktionen-von-clockin/funktion-zeiterfassung", label: "Zeiterfassung" },
            { href: "https://www.clockin.de/funktionen-von-clockin/schichtplan-software", label: "Schichtplan" },
          ]}
        />
      )}
      faq={faq}
      cta={{ title: "Mit einem echten Zettel testen", text: "Leg deinen Betrieb an, fotografier einen Stundenzettel und schau, ob die Tabelle stimmt." }}
      links={[
        { href: "/vergleich/crewmeister", label: "Vergleich mit Crewmeister" },
        { href: "/vergleich/clockodo", label: "Vergleich mit Clockodo" },
        { href: "/demo", label: "Demo ansehen" },
      ]}
    >
      <Abschnitt titel="Was passt zu dir?">
        <Punkte punkte={[
          ["Für clockin spricht", "Du willst Baustellen mit Fotos und Checklisten dokumentieren, Zeiten auf Projekte buchen oder Stunden direkt an DATEV schicken."],
          ["Für Stundly spricht", "Deine Leute sollen weiter auf Papier schreiben und du willst nicht mehr abtippen. Oder ihr habt Notdienst und wollt Einsätze und Pauschalen sauber abrechnen."],
        ]} />
      </Abschnitt>
    </ToolPage>
  );
}
