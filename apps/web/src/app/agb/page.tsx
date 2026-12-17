import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import Link from "next/link";
import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { BETA_END_DATE_LABEL, BETA_MODE } from "@/lib/beta";
import { TRIAL_DAYS } from "@/lib/plan/entitlements";
import { BETA_DISCOUNT_PCT } from "@/lib/pricing";

export const metadata: Metadata = pageMeta({
  path: "/agb",
  title: "AGB",
  description: `Allgemeine Geschäftsbedingungen von Stundly. Während der Beta-Phase alle Funktionen bis ${BETA_END_DATE_LABEL} kostenlos.`,
});

const SECTIONS: { title: string; content: string }[] = [
  {
    title: "§1 Geltungsbereich",
    content:
      "Diese Allgemeinen Geschäftsbedingungen (AGB) gelten für alle Verträge zwischen Yusuf Bektas, Tiergarten 122, 30559 Hannover (nachfolgend „Anbieter\") und seinen Kunden über die Nutzung der Software-as-a-Service-Anwendung „Stundly\" (https://stundly.de). Abweichende Bedingungen des Kunden werden nicht anerkannt, es sei denn, der Anbieter stimmt ihrer Geltung ausdrücklich schriftlich zu. Diese AGB gelten sowohl für Verbraucher (§ 13 BGB) als auch für Unternehmer (§ 14 BGB).",
  },
  {
    title: "§2 Vertragsgegenstand",
    content:
      "Der Anbieter stellt dem Kunden eine Software zur Arbeitszeiterfassung, Lohnberechnung und Verwaltung von Notdiensten, Urlaub und Krankheitstagen über das Internet zur Verfügung. Die Software wird als Software-as-a-Service (SaaS) auf den Servern des Anbieters bzw. dessen Subdienstleister (Supabase, EU-Frankfurt) gehostet. Der Kunde erhält für die Vertragslaufzeit ein einfaches, nicht übertragbares Nutzungsrecht.",
  },
  {
    title: "§3 Vertragsschluss",
    content:
      "Die Darstellung der Leistungen auf https://stundly.de stellt kein verbindliches Angebot dar, sondern eine Aufforderung zur Abgabe eines Angebots. Mit der Registrierung gibt der Kunde ein verbindliches Angebot zum Abschluss eines Nutzungsvertrags ab. Der Vertrag kommt durch Bestätigung des Anbieters per E-Mail oder durch die Bereitstellung des Zugangs zustande.",
  },
  {
    title: "§4 Leistungen und Verfügbarkeit",
    content:
      "Der Anbieter bemüht sich um eine Verfügbarkeit von 99% im Jahresmittel. Davon ausgenommen sind Zeiten geplanter Wartung (vorherige Ankündigung) sowie Ausfälle durch höhere Gewalt, Angriffe Dritter oder Probleme bei Subdienstleistern (z.B. Supabase, Vercel, Stripe). Während der kostenlosen Testphase besteht kein Verfügbarkeitsanspruch.",
  },
  {
    title: "§5 Kostenloser Tarif und Testzeitraum",
    content:
      `Der Tarif Basic ist dauerhaft kostenlos. Neue Konten nutzen den Tarif Plus ab der Registrierung ${TRIAL_DAYS} Tage kostenlos; ein Zahlungsmittel ist dafür nicht erforderlich. Der Testzeitraum endet automatisch, danach wird das Konto ohne Kosten im Tarif Basic weitergeführt.` +
      (BETA_MODE ? ` Während der Beta-Phase gilt: Wer sich bis einschließlich ${BETA_END_DATE_LABEL} registriert, nutzt Plus bis zu diesem Datum kostenlos; endet der ${TRIAL_DAYS}-tägige Testzeitraum ab Registrierung später, gilt dieser. Wer sich bis einschließlich ${BETA_END_DATE_LABEL} registriert, zahlt für kostenpflichtige Tarife dauerhaft ${BETA_DISCOUNT_PCT} % weniger.` : "") +
      ` Firmen-Tarife (Team, Unternehmen) können ab Anlage der Firma ${TRIAL_DAYS} Tage kostenlos getestet werden; auch dieser Testzeitraum endet automatisch und ohne Kosten. Ein kostenpflichtiger Vertrag entsteht nur durch eine ausdrückliche Buchung; die Zahlungspflicht beginnt mit der Buchung.`,
  },
  {
    title: "§6 Preise und Zahlung",
    content:
      "Es gelten die zum Zeitpunkt des Vertragsschlusses auf https://stundly.de ausgewiesenen Preise. Alle Preise verstehen sich gemäß § 19 UStG ohne Umsatzsteuer (Kleinunternehmer-Regelung). Die Zahlung erfolgt monatlich oder jährlich im Voraus per Kreditkarte, SEPA-Lastschrift oder anderen über den Zahlungsdienstleister Stripe (Stripe Inc., USA / Stripe Payments Europe Ltd., Irland) angebotenen Methoden. Bei Zahlungsverzug behält sich der Anbieter vor, den Zugang nach vorheriger Mahnung zu sperren.",
  },
  {
    title: "§7 Vertragslaufzeit und Kündigung",
    content:
      "Kostenpflichtige Abos (Plus, Team, Unternehmen) werden für die gewählte Laufzeit (ein Monat oder ein Jahr) abgeschlossen.\n\nFür Verbraucher (§ 13 BGB): Eine Kündigung zum Ende der gewählten Laufzeit ist bis zu deren letztem Tag möglich. Wird nicht gekündigt, verlängert sich der Vertrag auf unbestimmte Zeit und ist dann jederzeit mit einer Frist von einem Monat kündbar. Im Voraus gezahlte Entgelte für die Zeit nach dem Vertragsende werden anteilig erstattet.\n\nFür Unternehmer (§ 14 BGB): Der Vertrag verlängert sich automatisch um die gleiche Laufzeit, sofern er nicht spätestens am letzten Tag der Laufzeit gekündigt wird. Eine anteilige Erstattung erfolgt nicht.\n\nDie Kündigung ist ohne Angabe von Gründen möglich über die Schaltfläche „Verträge hier kündigen\" (in der Fußzeile jeder Seite und im Profil) oder per E-Mail an info@stundly.de. Der Zugang bleibt bis zum Vertragsende bestehen. Für den Tarif Basic und den kostenlosen Testzeitraum ist keine Kündigung nötig.",
  },
  {
    title: "§8 Pflichten des Kunden",
    content:
      "Der Kunde verpflichtet sich, seine Zugangsdaten geheim zu halten und vor unbefugter Nutzung zu schützen. Er ist für die Richtigkeit der von ihm eingegebenen Daten verantwortlich. Eine Weitergabe des Zugangs an Dritte ist nur im Rahmen der gewählten Firmen-Tarife (Team, Unternehmen) und an die dort genannten Mitarbeiter zulässig. Bei Verdacht auf Missbrauch ist der Anbieter zu informieren.",
  },
  {
    title: "§9 Datenschutz und Datenexport",
    content:
      "Der Anbieter verarbeitet personenbezogene Daten gemäß DSGVO. Details siehe » Datenschutzerklärung. Der Kunde kann seine Daten jederzeit über die Funktion „Sicherung herunterladen\" als JSON exportieren. Nach Vertragsende werden die Kundendaten innerhalb von 30 Tagen unwiderruflich gelöscht, sofern keine gesetzlichen Aufbewahrungsfristen (z.B. § 147 AO) entgegenstehen.",
  },
  {
    title: "§10 Haftung",
    content:
      "Der Anbieter haftet unbeschränkt für Schäden aus Verletzung des Lebens, des Körpers oder der Gesundheit sowie bei Vorsatz und grober Fahrlässigkeit. Im Übrigen ist die Haftung auf den vertragstypischen, vorhersehbaren Schaden begrenzt und der Höhe nach auf die in den letzten 12 Monaten gezahlten Gebühren beschränkt. Für entgangenen Gewinn, mittelbare Schäden oder Datenverlust haftet der Anbieter nur bei Vorsatz und grober Fahrlässigkeit. Der Kunde ist verpflichtet, regelmäßig Sicherungen seiner Daten zu erstellen.",
  },
  {
    title: "§11 Änderungen der AGB",
    content:
      "Der Anbieter behält sich vor, diese AGB mit Wirkung für die Zukunft zu ändern. Änderungen werden dem Kunden mindestens 30 Tage vor Inkrafttreten per E-Mail mitgeteilt. Widerspricht der Kunde nicht innerhalb von 30 Tagen, gelten die Änderungen als genehmigt. Im Falle eines Widerspruchs kann jede Partei den Vertrag zum Zeitpunkt des Inkrafttretens kündigen.",
  },
  {
    title: "§12 Schlussbestimmungen",
    content:
      "Es gilt das Recht der Bundesrepublik Deutschland unter Ausschluss des UN-Kaufrechts. Erfüllungsort und Gerichtsstand für Kaufleute, juristische Personen des öffentlichen Rechts oder öffentlich-rechtliche Sondervermögen ist Hannover. Sollten einzelne Bestimmungen dieser AGB unwirksam sein oder werden, bleibt die Wirksamkeit der übrigen Bestimmungen unberührt.",
  },
];

export default function AgbPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <SiteNav />
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "0 24px 40px" }}>

        <h1 style={{ fontSize: 28, fontWeight: 600, margin: "28px 0 8px" }}>
          Allgemeine Geschäftsbedingungen
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 32 }}>
          Stand: Dezember 2026
        </p>

        <div
          className="card"
          style={{
            padding: "28px",
            lineHeight: 1.9,
            fontSize: 14,
            color: "var(--muted)",
          }}
        >
          {SECTIONS.map((s) => (
            <div key={s.title} style={{ marginBottom: 24 }}>
              <h2
                style={{
                  color: "var(--text)",
                  fontWeight: 600,
                  fontSize: 16,
                  marginBottom: 12,
                }}
              >
                {s.title}
              </h2>
              <p style={{ whiteSpace: "pre-line" }}>{s.content}</p>
            </div>
          ))}

          {/* ── Widerrufsbelehrung (nur Verbraucher) ── */}
          <h2
            style={{
              color: "var(--text)",
              fontWeight: 600,
              fontSize: 18,
              margin: "32px 0 12px",
              borderTop: "1px solid var(--border)",
              paddingTop: 24,
            }}
          >
            Widerrufsbelehrung (für Verbraucher)
          </h2>

          <h3 style={{ color: "var(--text)", fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
            Widerrufsrecht
          </h3>
          <p style={{ marginBottom: 16 }}>
            Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu
            widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses.
          </p>
          <p style={{ marginBottom: 16 }}>
            Um Ihr Widerrufsrecht auszuüben, müssen Sie uns
            <br />
            <strong style={{ color: "var(--text)" }}>
              Yusuf Bektas, Tiergarten 122, 30559 Hannover,
              <br />
              E-Mail:{" "}
              <a href="mailto:info@stundly.de" style={{ color: "var(--accent2)" }}>
                info@stundly.de
              </a>
            </strong>
            <br />
            mittels einer eindeutigen Erklärung (z.B. ein mit der Post versandter Brief oder
            E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können
            dafür das untenstehende Muster-Widerrufsformular verwenden, das jedoch nicht
            vorgeschrieben ist.
          </p>
          <p style={{ marginBottom: 16 }}>
            Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung
            des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.
          </p>

          <h3 style={{ color: "var(--text)", fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
            Folgen des Widerrufs
          </h3>
          <p style={{ marginBottom: 16 }}>
            Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen
            erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag
            zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns
            eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie
            bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde
            ausdrücklich etwas anderes vereinbart.
          </p>

          <h3 style={{ color: "var(--text)", fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
            Vorzeitiges Erlöschen des Widerrufsrechts
          </h3>
          <p style={{ marginBottom: 16 }}>
            Das Widerrufsrecht erlischt vorzeitig, wenn der Anbieter mit der Ausführung des
            Vertrags begonnen hat, nachdem Sie ausdrücklich zugestimmt haben, dass der Anbieter
            mit der Ausführung vor Ablauf der Widerrufsfrist beginnt, und Sie Ihre Kenntnis davon
            bestätigt haben, dass Sie durch Ihre Zustimmung mit Beginn der Ausführung Ihr
            Widerrufsrecht verlieren.
          </p>

          {/* ── Muster-Widerrufsformular ── */}
          <h2
            style={{
              color: "var(--text)",
              fontWeight: 600,
              fontSize: 18,
              margin: "32px 0 12px",
              borderTop: "1px solid var(--border)",
              paddingTop: 24,
            }}
          >
            Muster-Widerrufsformular
          </h2>
          <p style={{ fontSize: 12, fontStyle: "italic", marginBottom: 12 }}>
            (Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und
            senden Sie es zurück.)
          </p>
          <div
            style={{
              background: "var(--surface2)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: 18,
              fontSize: 14,
              color: "var(--text)",
              lineHeight: 2,
              whiteSpace: "pre-line",
            }}
          >
            {`An: Yusuf Bektas
   Tiergarten 122
   30559 Hannover
   E-Mail: info@stundly.de

Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen
Vertrag über die Erbringung der folgenden Dienstleistung:
Stundly — Arbeitszeiterfassung (SaaS-Abonnement)

Bestellt am (*) / erhalten am (*):  __________________

Name des/der Verbraucher(s):        __________________

Anschrift des/der Verbraucher(s):   __________________

Unterschrift (nur bei Mitteilung auf Papier):  __________________

Datum:                              __________________

(*) Unzutreffendes streichen`}
          </div>

          <p style={{ marginTop: 24, fontSize: 12, color: "var(--muted)" }}>
            Bei Fragen erreichen Sie uns unter{" "}
            <a href="mailto:info@stundly.de" style={{ color: "var(--accent2)" }}>
              info@stundly.de
            </a>
            . Weitere Hinweise: <Link href="/impressum" style={{ color: "var(--accent2)" }}>Impressum</Link>
            {" · "}
            <Link href="/datenschutz" style={{ color: "var(--accent2)" }}>Datenschutz</Link>
          </p>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
