import type { Metadata } from "next";
import { Abschnitt, Punkte, ToolPage, muted } from "@/components/marketing/ToolPage";
import { ArbeitszeitRechner } from "@/components/tools/ArbeitszeitRechner";

export const metadata: Metadata = {
  title: "Arbeitszeitrechner mit Pause – Tag und Woche",
  description:
    "Beginn, Ende und Pause eintragen: Arbeitszeit pro Tag und Woche, auch als Dezimalzahl. Mit Hinweis auf fehlende Pausen und zu kurze Ruhezeit. Kostenlos.",
  keywords: [
    "Arbeitszeitrechner", "Arbeitszeit berechnen", "Arbeitszeitrechner mit Pause", "Arbeitsstunden berechnen",
    "Stundenrechner", "Arbeitszeit in Dezimal umrechnen", "Wochenarbeitszeit berechnen",
  ],
  alternates: { canonical: "/arbeitszeitrechner" },
  openGraph: {
    title: "Arbeitszeitrechner mit Pause",
    description: "Arbeitszeit pro Tag und Woche, auch als Dezimalzahl.",
    type: "website",
  },
};

const DEZIMAL = [[5, "0,08"], [10, "0,17"], [15, "0,25"], [20, "0,33"], [30, "0,50"], [40, "0,67"], [45, "0,75"], [50, "0,83"]] as const;

const faq = [
  {
    q: "Wie rechne ich meine Arbeitszeit aus?",
    a: "Ende minus Beginn minus Pause. Beispiel: von 7:00 bis 16:00 Uhr sind es 9 Stunden. Mit 30 Minuten Pause bleiben 8 Stunden 30 Minuten, als Dezimalzahl 8,5.",
  },
  {
    q: "Wie viel Pause ist vorgeschrieben?",
    a: "Bei mehr als sechs bis zu neun Stunden Arbeit mindestens 30 Minuten, bei mehr als neun Stunden mindestens 45 Minuten (§ 4 ArbZG). Für Jugendliche gelten eigene Regeln.",
  },
  {
    q: "Wie lange darf ich am Tag arbeiten?",
    a: "Acht Stunden pro Werktag. Bis zu zehn Stunden sind möglich, wenn die zusätzlichen Stunden später ausgeglichen werden, sodass der Durchschnitt wieder bei acht liegt (§ 3 ArbZG). Nach Feierabend müssen elf Stunden Ruhe folgen (§ 5 Abs. 1 ArbZG). In einigen Branchen gibt es Ausnahmen.",
  },
  {
    q: "Geht das auch mit Nachtschicht?",
    a: "Ja. Liegt das Ende vor dem Beginn, zum Beispiel 22:00 bis 6:00 Uhr, rechnet der Rechner über Mitternacht.",
  },
];

export default function ArbeitszeitrechnerPage() {
  return (
    <ToolPage
      h1="Arbeitszeitrechner mit Pause"
      intro="Trag Beginn, Ende und Pause ein. Du siehst deine Stunden pro Tag und für die ganze Woche, und ob eine Pause fehlt."
      tool={<ArbeitszeitRechner />}
      faq={faq}
      registerHref="/register"
      cta={{
        title: "Zeiten eintragen statt ausrechnen",
        text: "Mit Stundly trägst du deine Zeiten am Handy ein. Stunden, Überstunden und der Monatszettel als PDF sind dann schon fertig.",
      }}
      links={[
        { href: "/ueberstundenrechner", label: "Überstundenrechner" },
        { href: "/zuschlagsrechner", label: "Zuschlagsrechner" },
        { href: "/arbeitszeitkonto-vorlage", label: "Arbeitszeitkonto für Excel" },
      ]}
    >
      <Abschnitt titel="Minuten in Dezimalzahlen umrechnen">
        <p style={{ ...muted, marginBottom: 12 }}>
          Für die Lohnabrechnung brauchst du Stunden oft als Dezimalzahl. Teile die Minuten durch 60: 30 Minuten sind 0,5 Stunden und nicht 0,3.
        </p>
        <div className="card" style={{ padding: "14px 20px", display: "grid", gap: "8px 20px", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", fontSize: 14 }}>
          {DEZIMAL.map(([min, dez]) => <span key={min}>{min} min = <strong>{dez}</strong></span>)}
        </div>
      </Abschnitt>
      <Abschnitt titel="Was zählt als Arbeitszeit?">
        <Punkte punkte={[
          ["Pausen zählen nicht", "Arbeitszeit ist die Zeit von Beginn bis Ende der Arbeit ohne die Ruhepausen (§ 2 Abs. 1 ArbZG)."],
          ["Pausen teilen", "Eine Pause darf geteilt werden, jeder Teil muss mindestens 15 Minuten lang sein (§ 4 ArbZG)."],
          ["Nicht länger als sechs Stunden am Stück", "Spätestens dann muss eine Pause kommen (§ 4 ArbZG)."],
        ]} />
      </Abschnitt>
    </ToolPage>
  );
}
