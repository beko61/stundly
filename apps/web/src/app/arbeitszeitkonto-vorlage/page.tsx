import type { Metadata } from "next";
import { Abschnitt, Punkte, ToolPage } from "@/components/marketing/ToolPage";
import { ArbeitszeitkontoForm } from "@/components/tools/ArbeitszeitkontoForm";
import { aktuellerMonat } from "@/lib/utils/monat";

export const metadata: Metadata = {
  title: "Arbeitszeitkonto-Vorlage für Excel – kostenlos",
  description:
    "Arbeitszeitkonto als Excel: eine Zeile pro Woche, Plus- und Minusstunden laufen mit, Übertrag und Feiertage sind eingetragen. Kostenlos, ohne Anmeldung.",
  keywords: [
    "Arbeitszeitkonto Vorlage", "Arbeitszeitkonto Excel", "Überstundenkonto Excel", "Zeitkonto Vorlage",
    "Plus und Minusstunden Excel", "Stundenkonto Vorlage", "Arbeitszeitkonto 2027",
  ],
  alternates: { canonical: "/arbeitszeitkonto-vorlage" },
  openGraph: {
    title: "Arbeitszeitkonto-Vorlage für Excel",
    description: "Eine Zeile pro Woche, der Saldo rechnet mit.",
    type: "website",
  },
};

const faq = [
  {
    q: "Wie trage ich Urlaub, Krankheit und Feiertage ein?",
    a: "In die eigene Spalte, in Stunden. Bei 40 Stunden pro Woche ist ein Tag 8 Stunden. Feiertage von Montag bis Freitag stehen schon drin, wenn du ein Bundesland wählst. Warst du die ganze Woche weg, trägst du bei „Gearbeitet“ eine 0 ein.",
  },
  {
    q: "Gibt es eine Grenze für Plusstunden?",
    a: "Beim Mindestlohn ja. Nach § 2 Abs. 2 MiLoG muss das Konto schriftlich vereinbart sein, die Stunden müssen innerhalb von zwölf Monaten ausgeglichen werden, und pro Monat dürfen höchstens 50 Prozent der vereinbarten Arbeitszeit dazukommen. Liegt der Lohn höher, schau in Arbeitsvertrag und Tarifvertrag.",
  },
  {
    q: "Was ist der Unterschied zum Stundenzettel?",
    a: "Der Stundenzettel hält fest, wann du an einem Tag gearbeitet hast. Das Arbeitszeitkonto zeigt, wie viele Stunden du übers Jahr im Plus oder Minus bist. Es ersetzt den Stundenzettel nicht, weil Beginn und Ende fehlen.",
  },
  {
    q: "Läuft die Datei auch in LibreOffice oder Google Tabellen?",
    a: "Die Datei nutzt nur einfache Formeln. Wir haben sie in Microsoft Excel geprüft, in anderen Programmen nicht.",
  },
];

export default function ArbeitszeitkontoVorlagePage() {
  return (
    <ToolPage
      h1="Arbeitszeitkonto-Vorlage für Excel"
      intro="Trag pro Woche deine Stunden ein, die Datei rechnet Plus und Minus mit. Der Übertrag aus dem Vorjahr ist schon berücksichtigt."
      tool={<ArbeitszeitkontoForm stand={aktuellerMonat()} />}
      faq={faq}
      cta={{
        title: "Der Saldo ohne Tabelle",
        text: "Stundly rechnet Soll, Ist und Überstunden aus den Zeiten, die deine Leute am Handy eintragen oder die du vom Zettel fotografierst.",
      }}
      links={[
        { href: "/ueberstundenrechner", label: "Überstundenrechner" },
        { href: "/stundenzettel-excel-vorlage", label: "Stundenzettel für Excel" },
        { href: "/arbeitszeitrechner", label: "Arbeitszeitrechner" },
      ]}
    >
      <Abschnitt titel="So rechnet die Vorlage">
        <Punkte punkte={[
          ["Differenz", "Gearbeitet plus Urlaub, Krank und Feiertag minus Soll. Wochen ohne Eintrag zählen nicht."],
          ["Saldo", "Saldo der Vorwoche plus Differenz minus ausbezahlte Stunden."],
          ["Beispiel", "Du startest mit 5,5 Plusstunden und arbeitest 42,5 statt 40 Stunden. Dein Saldo steigt auf 8. In der nächsten Woche arbeitest du 38 Stunden, dann sind es noch 6."],
          ["Stunden als Dezimalzahl", "7 Stunden 30 Minuten trägst du als 7,5 ein, 45 Minuten als 0,75."],
        ]} />
      </Abschnitt>
      <Abschnitt titel="Das solltet ihr vorher vereinbaren">
        <Punkte punkte={[
          ["Obergrenze", "Wie viele Plus- und Minusstunden sind erlaubt?"],
          ["Ausgleich", "Bis wann werden Plusstunden genommen oder ausbezahlt?"],
          ["Kündigung", "Was passiert mit dem Saldo, wenn jemand den Betrieb verlässt?"],
        ]} />
      </Abschnitt>
    </ToolPage>
  );
}
