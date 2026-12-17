import Link from "next/link";
import { BETA_MODE } from "@/lib/beta";
import styles from "./SiteFooter.module.css";

const LINKS: [href: string, label: string][] = [
  ["/kontakt", "Kontakt"],
  ["/impressum", "Impressum"],
  ["/firma", "Für Betriebe"],
  ["/handwerker", "Für Handwerker"],
  ["/notdienst-verwaltung", "Notdienst"],
  ["/ueberstundenrechner", "Überstundenrechner"],
  ["/zuschlagsrechner", "Zuschlagsrechner"],
  ["/rufbereitschaft-verguetung", "Rufbereitschaft"],
  ["/stundenzettel-vorlage", "Stundenzettel-Vorlage"],
  ["/notdienstplan-vorlage", "Notdienstplan-Vorlage"],
  ["/urlaubsantrag-vorlage", "Urlaubsantrag-Vorlage"],
  ["/rapportzettel-vorlage", "Rapportzettel-Vorlage"],
  ["/arbeitszeitkonto-vorlage", "Arbeitszeitkonto-Vorlage"],
  ["/arbeitszeitrechner", "Arbeitszeitrechner"],
  ["/arbeitszeiterfassung-pflicht-handwerk", "Arbeitszeiterfassung: Pflicht"],
  ["/stundenzettel-excel-vorlage", "Excel-Vorlage"],
  ["/vergleich", "Vergleiche"],
  ["/datenschutz", "Datenschutz"],
  ["/avv", "AVV"],
  ["/agb", "AGB"],
  // § 312k BGB: Kündigungsschaltfläche ständig verfügbar, Beschriftung genau so
  ["/kuendigen", "Verträge hier kündigen"],
];

const link = { color: "var(--muted)", fontSize: 14, textDecoration: "none" } as const;

/**
 * Fußzeile aller öffentlichen Seiten (Impressum/Datenschutz müssen überall erreichbar sein, § 5 DDG).
 * Vorher nur auf "/". Darunter ein Abstand in Höhe des Cookie-Banners, solange er offen ist,
 * damit er am Handy den letzten Inhalt (Download-Knöpfe, Links) nicht verdeckt.
 */
export function SiteFooter() {
  return (
    <>
      <footer style={{
        borderTop: "1px solid var(--border)", padding: "32px 24px",
        display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16,
        maxWidth: 1100, margin: "0 auto",
      }}>
        <span style={{ color: "var(--accent2)", fontWeight: 600 }}>Stundly</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
          {LINKS.map(([href, label]) => <Link key={href} href={href} style={link}>{label}</Link>)}
          {!BETA_MODE && <Link href="/pricing" style={link}>Preise</Link>}
        </div>
        <span style={{ color: "var(--muted)", fontSize: 12 }}>© 2026 Stundly · gemäß § 19 UStG keine MwSt.</span>
      </footer>
      <div className={styles.cookieSpacer} aria-hidden="true" />
    </>
  );
}
