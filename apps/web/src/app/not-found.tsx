import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";

export const metadata: Metadata = {
  title: "Seite nicht gefunden",
  robots: { index: false, follow: true },
};

/** Unbekannte Adressen (vorher Umleitung auf /login, Denetim #32) */
export default function NotFound() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <SiteNav />
      <section style={{ maxWidth: 560, margin: "0 auto", padding: "64px 24px", textAlign: "center" }}>
        <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 12 }}>Seite nicht gefunden</h1>
        <p style={{ fontSize: 16, color: "var(--muted)", lineHeight: 1.7, marginBottom: 24 }}>
          Diese Adresse gibt es bei Stundly nicht. Vielleicht hat sich ein Tippfehler eingeschlichen.
        </p>
        <Link href="/" className="btn btn-primary" style={{ display: "inline-block", padding: "12px 28px" }}>
          Zur Startseite
        </Link>
      </section>
      <SiteFooter />
    </div>
  );
}
