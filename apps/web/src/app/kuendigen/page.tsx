import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { KuendigungForm } from "./KuendigungForm";

export const metadata: Metadata = pageMeta({
  path: "/kuendigen",
  title: "Verträge hier kündigen",
  description: "Kündige dein Stundly-Abo (Plus, Team oder Unternehmen) direkt online, ohne Anmeldung. Du bekommst sofort eine Bestätigung.",
});

/** Bestätigungsseite der Kündigungsschaltfläche (§ 312k BGB) — ohne Login erreichbar (middleware PUBLIC_PATHS). */
export default function KuendigenPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh", color: "var(--text)" }}>
      <div className="no-print"><SiteNav /></div>
      <section style={{ maxWidth: 600, margin: "0 auto", padding: "32px 16px 60px" }}>
        <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 8 }}>Vertrag kündigen</h1>
        <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
          Hier kündigst du dein Stundly-Abo. Eine Anmeldung ist nicht nötig. Nach dem Absenden siehst du
          deine Kündigung mit Datum und Uhrzeit und bekommst eine Bestätigung per E-Mail.
          Für Basic und die kostenlose Testzeit musst du nichts kündigen.
        </p>
        <KuendigungForm />
      </section>
      <div className="no-print"><SiteFooter /></div>
    </div>
  );
}
