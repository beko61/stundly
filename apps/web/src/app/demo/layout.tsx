import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import { SiteFooter } from "@/components/marketing/SiteFooter";

export const metadata: Metadata = pageMeta({
  path: "/demo",
  title: "Demo",
  description: "Stundly live ausprobieren — ohne Konto, ohne Anmeldung. Sieh, wie Zeiterfassung, Lohnberechnung und Urlaubsanträge funktionieren.",
  robots: { index: true, follow: true },
});

// Demo-Monat = aktueller Monat (state.ts DEMO_MONTH) → pro Anfrage rendern, nicht zum Build-Datum einfrieren
export const dynamic = "force-dynamic";

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<SiteFooter /></>;
}
