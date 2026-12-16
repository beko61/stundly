import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import Link from "next/link";
import { BETA_END_DATE_LABEL } from "@/lib/beta";
import { betaPriceLine } from "@/lib/pricing";
import { isReferralCode } from "@/lib/marketing/referral";

import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { FotoTabelleMock } from "@/components/marketing/FotoTabelleMock";
import { LineIcon, type LineIconName } from "@/components/marketing/LineIcon";
export const metadata: Metadata = pageMeta({
  path: "/firma",
  title: "Für Betriebe — Stundenzettel fotografieren",
  description: "Papier-Stundenzettel fotografieren, Tabelle prüfen, Lohn-Vorbereitung ans Lohnbüro schicken. Zeiterfassung für Handwerksbetriebe.",
  ogTitle: "Stundly für Betriebe",
  ogDescription: "Stundenzettel fotografieren, prüfen, ans Lohnbüro schicken.",
});

const steps = [
  { n: "1", title: "Zettel fotografieren", desc: "Wochenliste oder Stundenzettel, auch mit mehreren Namen. Die KI liest Namen, Tage, Zeiten, Urlaub und Krank." },
  { n: "2", title: "Tabelle prüfen", desc: "Unklare Namen sind rot markiert. Nicht lesbare Zeiten trägst du nach, dann speicherst du für alle. Ohne dich wird nichts übernommen." },
  { n: "3", title: "Ans Lohnbüro schicken", desc: "Soll, Ist, Überstunden, Urlaub, Krank und Notdienst-Pauschalen pro Mitarbeiter — als CSV und PDF, auf Wunsch automatisch am 5." },
];

const features: { icon: LineIconName; title: string; desc: React.ReactNode }[] = [
  { icon: "phone", title: "Später direkt am Handy", desc: "Deine Leute können Zeiten, Urlaub, Krank und Notdienste auch selbst eintragen — auch ohne Netz auf der Baustelle." },
  { icon: "siren", title: "Notdienst-Zentrale", desc: "Rufbereitschaft planen (auch reihum automatisch), alle Einsätze mit Fotos, Unterschrift und PDF-Bericht, Bezahlt-Status, CSV für die Rechnung." },
  { icon: "pencil", title: "Korrekturen nur mit Grund", desc: "Du kannst Zeiten korrigieren — der Mitarbeiter sieht Vorher, Nachher und deinen Grund. Das schafft Vertrauen statt Streit." },
  { icon: "lock", title: "Monat freigeben", desc: "Mitarbeiter reichen ihren Monat ein, Stundly markiert lange Tage, fehlende Pausen und fehlende Tage, du gibst frei. Danach ist er gesperrt — wichtig für Lohn und Betriebsprüfung." },
  { icon: "file", title: "Verträge im Griff", desc: "Wochenstunden, Urlaubsanspruch und Beschäftigungsbeginn legst du fest — Soll und Urlaubskonto rechnen sich daraus." },
  { icon: "mail", title: "Montags-Überblick", desc: "Jeden Montag eine kurze Mail: Team-Stunden, wer Rufbereitschaft hat, was zu erledigen ist." },
  { icon: "shield", title: "Kein GPS, keine Überwachung", desc: <>Stundly erfasst Zeiten, nicht Standorte. Server in Frankfurt (EU), <Link href="/avv" style={{ color: "var(--accent2)" }}>AVV</Link> auf Anfrage.</> },
];

export default async function FirmaPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  // as=company: nach der Registrierung direkt zur Firmen-Einrichtung (Auswahl-Schritt entfällt)
  const registerHref = isReferralCode(ref) ? `/register?ref=${ref}&as=company` : "/register?as=company";

  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <SiteNav registerHref={registerHref} />

      <section style={{ padding: "40px 24px 24px", maxWidth: 860, margin: "0 auto" }}>
        {ref && (
          <div style={{
            display: "inline-block", background: "color-mix(in srgb, var(--green) 12%, transparent)",
            border: "1px solid color-mix(in srgb, var(--green) 30%, transparent)", borderRadius: 10, padding: "6px 14px",
            marginBottom: 20, fontSize: 12, fontWeight: 600, color: "var(--green)",
          }}>
            Einer deiner Mitarbeiter nutzt Stundly schon
          </div>
        )}
        <h1 style={{ fontSize: "clamp(28px, 5vw, 44px)", fontWeight: 600, lineHeight: 1.15, marginBottom: 18 }}>
          Stundenzettel fotografieren.<br />
          Monats{"­"}tabelle fertig.
        </h1>
        <p style={{ fontSize: 18, color: "var(--muted)", lineHeight: 1.7, maxWidth: 620, margin: "0 0 28px" }}>
          Deine Leute schreiben auf Papier? Kein Problem: Foto machen, kurz prüfen,
          ans Lohnbüro schicken.
        </p>
        <Link href={registerHref} className="btn btn-cta" style={{ fontSize: 16, padding: "12px 26px" }}>Betrieb kostenlos anlegen</Link>
        <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 12 }}>Bis {BETA_END_DATE_LABEL} kostenlos · keine Kreditkarte</p>
      </section>

      <section style={{ padding: "16px 24px 24px", maxWidth: 900, margin: "0 auto" }}>
        <FotoTabelleMock />
        <Link href="/demo?tab=foto" style={{ display: "inline-block", marginTop: 16, padding: "8px 0", fontSize: 14, color: "var(--accent2)", fontWeight: 600 }}>
          Beispiel selbst ausprobieren
        </Link>
        <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 12, lineHeight: 1.6 }}>
          Beispiel mit erfundenen Daten. Das Foto wird zur Texterkennung an Anthropic (USA) übertragen, erst nach deiner Bestätigung.
        </p>
      </section>

      <section style={{ padding: "32px 24px", maxWidth: 900, margin: "0 auto" }}>
        <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          {steps.map((s) => (
            <div key={s.n} className="card" style={{ padding: 20 }}>
              <div style={{ width: 30, height: 30, borderRadius: 10, background: "var(--accent)", color: "var(--on-accent)", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>{s.n}</div>
              <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{s.title}</h2>
              <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: "24px 24px 48px", maxWidth: 1100, margin: "0 auto" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 28 }}>Was dein Büro davon hat</h2>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
          {features.map((f) => (
            <div key={f.title} className="card" style={{ padding: 20 }}>
              <div style={{ marginBottom: 12 }}><LineIcon name={f.icon} /></div>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{f.title}</h3>
              <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: "16px 24px 80px", maxWidth: 700, margin: "0 auto" }}>
        <div className="card" style={{ padding: "32px 24px" }}>
          <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 10 }}>In 2 Minuten eingerichtet</h2>
          <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6, marginBottom: 22 }}>
            Betrieb anlegen, Mitarbeiter hinzufügen, fertig. Wer Stundly schon privat nutzt, behält seine Einträge.
            Bis {BETA_END_DATE_LABEL} kostenlos. {betaPriceLine("team")}.
          </p>
          <Link href={registerHref} className="btn btn-primary" style={{ fontSize: 16, padding: "12px 28px", display: "inline-block" }}>Jetzt starten</Link>
          <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)" }}>
            <Link href="/pricing" style={{ color: "var(--accent2)" }}>Preise</Link>{" · "}
            <Link href="/notdienst-verwaltung" style={{ color: "var(--accent2)" }}>Notdienst-Details</Link>{" · "}
            <Link href="/stundenzettel-genehmigen" style={{ color: "var(--accent2)" }}>Stundenzettel genehmigen</Link>{" · "}
            <Link href="/stundenzettel-digitalisieren" style={{ color: "var(--accent2)" }}>Stundenzettel digitalisieren</Link>{" · "}
            <Link href="/kontakt" style={{ color: "var(--accent2)" }}>Fragen? Kontakt</Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
