import type { Metadata } from "next";
import { Abschnitt, Punkte, ToolPage } from "@/components/marketing/ToolPage";
import { STUNDLY, VergleichTabelle, type VergleichZeile } from "@/components/marketing/Vergleich";

export const metadata: Metadata = {
  title: "Stundly oder Crewmeister? Vergleich für Handwerker",
  description:
    "Crewmeister und Stundly im Vergleich: Preis, GPS, Projekte, Notdienst, Papierzettel und Export. Mit klarer Empfehlung, wann Crewmeister besser passt.",
  keywords: ["Crewmeister Alternative", "Stundly Crewmeister Vergleich", "Crewmeister Preise", "Zeiterfassung Handwerk Vergleich"],
  alternates: { canonical: "/vergleich/crewmeister" },
  openGraph: {
    title: "Stundly oder Crewmeister?",
    description: "Vergleich für Handwerksbetriebe, mit Angaben von der Website des Anbieters.",
    type: "website",
  },
};

const zeilen: VergleichZeile[] = [
  { thema: "Preis", stundly: STUNDLY.preis, andere: "Ab 1,50 € (Go), 2 € (Easy) und 3 € (Pro) pro Nutzer und Monat bei jährlicher Zahlung, zuzüglich MwSt. Der Preis hängt von der Mitarbeiterzahl ab." },
  { thema: "Testphase", stundly: STUNDLY.test, andere: "14 Tage, endet automatisch" },
  { thema: "App", stundly: STUNDLY.apps, andere: "iOS und Android, dazu Terminal am Tablet oder PC" },
  { thema: "Ohne Internet", stundly: STUNDLY.offline, andere: "Ja, wird später synchronisiert" },
  { thema: "GPS-Standort", stundly: STUNDLY.gps, andere: "Ja, optional" },
  { thema: "Zeiten pro Projekt", stundly: STUNDLY.projekte, andere: "Ja" },
  { thema: "Urlaub", stundly: STUNDLY.urlaub, andere: "Ja, ab dem Paket Easy" },
  { thema: "Schichtplan", stundly: STUNDLY.schicht, andere: "Ja, als Zusatz ab 2 € pro Nutzer und Monat" },
  { thema: "Notdienst und Rufbereitschaft", stundly: STUNDLY.notdienst, andere: "Nicht genannt" },
  { thema: "Papierzettel per Foto einlesen", stundly: STUNDLY.foto, andere: "Nicht genannt" },
  { thema: "Export", stundly: STUNDLY.export, andere: "Excel, dazu DATEV" },
  { thema: "Server", stundly: STUNDLY.server, andere: "Deutschland" },
];

const faq = [
  {
    q: "Was ist günstiger?",
    a: "Das hängt von der Größe und vom Paket ab. Crewmeister rechnet pro Nutzer ab, Stundly nach der kostenlosen Zeit mit einem festen Betrag für bis zu zehn Mitarbeiter. Bei wenigen Leuten kann Crewmeister günstiger sein. Frag dort nach dem Preis für deine Mitarbeiterzahl.",
  },
  {
    q: "Kann ich beides ausprobieren?",
    a: "Ja. Crewmeister bietet 14 Tage zum Testen an. Stundly kannst du ohne Anmeldung in der Demo ansehen und danach kostenlos anlegen.",
  },
  {
    q: "Wer hat diesen Vergleich geschrieben?",
    a: "Wir von Stundly. Deshalb stehen die Quellen unter der Tabelle und du findest hier auch, was wir nicht können.",
  },
];

export default function VergleichCrewmeisterPage() {
  return (
    <ToolPage
      h1="Stundly oder Crewmeister?"
      intro="Crewmeister kann mehr rund um Projekte, Terminals und Schichten. Stundly ist für Betriebe, die noch auf Papier schreiben oder Notdienst fahren."
      tool={(
        <VergleichTabelle
          name="Crewmeister"
          zeilen={zeilen}
          quellen={[
            { href: "https://crewmeister.com/de/preise", label: "Preise" },
            { href: "https://crewmeister.com/de/funktionsuebersicht", label: "Funktionsübersicht" },
            { href: "https://crewmeister.com/de/zeiterfassung/mobil", label: "Mobile Zeiterfassung" },
            { href: "https://crewmeister.com/de/schichtplaner", label: "Schichtplaner" },
          ]}
        />
      )}
      faq={faq}
      cta={{ title: "Mit einem echten Zettel testen", text: "Leg deinen Betrieb an, fotografier einen Stundenzettel und schau, ob die Tabelle stimmt." }}
      links={[
        { href: "/vergleich/clockin", label: "Vergleich mit clockin" },
        { href: "/vergleich/clockodo", label: "Vergleich mit Clockodo" },
        { href: "/demo", label: "Demo ansehen" },
      ]}
    >
      <Abschnitt titel="Was passt zu dir?">
        <Punkte punkte={[
          ["Für Crewmeister spricht", "Du willst Zeiten nach Projekt auswerten, den Standort beim Stempeln sehen, ein festes Terminal aufstellen oder Schichten planen."],
          ["Für Stundly spricht", "Deine Leute sollen weiter auf Papier schreiben und du willst nicht mehr abtippen. Oder ihr habt Notdienst und wollt Einsätze und Pauschalen sauber abrechnen."],
        ]} />
      </Abschnitt>
    </ToolPage>
  );
}
