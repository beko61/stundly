import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import { SiteNav } from "@/components/marketing/SiteNav";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { ConsentResetButton } from "@/components/ui/ConsentResetButton";

export const metadata: Metadata = pageMeta({
  path: "/datenschutz",
  title: "Datenschutz",
  description: "Datenschutzerklärung von Stundly nach DSGVO. Alle Daten werden auf EU-Servern in Frankfurt gespeichert.",
});

export default function DatenschutzPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh" }}>
      <SiteNav />
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "0 24px 40px" }}>
        <h1 style={{ fontSize: 28, fontWeight: 600, margin: "28px 0 8px" }}>Datenschutzerklärung</h1>
        <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 32 }}>Gemäß DSGVO (Datenschutz-Grundverordnung) · Stand: Dezember 2026</p>

        {[
          {
            title: "1. Verantwortlicher",
            content: "Verantwortlicher für die Datenverarbeitung ist Yusuf Bektas, Tiergarten 122, 30559 Hannover. Kontakt: datenschutz@stundly.de",
          },
          {
            title: "2. Welche Daten wir erheben",
            content: "Wir erheben folgende personenbezogene Daten:\n• E-Mail-Adresse (bei Registrierung)\n• Name (optional)\n• Wie Sie auf Stundly aufmerksam wurden bzw. über wessen Empfehlungslink Sie sich registriert haben (freiwillig, zur Verbesserung unseres Angebots)\n• Kennung der Werbeanzeige oder des Beitrags, über den Sie gekommen sind (z. B. „google“, falls im Link enthalten) — ohne Cookies, nur zur Erfolgsmessung unserer Werbung (Art. 6 Abs. 1 lit. f DSGVO)\n• Die erste Stundly-Seite, die Sie vor der Registrierung geöffnet haben (z. B. „/zuschlagsrechner“) — ohne Cookies, wird erst bei der Registrierung gespeichert, um zu sehen, welche Seiten hilfreich sind (Art. 6 Abs. 1 lit. f DSGVO)\n• Arbeitszeitdaten (von Ihnen eingetragen)\n• IP-Adresse (technisch notwendig)\n• Fehlerberichte bei technischen Fehlern (Fehlermeldung, aufgerufene Seite, Browser-Kennung, App-Version, ggf. Ihre Nutzerkennung) — nur zur Fehlerbehebung (Art. 6 Abs. 1 lit. f DSGVO), Löschung nach 30 Tagen\n• Zahlungsdaten (über Stripe, wir speichern keine Kartendaten)",
          },
          {
            title: "3. Zweck der Datenverarbeitung",
            content: "Die Daten werden ausschließlich zur Bereitstellung des Stundly-Dienstes verwendet:\n• Authentifizierung und Kontoverwaltung\n• Speicherung und Anzeige Ihrer Arbeitszeitdaten\n• Berechnungen (Lohn, Überstunden)\n• PDF-Erstellung und -Export\n• Kundensupport\n• Service-E-Mails zur Nutzung des Dienstes: Erinnerungen, wenn nach der Registrierung oder seit längerer Zeit keine Zeiten eingetragen wurden (Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse an einer vollständigen Zeiterfassung). Jederzeit abbestellbar über den Link in jeder Mail oder unter Profil → E-Mail Nachrichten.",
          },
          {
            title: "4. Rechtsgrundlage",
            content: "Die Verarbeitung erfolgt auf Grundlage von:\n• Art. 6 Abs. 1 lit. b DSGVO (Vertragserfüllung)\n• Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse)\n• Art. 6 Abs. 1 lit. a DSGVO (Einwilligung, z. B. Newsletter)",
          },
          {
            title: "5. Datenspeicherung & Datenübermittlung in Drittländer",
            content: "Ihre Nutzdaten (Konto, Arbeitszeiten, Urlaub) werden ausschließlich auf EU-Servern gespeichert (Supabase EU, Frankfurt/Deutschland; Vercel Hosting Frankfurt fra1).\n\nFür bestimmte Funktionen werden Daten an Anbieter in Drittländern (USA) übermittelt:\n• Anthropic PBC (USA) — Foto-Scan (OCR), nur wenn Sie zuvor ausdrücklich einwilligen (Art. 6 (1) a, für Krankheitstage Art. 9 (2) a DSGVO). Anthropic löscht die Bilder in der Regel innerhalb von 30 Tagen und nutzt sie nicht zum Training (Einzelheiten unter 9.).\n• Stripe Payments Europe Ltd (Zahlungsabwicklung) — EU-Vertragspartner, technische Verarbeitung erfolgt teils in den USA (Stripe Inc.).\n• Vercel Inc. (Hosting-Infrastruktur) — Frankfurt-Region, kann in Ausnahmefällen (Betriebs- und Sicherheitszwecke) US-Standorte einbeziehen. Nur mit Ihrer Einwilligung auch Besuchszählung (siehe 10.).\n\nRechtsgrundlage der Drittlandübermittlung:\n• Anthropic: Vertragspartner für Nutzer im EWR ist Anthropic Ireland Limited; die Übermittlung in die USA erfolgt auf Grundlage der EU-Standardvertragsklauseln (Durchführungsbeschluss (EU) 2021/914, Module 2/3). Ein Angemessenheitsbeschluss (EU-US Data Privacy Framework) wird von Anthropic in der eigenen Datenschutzrichtlinie nicht als Grundlage genannt.\n• Stripe und Vercel: Übermittlung auf Grundlage der EU-Standardvertragsklauseln (SCC 2021/914) sowie, soweit der jeweilige Anbieter zertifiziert ist, des EU-US Data Privacy Framework (Angemessenheitsbeschluss der EU-Kommission vom 10.07.2023).",
          },
          {
            title: "6. Ihre Rechte (Art. 15–22 DSGVO)",
            content: "Sie haben folgende Rechte:\n• Auskunft (Art. 15) – Welche Daten wir über Sie haben\n• Berichtigung (Art. 16) – Korrektur falscher Daten\n• Löschung (Art. 17) – Recht auf Vergessenwerden\n• Einschränkung (Art. 18) – Verarbeitungseinschränkung\n• Datenübertragbarkeit (Art. 20) – Export Ihrer Daten\n• Widerspruch (Art. 21) – Gegen bestimmte Verarbeitungen\n\nZur Ausübung Ihrer Rechte: datenschutz@stundly.de",
          },
          {
            title: "7. Datenlöschung",
            content: "Sie können Ihr Konto jederzeit unter Profil → „Datenschutz & Konto“ löschen. Nach der Anfrage werden alle personenbezogenen Daten nach 30 Tagen unwiderruflich gelöscht; bis dahin können Sie den Antrag dort widerrufen. Ist Ihr Konto Teil eines Firmenkontos, ist Ihr Arbeitgeber Verantwortlicher — die Löschung beantragen Sie dann bei ihm, da Arbeitszeitnachweise gesetzlichen Aufbewahrungspflichten unterliegen (§ 16 Abs. 2 ArbZG). Eine Kopie Ihrer Daten (Art. 15, 20 DSGVO) können Sie an derselben Stelle als Datei herunterladen. Rechnungsdaten werden gemäß § 147 AO 10 Jahre aufbewahrt.",
          },
          {
            title: "8. Drittanbieter (Auftragsverarbeiter)",
            content: "Folgende Auftragsverarbeiter werden nach Art. 28 DSGVO eingesetzt:\n\n• Supabase Inc. – Datenbank & Authentifizierung (EU-Region Frankfurt)\n• Vercel Inc. – Hosting-Infrastruktur (fra1 Frankfurt); Besuchszählung (nur mit Einwilligung)\n• Stripe Payments Europe Ltd. – Zahlungsabwicklung (EU-Vertragspartner, US-Konzernmutter)\n• Resend (Chirp Labs Inc.) – Transaktions-E-Mail (EU-Server)\n• Anthropic PBC – Foto-Scan / Texterkennung (USA, nur mit Einwilligung)\n\nMit allen Auftragsverarbeitern bestehen Verträge nach Art. 28 DSGVO (Auftragsverarbeitungsvereinbarungen).\n\nGeschäftskunden (Tarife Team und Unternehmen): Auf Anfrage stellen wir eine AVV nach Art. 28 DSGVO zwischen Ihnen (Verantwortlicher) und uns (Auftragsverarbeiter) zur Verfügung. Vorlage siehe /avv oder auf Anfrage über datenschutz@stundly.de.",
          },
          {
            title: "9. Foto-Scan (OCR) / KI-Verarbeitung",
            content: "Die Foto-Scan-Funktion verarbeitet Stundenzettel-Fotos, um Arbeitszeiten und Abwesenheiten automatisch zu extrahieren.\n\nBeim Scan des eigenen Stundenzettels werden auch Urlaubs-, Feiertags- und Krankheitstage erkannt, wenn sie auf dem Foto stehen. Krankheitstage sind Gesundheitsdaten nach Art. 9 DSGVO und werden nur mit Ihrer ausdrücklichen Einwilligung verarbeitet.\n\nBeim Foto-Scan im Firmen-Panel (Import) kann ein Foto Namen und Arbeitszeiten mehrerer Beschäftigter sowie Abwesenheitsgründe – auch das Kennzeichen „K“ (Krankheit) als Gesundheitsdatum nach Art. 9 DSGVO – enthalten. Verantwortlicher für diese Verarbeitung ist der jeweilige Arbeitgeber; er benötigt hierfür eine eigene Rechtsgrundlage (z. B. § 26 Abs. 3 BDSG i. V. m. Art. 9 Abs. 2 lit. b DSGVO oder eine ausdrückliche Einwilligung der Beschäftigten nach Art. 9 Abs. 2 lit. a DSGVO) und bestätigt deren Vorliegen vor dem Hochladen.\n\nDatenflüsse:\n• Foto → Anthropic Claude API (Vertragspartner im EWR: Anthropic Ireland Limited; Verarbeitung in den USA, Übermittlung auf Grundlage der EU-Standardvertragsklauseln) — Texterkennung. Anthropic löscht Foto und Ergebnis nach eigenen Angaben innerhalb von 30 Tagen. Länger gespeichert wird nur in Ausnahmefällen, z. B. bei Verdacht auf Verstöße gegen die Nutzungsrichtlinien (bis zu 2 Jahre) oder wenn ein Gesetz es verlangt. Keine Nutzung zum Training. Stundly selbst speichert das Foto nicht.\n• Extrahierte Werte (Datum, Beginn, Ende, Pause, Art des Tages, Notiz) → Ihre Stundly-Datenbank (EU).\n\nRechtsgrundlage beim Scan des eigenen Stundenzettels: Art. 6 (1) a DSGVO (Einwilligung), für Krankheitstage zusätzlich Art. 9 (2) a DSGVO (ausdrückliche Einwilligung). Die Einwilligung wird vor der ersten Nutzung im Foto-Scan-Dialog eingeholt und kann jederzeit widerrufen werden (Dialog nach Zustimmung → „widerrufen“ oder Browser-Storage löschen).\n\nOhne Ihre Einwilligung wird kein Foto übermittelt. Sie können Ihre Arbeitszeiten stets manuell eingeben.",
          },
          {
            title: "10. Cookies und Besuchszählung",
            content: "Cookies setzt Stundly nur für den Login (Session-Cookie, technisch notwendig). Ihre Auswahl im Cookie-Hinweis und Einstellungen wie das Farbschema speichern wir im Browser-Speicher Ihres Geräts. Werbe-Cookies und Google Analytics verwenden wir nicht.\n\nNur wenn Sie im Cookie-Hinweis „Alle akzeptieren“ wählen, laden wir Vercel Web Analytics und Vercel Speed Insights (Vercel Inc.). Damit sehen wir, welche Seiten besucht werden und wie schnell sie laden. Erfasst werden: aufgerufene Seite (ohne Parameter), Zeitpunkt, verweisende Seite, ungefährer Standort, Gerätetyp, Betriebssystem, Browser, Verbindungsart und Ladezeiten. Vercel erkennt Besucher nach eigenen Angaben nicht über Drittanbieter-Cookies, sondern über einen aus der Anfrage gebildeten Hashwert; die Sitzung wird nach 24 Stunden verworfen.\n\nRechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG (Einwilligung). Sie können die Einwilligung hier jederzeit mit Wirkung für die Zukunft widerrufen.",
          },
          {
            title: "11. Beschwerderecht",
            content: "Sie haben das Recht, sich bei einer Datenschutzbehörde zu beschweren. Zuständige Aufsichtsbehörde für den Verantwortlichen (Sitz Hannover, Niedersachsen):\n\nLandesbeauftragte für den Datenschutz Niedersachsen\nPrinzenstraße 5, 30159 Hannover\nTel.: +49 511 120-4500\nE-Mail: poststelle@lfd.niedersachsen.de",
          },
        ].map((section) => (
          <div key={section.title} className="card" style={{ padding: "22px 24px", marginBottom: 12 }}>
            <h2 style={{ fontWeight: 600, fontSize: 16, marginBottom: 12, color: "var(--text)" }}>{section.title}</h2>
            <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.9, whiteSpace: "pre-line" }}>{section.content}</p>
            {section.title.startsWith("10.") && <ConsentResetButton />}
          </div>
        ))}
      </div>
      <SiteFooter />
    </div>
  );
}
