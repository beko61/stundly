import type { Metadata } from "next";
import { Abschnitt, Punkte, ToolPage } from "@/components/marketing/ToolPage";
import { RapportzettelForm } from "@/components/tools/RapportzettelForm";

export const metadata: Metadata = {
  title: "Rapportzettel-Vorlage – kostenlos als PDF",
  description:
    "Rapportzettel für Handwerker: Kunde, Arbeiten, Stunden, Material und Unterschrift auf einer Seite. Online ausfüllen oder leer ausdrucken, ohne Anmeldung.",
  keywords: [
    "Rapportzettel Vorlage", "Rapportzettel PDF", "Rapportzettel kostenlos", "Regiebericht Vorlage",
    "Arbeitsbericht Handwerker Vorlage", "Rapportzettel ausfüllen", "Rapportzettel zum Ausdrucken",
  ],
  alternates: { canonical: "/rapportzettel-vorlage" },
  openGraph: {
    title: "Rapportzettel-Vorlage als PDF",
    description: "Kunde, Arbeiten, Stunden, Material und Unterschrift auf einer Seite.",
    type: "website",
  },
};

const faq = [
  {
    q: "Was gehört auf einen Rapportzettel?",
    a: "Kunde und Baustelle, Datum, was gemacht wurde, wer wie lange gearbeitet hat, welches Material verbraucht wurde und die Unterschrift des Kunden. Mit diesen Angaben kannst du später die Rechnung schreiben und Rückfragen beantworten.",
  },
  {
    q: "Warum soll der Kunde unterschreiben?",
    a: "Damit ihr beide denselben Stand habt, solange sich alle erinnern. Auf der Vorlage bestätigt der Kunde die aufgeführten Arbeiten, Stunden und Materialien. Ob damit auch die Arbeit im rechtlichen Sinn abgenommen ist, hängt vom Einzelfall ab.",
  },
  {
    q: "Ist ein Rapportzettel dasselbe wie ein Stundenzettel?",
    a: "Nein. Der Rapportzettel gehört zu einem Auftrag und geht an den Kunden. Der Stundenzettel gehört zu einem Mitarbeiter und geht in die Lohnabrechnung. Dieselben Zeiten werden deshalb oft zweimal aufgeschrieben.",
  },
  {
    q: "Was passiert mit den Kundendaten?",
    a: "Sie bleiben auf deinem Gerät. Das PDF entsteht in deinem Browser, an uns wird nichts geschickt.",
  },
];

export default function RapportzettelVorlagePage() {
  return (
    <ToolPage
      h1="Rapportzettel-Vorlage als PDF"
      intro="Füll den Zettel am Handy oder PC aus oder druck ihn leer für den Block im Auto. Alles passt auf eine A4-Seite."
      tool={<RapportzettelForm />}
      faq={faq}
      cta={{
        title: "Stunden nicht zweimal aufschreiben",
        text: "Stundly ist für die Stunden deiner Leute da: Jeder trägt am Handy ein oder du fotografierst den Zettel. Beim Notdienst gibt es den Einsatzbericht mit Fotos und Unterschrift dazu.",
      }}
      links={[
        { href: "/stundenzettel-digitalisieren", label: "Stundenzettel digitalisieren" },
        { href: "/stundenzettel-vorlage", label: "Stundenzettel-Vorlage" },
        { href: "/notdienst-verwaltung", label: "Notdienst verwalten" },
      ]}
    >
      <Abschnitt titel="So bleibt der Zettel brauchbar">
        <Punkte punkte={[
          ["Vor Ort ausfüllen", "Am Abend fehlen die Kleinteile. Schreib Material auf, sobald es verbaut ist."],
          ["Arbeiten genau benennen", "„Thermostatventil im Bad getauscht“ versteht der Kunde noch in drei Monaten. „Heizung repariert“ führt zu Rückfragen."],
          ["Zusätzliche Wünsche extra notieren", "Will der Kunde mehr als bestellt, schreib es mit Stunden und Material auf und lass es gleich unterschreiben."],
          ["Kopie dalassen", "Gib dem Kunden ein Exemplar oder schick ihm das PDF."],
        ]} />
      </Abschnitt>
      <Abschnitt titel="Beispiel">
        <Punkte punkte={[
          ["Auftrag", "Heizung wird nicht warm"],
          ["Ausgeführte Arbeiten", "Heizkörper im Wohnzimmer entlüftet, Thermostatventil im Bad getauscht, Anlage auf Druck geprüft."],
          ["Arbeitszeit", "Ein Monteur, 08:00 bis 10:30 Uhr, keine Pause, 2,50 Stunden"],
          ["Material", "1 Stück Thermostatventil DN 15"],
        ]} />
      </Abschnitt>
    </ToolPage>
  );
}
