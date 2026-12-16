import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { pageMeta } from "@/lib/marketing/pageMeta";

export const metadata: Metadata = pageMeta({
  path: "/vergleich",
  title: "Stundly im Vergleich mit anderen Zeiterfassungen",
  description: "Stundly neben Clockodo, Crewmeister und clockin: Preis, Notdienst, GPS, Export. Angaben der Anbieter von ihren eigenen Websites.",
});

const VERGLEICHE = [
  { href: "/vergleich/clockodo", name: "Clockodo" },
  { href: "/vergleich/crewmeister", name: "Crewmeister" },
  { href: "/vergleich/clockin", name: "clockin" },
];

/** Übersicht der Vergleichsseiten (vorher stand /vergleich in PUBLIC_PATHS, aber es gab keine Seite → 404). */
export default function VergleichPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <SiteNav />
      <section style={{ maxWidth: 760, margin: "0 auto", padding: "24px 16px 48px" }}>
        <h1 style={{ fontSize: "clamp(26px, 5vw, 40px)", fontWeight: 600, lineHeight: 1.15, marginBottom: 14 }}>
          Stundly im Vergleich
        </h1>
        <p style={{ fontSize: 16, color: "var(--muted)", lineHeight: 1.7, marginBottom: 24 }}>
          Wie unterscheidet sich Stundly von anderen Zeiterfassungen für Handwerksbetriebe? Jeder Vergleich nennt auch, wann der andere Anbieter besser passt.
        </p>
        <div style={{ display: "grid", gap: 12 }}>
          {VERGLEICHE.map((v) => (
            <Link key={v.href} href={v.href} className="card" style={{ padding: "16px 20px", textDecoration: "none", color: "var(--text)", fontWeight: 600 }}>
              Stundly oder {v.name}?
            </Link>
          ))}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
