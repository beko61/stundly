import type { Metadata } from "next";
import { Abschnitt, Punkte, ToolPage } from "@/components/marketing/ToolPage";
import { UrlaubsantragForm } from "@/components/tools/UrlaubsantragForm";

export const metadata: Metadata = {
  title: "Urlaubsantrag-Vorlage – als PDF ausfüllen und drucken",
  description:
    "Urlaubsantrag online ausfüllen: Die Urlaubstage werden ohne Wochenenden und Feiertage gezählt. Als PDF mit Feld für die Genehmigung, auch leer zum Ausdrucken.",
  keywords: [
    "Urlaubsantrag Vorlage", "Urlaubsantrag PDF", "Urlaubsantrag kostenlos", "Urlaubsantrag Formular",
    "Urlaubsantrag zum Ausdrucken", "Urlaubstage berechnen", "Urlaubsschein Vorlage",
  ],
  alternates: { canonical: "/urlaubsantrag-vorlage" },
  openGraph: {
    title: "Urlaubsantrag-Vorlage als PDF",
    description: "Ausfüllen, Urlaubstage zählen lassen, als PDF drucken.",
    type: "website",
  },
};

const faq = [
  {
    q: "Wie viel Urlaub steht mir mindestens zu?",
    a: "Das Gesetz nennt 24 Werktage im Jahr (§ 3 BUrlG). Es geht dabei von sechs Werktagen pro Woche aus, also von vier Wochen. Bei fünf Arbeitstagen pro Woche sind das 20 Tage. Vertrag oder Tarifvertrag geben oft mehr.",
  },
  {
    q: "Darf der Chef den Urlaub ablehnen?",
    a: "Deine Wünsche müssen berücksichtigt werden. Ablehnen darf der Arbeitgeber, wenn dringende betriebliche Gründe dagegensprechen oder Kollegen aus sozialen Gründen Vorrang haben (§ 7 Abs. 1 BUrlG).",
  },
  {
    q: "Wie lang darf der Urlaub am Stück sein?",
    a: "Grundsätzlich wird Urlaub zusammenhängend gegeben. Muss er geteilt werden und stehen dir mehr als zwölf Werktage zu, muss ein Teil mindestens zwölf Werktage hintereinander dauern (§ 7 Abs. 2 BUrlG).",
  },
  {
    q: "Verfällt mein Resturlaub?",
    a: "Urlaub soll im laufenden Jahr genommen werden. Wird er aus dringenden Gründen übertragen, muss er in den ersten drei Monaten des nächsten Jahres genommen werden (§ 7 Abs. 3 BUrlG). Der gesetzliche Urlaub verfällt in der Regel aber nur, wenn der Arbeitgeber dich vorher klar und rechtzeitig darauf hingewiesen hat (BAG, Urteil vom 19. Februar 2019, 9 AZR 423/16).",
  },
  {
    q: "Was passiert mit meinen Eingaben?",
    a: "Sie bleiben auf deinem Gerät. Das PDF entsteht in deinem Browser, an uns wird nichts geschickt.",
  },
];

export default function UrlaubsantragVorlagePage() {
  return (
    <ToolPage
      h1="Urlaubsantrag-Vorlage als PDF"
      intro="Zeitraum eintragen, Urlaubstage zählen lassen, ausdrucken und abgeben. Wochenenden und, wenn du dein Bundesland wählst, auch Feiertage sind schon abgezogen."
      tool={<UrlaubsantragForm />}
      faq={faq}
      registerHref="/register"
      cta={{
        title: "Urlaub am Handy beantragen",
        text: "In Stundly schickst du den Antrag ab, dein Chef entscheidet, und dein Resturlaub stimmt ohne Nachzählen.",
      }}
      links={[
        { href: "/stundenzettel-vorlage", label: "Stundenzettel-Vorlage" },
        { href: "/notdienstplan-vorlage", label: "Notdienstplan-Vorlage" },
        { href: "/firma", label: "Stundly für Betriebe" },
      ]}
    >
      <Abschnitt titel="Das steht auf dem Antrag">
        <Punkte punkte={[
          ["Wer und wann", "Name, Personal-Nr., erster und letzter Urlaubstag, Anzahl der Arbeitstage und die Vertretung."],
          ["Welche Art", "Erholungsurlaub, Sonderurlaub, unbezahlter Urlaub oder Freizeitausgleich für Überstunden zum Ankreuzen."],
          ["Die Entscheidung", "Genehmigt, nicht genehmigt oder geändert, mit Platz für den Grund, den Resturlaub und die Unterschrift."],
        ]} />
      </Abschnitt>
      <Abschnitt titel="So werden die Tage gezählt">
        <Punkte punkte={[
          ["Beispiel", "Vom 21. Dezember 2026 bis 3. Januar 2027 sind es 14 Tage im Kalender. Bei fünf Arbeitstagen pro Woche brauchst du in Niedersachsen 8 Urlaubstage, denn der 25. Dezember und der 1. Januar fallen auf einen Freitag."],
          ["Heiligabend und Silvester", "Beide Tage sind keine gesetzlichen Feiertage und werden mitgezählt. Viele Betriebe regeln das anders. Frag nach, bevor du den Antrag abgibst."],
          ["Feste freie Tage", "Arbeitest du Teilzeit an bestimmten Tagen, zähl nur die Tage, an denen du sonst arbeiten würdest. Nimm dafür das leere Formular."],
        ]} />
      </Abschnitt>
    </ToolPage>
  );
}
