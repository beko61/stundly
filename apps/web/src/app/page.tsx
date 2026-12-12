import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { homePathForRole } from "@/lib/auth/homePath";
import { BETA_MODE } from "@/lib/beta";
import { PLAN_PRICES } from "@/lib/pricing";

import { SiteNav } from "@/components/marketing/SiteNav";
import { FotoTabelleMock } from "@/components/marketing/FotoTabelleMock";
const APP_URL = process.env["NEXT_PUBLIC_APP_URL"] ?? "https://stundly.de";

/** schema.org JSON-LD — Google'a "bu bir SaaS" der, fiyat + organisator info ile rich snippet üretir. */
export const metadata: Metadata = { alternates: { canonical: "/" } };

const SCHEMA_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Stundly",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web, iOS, Android",
  "url": APP_URL,
  "inLanguage": "de-DE",
  "description": "Arbeitszeiterfassung, Urlaubsverwaltung und Notdienst-Tracking für deutsche Handwerk-Betriebe. Server in Frankfurt (EU), mobil nutzbar.",
  "offers": [
    { "@type": "Offer", "name": PLAN_PRICES.individual.name, "price": PLAN_PRICES.individual.monthly.toFixed(2), "priceCurrency": "EUR", "priceValidUntil": "2027-12-31" },
    { "@type": "Offer", "name": PLAN_PRICES.team.name, "price": PLAN_PRICES.team.monthly.toFixed(2), "priceCurrency": "EUR", "priceValidUntil": "2027-12-31" },
  ],
  "creator": {
    "@type": "Organization",
    "name": "Stundly",
    "url": APP_URL,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Hannover",
      "addressRegion": "Niedersachsen",
      "addressCountry": "DE",
    },
  },
  "featureList": [
    "Arbeitszeiterfassung",
    "Lohn- & Steuerberechnung",
    "Urlaubsantrag PDF",
    "Notdienst-Verwaltung",
    "Monatsbericht PDF Export",
    "Datenspeicherung in der EU (Frankfurt)",
  ],
};

const features: { title: string; desc: string }[] = [
  { title: "Arbeitszeit", desc: "Beginn, Ende, Pause. Überstunden und Nachtstunden rechnet Stundly aus." },
  { title: "Notdienst", desc: "Einsätze mit Kunde, Foto und Unterschrift. Die Woche zählt zum Monat ihres Sonntags." },
  { title: "Urlaub", desc: "Antrag ausfüllen, unterschreiben, als PDF verschicken. Der Resturlaub wird mitgerechnet." },
  { title: "Lohn-Schätzung", desc: "Brutto und Netto als Schätzung, mit Überstundenzuschlag, Notdienst und Nachtbonus." },
  { title: "Monatsbericht", desc: "PDF und CSV für dein Lohnbüro, pro Monat oder für das ganze Jahr." },
  { title: "Handy und PC", desc: "Wie eine App auf iOS und Android installierbar. Überall dieselben Daten." },
];

/** Beispielwoche im Hero (erfundene Daten): 40:45 Ist bei 40:00 Soll */
const WEEK: { day: string; what: string; hours: string; color?: string }[] = [
  { day: "Mo", what: "07:00 – 16:00", hours: "08:15" },
  { day: "Di", what: "07:00 – 17:00", hours: "09:15" },
  { day: "Mi", what: "07:00 – 16:00", hours: "08:15" },
  { day: "Do", what: "Urlaub", hours: "08:00", color: "var(--blue)" },
  { day: "Fr", what: "07:00 – 14:45", hours: "07:00" },
];

const faqs = [
  { q: "Wo werden meine Daten gespeichert?", a: "Die Datenbank liegt auf Servern in Frankfurt (EU). Du kannst deine Daten jederzeit exportieren und dein Konto löschen." },
  { q: "Muss ich eine Kreditkarte angeben?", a: "Nein. Du startest kostenlos, ohne Zahlungsdaten und ohne Abo. Die Grundfunktionen – Zeiterfassung, Überstunden und Urlaub – bleiben kostenlos." },
  { q: "Kann ich Stundly in Deutschland nutzen?", a: "Ja. Stundly ist speziell für das deutsche Arbeitsrecht entwickelt – inklusive ArbZG-Warnungen und Mindestlohn-Kontrolle." },
  { q: "Gibt es eine mobile App?", a: "Ja. Stundly lässt sich auf iOS und Android wie eine App auf den Startbildschirm installieren (PWA). Zeiten und Notdienste kannst du auch ohne Netz eintragen – sie werden übertragen, sobald du wieder online bist und die App geöffnet ist." },
];

export default async function LandingPage() {
  // PWA'da ana sayfayı tekrar açan giriş yapmış kullanıcıyı doğrudan rolüne göre yönlendir.
  // (Telefon ekranından açan kişi "anmelden → dashboard"a gitmek zorunda kalmasın.)
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    redirect(homePathForRole(profile?.role as string | null));
  }

  return (
    <div style={{ background: "var(--bg)", color: "var(--text)", fontFamily: "var(--font-sans), sans-serif" }}>

      {/* schema.org SoftwareApplication structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA_JSON_LD) }}
      />

      <SiteNav />

      <section className="mkt-section mkt-hero">
        <div>
          <h1 className="mkt-h1">Zeiterfassung für Handwerker mit <span style={{ whiteSpace: "nowrap" }}>Foto-Import</span> und Notdienst</h1>
          <p className="mkt-lead">
            Papier-Stundenzettel fotografieren oder Zeiten direkt am Handy eintragen.
            Arbeitszeit, Urlaub und Notdienste stehen am Monatsende in einer Übersicht.
          </p>
          <div className="mkt-actions">
            <Link href="/register" className="btn btn-cta mkt-btn">
              {BETA_MODE ? "Kostenlos starten" : "30 Tage gratis testen"}
            </Link>
            <Link href="/demo" className="mkt-link">Demo ohne Anmeldung ansehen</Link>
          </div>
          <p className="mkt-note">
            {BETA_MODE ? "Keine Kreditkarte, kein Abo. Die Grundfunktionen bleiben kostenlos." : "Keine Kreditkarte, keine Verpflichtung."}
          </p>
        </div>
        <div className="mkt-sheet" role="img" aria-label="Beispiel einer Arbeitswoche in Stundly mit 45 Minuten Überstunden">
          <div className="mkt-sheet-head"><span>Deine Woche</span><span style={{ color: "var(--green)" }}>+00:45</span></div>
          {WEEK.map((r) => (
            <div key={r.day} className="mkt-sheet-row">
              <span>{r.day}</span><span style={{ color: r.color }}>{r.what}</span><span>{r.hours}</span>
            </div>
          ))}
          <div className="mkt-sheet-row" style={{ color: "var(--orange)" }}>
            <span>Sa</span><span>Notdienst, Heizung ausgefallen</span><span>02:00</span>
          </div>
        </div>
      </section>

      {/* FOTO-IMPORT — das Erste, was ein Chef sehen soll */}
      <section className="mkt-section mkt-band">
        <h2 className="mkt-h2">Vom Papierzettel zur Tabelle</h2>
        <p className="mkt-lead">Foto machen, prüfen, speichern. Unklare Namen sind rot markiert, nicht lesbare Zeiten ergänzt du selbst.</p>
        <FotoTabelleMock />
        <p style={{ marginTop: 20 }}>
          <Link href="/firma" className="mkt-link">So funktioniert es im Betrieb</Link>
        </p>
      </section>

      <section className="mkt-section">
        <h2 className="mkt-h2">Was du damit erledigst</h2>
        <dl className="mkt-list">
          {features.map((f) => (
            <div key={f.title}>
              <dt>{f.title}</dt>
              <dd>{f.desc}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mkt-section mkt-split mkt-band">
        <div>
          <h2 className="mkt-h2">Du führst einen Betrieb</h2>
          <p>Dein Team trägt ein, du prüfst nur das Auffällige und gibst den Monat frei. Das Lohnbüro bekommt PDF und CSV.</p>
          <Link href="/firma" className="mkt-link">Stundly für Betriebe</Link>
        </div>
        <div>
          <h2 className="mkt-h2">Du bist angestellt</h2>
          <p>Du schreibst deine Stunden selbst mit, auch wenn die Firma noch Papier benutzt. Deine Einträge gehören dir.</p>
          <Link href="/handwerker" className="mkt-link">Stundly für Handwerker</Link>
        </div>
      </section>

      <section className="mkt-section">
        <h2 className="mkt-h2">Häufige Fragen</h2>
        <dl className="mkt-faq">
          {faqs.map((faq) => (
            <div key={faq.q}>
              <dt>{faq.q}</dt>
              <dd>{faq.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Kein Preis auf der Startseite (Entscheidung 25.10.2026), Preise nur unter /pricing */}
      <section className="mkt-section mkt-band">
        <h2 className="mkt-h2">Kostenlos starten</h2>
        <p className="mkt-lead">
          Zeiterfassung, Überstunden und Urlaub kosten nichts. Wer Berichte direkt senden
          oder ein Firmenkonto fürs Team will, kann später wechseln.
        </p>
        <div className="mkt-actions">
          <Link href="/register" className="btn btn-primary mkt-btn">Konto anlegen</Link>
          <Link href="/pricing" className="mkt-link">Preise ansehen</Link>
        </div>
        <p className="mkt-note">Entwickelt in Hannover. Datenbank in Frankfurt (EU).</p>
      </section>

      {/* FOOTER */}
      <footer style={{
        borderTop: "1px solid var(--border)", padding: "32px 24px",
        display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16,
        maxWidth: 1100, margin: "0 auto",
      }}>
        <span style={{ color: "var(--accent2)", fontWeight: 600 }}>Stundly</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
          <Link href="/kontakt" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Kontakt</Link>
          <Link href="/impressum" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Impressum</Link>
          <Link href="/firma" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Für Betriebe</Link>
          <Link href="/handwerker" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Für Handwerker</Link>
          <Link href="/notdienst-verwaltung" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Notdienst</Link>
          <Link href="/ueberstundenrechner" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Überstundenrechner</Link>
          <Link href="/zuschlagsrechner" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Zuschlagsrechner</Link>
          <Link href="/rufbereitschaft-verguetung" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Rufbereitschaft</Link>
          <Link href="/stundenzettel-vorlage" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Stundenzettel-Vorlage</Link>
          <Link href="/notdienstplan-vorlage" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Notdienstplan-Vorlage</Link>
          <Link href="/urlaubsantrag-vorlage" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Urlaubsantrag-Vorlage</Link>
          <Link href="/rapportzettel-vorlage" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Rapportzettel-Vorlage</Link>
          <Link href="/arbeitszeitkonto-vorlage" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Arbeitszeitkonto-Vorlage</Link>
          <Link href="/arbeitszeitrechner" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Arbeitszeitrechner</Link>
          <Link href="/arbeitszeiterfassung-pflicht-handwerk" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Arbeitszeiterfassung: Pflicht</Link>
          <Link href="/stundenzettel-excel-vorlage" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Excel-Vorlage</Link>
          <Link href="/datenschutz" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Datenschutz</Link>
          <Link href="/avv" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>AVV</Link>
          <Link href="/agb" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>AGB</Link>
          {!BETA_MODE && (
            <Link href="/pricing" style={{ color: "var(--muted)", fontSize: 14, textDecoration: "none" }}>Preise</Link>
          )}
        </div>
        <span style={{ color: "var(--muted)", fontSize: 12 }}>© 2026 Stundly · gemäß § 19 UStG keine MwSt.</span>
      </footer>
    </div>
  );
}
