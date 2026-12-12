import Link from "next/link";
import { BETA_MODE } from "@/lib/beta";
import { LogoMark } from "@/components/ui/LogoMark";

/**
 * Einheitliche Kopfleiste aller öffentlichen Seiten (Design-Audit 01.12.2026).
 * Vorher 3 Varianten; auf dem Handy brach „Kostenlos starten“ in 2 Zeilen und „Anmelden“ klebte am Logo.
 * Handy: Logo · Anmelden · kurzer Button „Starten“. Desktop zusätzlich Für Betriebe, Demo (und Preise ohne Beta).
 */
export function SiteNav({ registerHref = "/register" }: { registerHref?: string }) {
  return (
    <nav className="site-nav">
      <Link href="/" className="site-nav-brand"><LogoMark size={28} />Stundly</Link>
      <div className="site-nav-right">
        {!BETA_MODE && <Link href="/pricing" className="site-nav-link site-nav-extra">Preise</Link>}
        <Link href="/firma" className="site-nav-link site-nav-extra">Für Betriebe</Link>
        <Link href="/demo" className="site-nav-link site-nav-extra">Demo</Link>
        <Link href="/login" className="site-nav-link site-nav-login">Anmelden</Link>
        <Link href={registerHref} className="btn btn-primary site-nav-cta">
          <span className="site-nav-cta-long">Kostenlos starten</span>
          <span className="site-nav-cta-short">Starten</span>
        </Link>
      </div>
    </nav>
  );
}
