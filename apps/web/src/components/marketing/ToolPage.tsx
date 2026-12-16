import type React from "react";
import Link from "next/link";
import { SiteNav } from "./SiteNav";
import { SiteFooter } from "./SiteFooter";
import { BETA_END_DATE_LABEL } from "@/lib/beta";

/** Gerüst der öffentlichen Vorlagen- und Rechner-Seiten: Titel, Werkzeug, Inhalt, FAQ (mit JSON-LD), ein Aufruf. */
export interface ToolPageProps {
  h1: string;
  intro: string;
  tool: React.ReactNode;
  children: React.ReactNode;
  faq: { q: string; a: string }[];
  cta: { title: string; text: string };
  registerHref?: string;
  links: { href: string; label: string }[];
}

export const muted: React.CSSProperties = { fontSize: 14, color: "var(--muted)", lineHeight: 1.7 };
const h2: React.CSSProperties = { fontSize: 22, fontWeight: 600, marginBottom: 14 };
const breite: React.CSSProperties = { maxWidth: 760, margin: "0 auto" };

export function Abschnitt({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <section style={{ ...breite, padding: "24px 16px" }}>
      <h2 style={h2}>{titel}</h2>
      {children}
    </section>
  );
}

/** Karte mit "Stichwort. Erklärung"-Absätzen */
export function Punkte({ punkte }: { punkte: [string, React.ReactNode][] }) {
  return (
    <div className="card" style={{ padding: "18px 20px", display: "grid", gap: 14 }}>
      {punkte.map(([titel, text]) => (
        <p key={titel} style={muted}><strong style={{ color: "var(--text)" }}>{titel}.</strong> {text}</p>
      ))}
    </div>
  );
}

export function ToolPage({ h1, intro, tool, children, faq, cta, registerHref = "/register?as=company", links }: ToolPageProps) {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <SiteNav registerHref={registerHref} />

      <section style={{ ...breite, padding: "24px 16px 8px" }}>
        <h1 style={{ fontSize: "clamp(26px, 5vw, 40px)", fontWeight: 600, lineHeight: 1.15, marginBottom: 14, overflowWrap: "anywhere" }}>{h1}</h1>
        <p style={{ fontSize: 16, color: "var(--muted)", lineHeight: 1.7, margin: "0 0 20px" }}>{intro}</p>
      </section>
      <section style={{ ...breite, padding: "0 16px 32px" }}>{tool}</section>

      {children}

      <section style={{ ...breite, padding: "24px 16px 32px" }}>
        <h2 style={h2}>Häufige Fragen</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {faq.map((f) => (
            <div key={f.q} className="card" style={{ padding: "16px 20px" }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{f.q}</h3>
              <p style={muted}>{f.a}</p>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 14, lineHeight: 1.6 }}>
          Hinweis: Allgemeine Informationen, keine Rechtsberatung.
        </p>
      </section>

      <section style={{ ...breite, padding: "16px 16px 80px" }}>
        <div className="card" style={{ padding: "28px 24px", background: "color-mix(in srgb, var(--accent) 8%, var(--surface))" }}>
          <h2 style={{ ...h2, marginBottom: 10 }}>{cta.title}</h2>
          <p style={{ ...muted, marginBottom: 20 }}>{cta.text} Bis {BETA_END_DATE_LABEL} kostenlos, ohne Kreditkarte.</p>
          <Link href={registerHref} className="btn btn-primary" style={{ fontSize: 16, padding: "12px 28px", display: "inline-block" }}>
            Kostenlos starten
          </Link>
        </div>
        <p style={{ ...muted, marginTop: 18 }}>
          Passt dazu:{" "}
          {links.map((l, i) => (
            <span key={l.href}>{i > 0 && " · "}<Link href={l.href} style={{ color: "var(--accent2)" }}>{l.label}</Link></span>
          ))}
        </p>
      </section>
      <SiteFooter />
    </div>
  );
}
