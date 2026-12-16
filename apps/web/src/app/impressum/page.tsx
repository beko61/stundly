import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";

export const metadata: Metadata = pageMeta({
  path: "/impressum",
  title: "Impressum",
  description: "Angaben gemäß § 5 DDG für Stundly. Verantwortlich: Yusuf Bektas, Tiergarten 122, 30559 Hannover.",
});

export default function ImpressumPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <SiteNav />
      <div style={{ maxWidth: 700, margin: "0 auto", padding: "0 24px 40px" }}>

        <h1 style={{ fontSize: 28, fontWeight: 600, margin: "28px 0 32px" }}>Impressum</h1>

        <div
          className="card"
          style={{
            padding: "28px",
            lineHeight: 1.9,
            fontSize: 14,
            color: "var(--muted)",
          }}
        >
          <h2 style={{ color: "var(--text)", fontWeight: 600, fontSize: 16, marginBottom: 12 }}>
            Angaben gemäß § 5 DDG
          </h2>
          <p>
            <strong style={{ color: "var(--text)" }}>Yusuf Bektas</strong>
            <br />
            Tiergarten 122
            <br />
            30559 Hannover
            <br />
            Deutschland
          </p>

          <h2 style={{ color: "var(--text)", fontWeight: 600, fontSize: 16, margin: "24px 0 12px" }}>
            Kontakt
          </h2>
          <p>
            E-Mail:{" "}
            <a href="mailto:info@stundly.de" style={{ color: "var(--accent2)" }}>
              info@stundly.de
            </a>
          </p>

          <h2 style={{ color: "var(--text)", fontWeight: 600, fontSize: 16, margin: "24px 0 12px" }}>
            Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV
          </h2>
          <p>
            Yusuf Bektas
            <br />
            Tiergarten 122, 30559 Hannover
          </p>

          <h2 style={{ color: "var(--text)", fontWeight: 600, fontSize: 16, margin: "24px 0 12px" }}>
            Verbraucherstreitbeilegung / Universalschlichtungsstelle
          </h2>
          <p>
            Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
            Verbraucherschlichtungsstelle teilzunehmen.
          </p>

          <h2 style={{ color: "var(--text)", fontWeight: 600, fontSize: 16, margin: "24px 0 12px" }}>
            Haftung für Inhalte
          </h2>
          <p>
            Als Diensteanbieter sind wir für eigene Inhalte auf diesen Seiten nach den allgemeinen
            Gesetzen verantwortlich. Für übermittelte oder gespeicherte fremde Informationen gelten
            die Haftungsregeln nach § 7 Abs. 1 DDG in Verbindung mit Art. 4 bis 8 der Verordnung
            (EU) 2022/2065 (Gesetz über digitale Dienste).
          </p>

          <h2 style={{ color: "var(--text)", fontWeight: 600, fontSize: 16, margin: "24px 0 12px" }}>
            Haftung für Links
          </h2>
          <p>
            Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen
            Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr
            übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder
            Betreiber der Seiten verantwortlich.
          </p>

          <h2 style={{ color: "var(--text)", fontWeight: 600, fontSize: 16, margin: "24px 0 12px" }}>
            Urheberrecht
          </h2>
          <p>
            Die durch den Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen
            dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art
            der Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen
            Zustimmung des jeweiligen Autors bzw. Erstellers.
          </p>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
