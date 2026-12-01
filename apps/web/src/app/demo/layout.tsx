import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo",
  description: "Stundly live ausprobieren — ohne Konto, ohne Anmeldung. Sieh, wie Zeiterfassung, Lohnberechnung und Urlaubsanträge funktionieren.",
  robots: { index: true, follow: true },
  alternates: { canonical: "/demo" },
};

// Demo-Monat = aktueller Monat (state.ts DEMO_MONTH) → pro Anfrage rendern, nicht zum Build-Datum einfrieren
export const dynamic = "force-dynamic";

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
