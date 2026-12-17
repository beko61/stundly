import { Resend } from "resend";
import { TRIAL_DAYS } from "@/lib/plan/entitlements";
import { BETA_DISCOUNT_PCT } from "@/lib/pricing";

const FROM = "Stundly <noreply@stundly.de>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

let _resend: Resend | null = null;
function getResend(): Resend {
  if (!_resend) {
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      throw new Error("RESEND_API_KEY ist nicht konfiguriert");
    }
    _resend = new Resend(key);
  }
  return _resend;
}
type SendPayload = Parameters<Resend["emails"]["send"]>[0];

/** Resend antwortet mit Fehlerobjekt statt zu werfen — hier als echter Fehler. */
export class EmailSendError extends Error {
  constructor(message: string, readonly code: string, readonly statusCode: number | null) {
    super(message);
    this.name = "EmailSendError";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Pause zwischen Massen-Mails: Resend erlaubt standardmäßig 2 Anfragen pro Sekunde. */
export const MAIL_PAUSE_MS = 600;

/**
 * E-Mail senden und das Ergebnis prüfen. resend v6 wirft bei Fehlern nicht, sondern liefert
 * `{ error }` (ungültige Adresse, Kontingent, 429 …) — ohne Prüfung gälte die Mail als gesendet.
 * Wirft EmailSendError; bei 429 (Ratenlimit) einmal nach 1 s erneut versuchen.
 */
export async function sendEmail(payload: SendPayload): Promise<{ id: string }> {
  for (let attempt = 0; ; attempt++) {
    const { data, error } = await getResend().emails.send(payload);
    if (!error) return { id: data?.id ?? "" };
    const rateLimited = error.statusCode === 429 || error.name === "rate_limit_exceeded";
    if (rateLimited && attempt === 0) {
      await sleep(1000);
      continue;
    }
    throw new EmailSendError(error.message, error.name, error.statusCode);
  }
}

// Çalışan davet maili
// Werte aus Nutzer-/Firmeneingaben nie roh ins HTML (Firmenname "<a href=…>" → Phishing-Link von noreply@stundly.de)
export function esc(s: string | number | null | undefined): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
/** Betreff: keine Zeilenumbrüche (Header-Injection), max. 200 Zeichen */
export function subj(s: string): string {
  return s.replace(/[\r\n]+/g, " ").slice(0, 200);
}

export async function sendInvitationEmail({
  to,
  companyName,
  inviterName,
  token,
  role,
}: {
  to: string;
  companyName: string;
  inviterName: string;
  token: string;
  role: string;
}) {
  const inviteUrl = `${APP_URL}/join/${encodeURIComponent(token)}`;
  const roleLabel = role === "company_admin" ? "Administrator" : "Mitarbeiter";

  return sendEmail({
    from: FROM,
    to,
    subject: subj(`Einladung zu ${companyName} auf Stundly`),
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; background: #f5f5f0; color: #232b33; padding: 40px 32px; border-radius: 16px;">
        <div style="color: #2f5f8f; font-weight: 600; font-size: 18px; letter-spacing: 3px; margin-bottom: 32px;">STUNDLY</div>

        <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 12px;">
          Du wurdest eingeladen
        </h1>
        <p style="color: #5a6570; font-size: 14px; line-height: 1.7; margin-bottom: 24px;">
          <strong style="color: #232b33;">${esc(inviterName)}</strong> hat dich eingeladen, dem Unternehmen
          <strong style="color: #232b33;"> ${esc(companyName)}</strong> als <strong style="color: #232b33;">${roleLabel}</strong> beizutreten.
        </p>

        <a href="${inviteUrl}" style="display: inline-block; background: #2f5f8f; color: #fcfcf9; padding: 14px 28px; border-radius: 10px; font-weight: 700; text-decoration: none; font-size: 15px; margin-bottom: 24px;">
          Einladung annehmen
        </a>

        <p style="color: #5a6570; font-size: 12px; margin-top: 24px; border-top: 1px solid #d5d8d0; padding-top: 16px;">
          Dieser Link ist 7 Tage gültig. Falls du diese Einladung nicht erwartet hast, kannst du diese E-Mail ignorieren.<br/>
          <a href="${APP_URL}/impressum" style="color: #2f5f8f;">Impressum</a> ·
          <a href="${APP_URL}/datenschutz" style="color: #2f5f8f;">Datenschutz</a>
        </p>
      </div>
    `,
  });
}

// Hoşgeldin maili (kayıt sonrası) — Beta-Phase Variant
export async function sendWelcomeEmail({
  to,
  name,
  plan,
}: {
  to: string;
  name: string;
  plan: "individual" | "company";
}) {
  const isCompany = plan === "company";
  const { BETA_MODE, BETA_END_DATE_LABEL, betaDaysRemaining } = await import("../beta");
  const isBeta = BETA_MODE;
  const daysLeft = betaDaysRemaining();

  return sendEmail({
    from: FROM,
    to,
    subject: isBeta
      ? `Willkommen bei Stundly – kostenlos bis ${BETA_END_DATE_LABEL}!`
      : "Willkommen bei Stundly!",
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; background: #f5f5f0; color: #232b33; padding: 40px 32px; border-radius: 16px;">
        <div style="color: #2f5f8f; font-weight: 600; font-size: 18px; letter-spacing: 3px; margin-bottom: 32px;">STUNDLY</div>

        <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 12px;">Willkommen, ${esc(name)}!</h1>

        ${isBeta ? `
        <div style="background: rgba(47,95,143,0.18); border: 1px solid rgba(47,95,143,0.4); border-radius: 12px; padding: 18px 20px; margin-bottom: 20px;">
          <p style="font-size: 13px; font-weight: 600; color: #2f5f8f; letter-spacing: 1px; margin: 0 0 8px;">Frühstarter</p>
          <p style="color: #232b33; font-size: 14px; line-height: 1.7; margin: 0;">
            Du bekommst <strong>alle Funktionen komplett kostenlos</strong> — bis zum
            <strong>${BETA_END_DATE_LABEL}</strong> (noch ${daysLeft} Tage).
            Keine Kreditkarte, keine versteckten Kosten.
          </p>
        </div>
        <p style="color: #5a6570; font-size: 14px; line-height: 1.7; margin-bottom: 24px;">
          Als Dankeschön fürs frühe Mitmachen zahlst du nach dem ${BETA_END_DATE_LABEL} <strong style="color: #2f5f8f;">dauerhaft ${BETA_DISCOUNT_PCT} % weniger</strong>
          für den Plan deiner Wahl.
        </p>
        ` : `
        <p style="color: #5a6570; font-size: 14px; line-height: 1.7; margin-bottom: 24px;">
          Dein Konto ist jetzt aktiv. Du nutzt <strong style="color: #2f5f8f;">Plus ${TRIAL_DAYS} Tage kostenlos</strong> – ohne Kreditkarte, endet automatisch. Danach geht es mit Basic kostenlos weiter.
        </p>
        `}

        ${isCompany ? `
        <div style="background: #fcfcf9; border: 1px solid #d5d8d0; border-radius: 12px; padding: 18px; margin-bottom: 24px;">
          <p style="font-weight: 700; margin-bottom: 8px; font-size: 14px;">Nächste Schritte für dein Unternehmen:</p>
          <ul style="color: #5a6570; font-size: 13px; line-height: 2; padding-left: 16px;">
            <li>Mitarbeiter ins Admin-Panel einladen</li>
            <li>Arbeitszeitregeln konfigurieren</li>
            <li>Mobile App auf dem Handy installieren (PWA)</li>
          </ul>
        </div>
        ` : ""}

        <a href="${APP_URL}/dashboard" style="display: inline-block; background: #2f5f8f; color: #fcfcf9; padding: 14px 28px; border-radius: 10px; font-weight: 700; text-decoration: none; font-size: 15px;">
          Zum Dashboard →
        </a>

        ${isBeta ? `
        <p style="color: #5a6570; font-size: 12px; margin-top: 28px; line-height: 1.6;">
          Du hast eine Idee oder einen Fehler gefunden? Antworte einfach auf diese Mail —
          ich freue mich über jedes Feedback.<br>
          <em>— Yusuf Bektas, Gründer</em>
        </p>
        ` : ""}

        <p style="color: #5a6570; font-size: 11px; margin-top: 32px; border-top: 1px solid #d5d8d0; padding-top: 16px;">
          Stundly · Daten in Deutschland (EU) ·
          <a href="${APP_URL}/datenschutz" style="color: #2f5f8f;">Datenschutz</a> ·
          <a href="${APP_URL}/impressum" style="color: #2f5f8f;">Impressum</a>
        </p>
      </div>
    `,
  });
}

// Urlaubsantrag Entscheidung (Genehmigt/Abgelehnt) maili
export async function sendVacationDecisionEmail({
  to,
  employeeName,
  decision,
  startDate,
  endDate,
  daysCount,
  urlaubArt,
  rejectionReason,
  decidedByName,
}: {
  to: string;
  employeeName: string;
  decision: "approved" | "rejected";
  startDate: string;       // YYYY-MM-DD
  endDate:   string;
  daysCount: number;
  urlaubArt: string | null;
  rejectionReason?: string | null;
  decidedByName: string;
}) {
  const isApproved = decision === "approved";
  const accent     = isApproved ? "#35704f" : "#a8433d";
  const title      = isApproved ? "Urlaubsantrag genehmigt" : "Urlaubsantrag abgelehnt";
  const subject    = isApproved
    ? `Dein Urlaubsantrag wurde genehmigt`
    : `Dein Urlaubsantrag wurde abgelehnt`;

  function fmt(iso: string): string {
    const [y, m, d] = iso.split("-");
    return `${d}.${m}.${y}`;
  }

  return sendEmail({
    from: FROM,
    to,
    subject,
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; background: #f5f5f0; color: #232b33; padding: 40px 32px; border-radius: 16px;">
        <div style="color: #2f5f8f; font-weight: 600; font-size: 18px; letter-spacing: 3px; margin-bottom: 32px;">STUNDLY</div>

        <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 12px;">${title}</h1>
        <p style="color: #5a6570; font-size: 14px; line-height: 1.7; margin-bottom: 24px;">
          Hallo ${esc(employeeName)}, dein Urlaubsantrag wurde von <strong style="color: #232b33;">${esc(decidedByName)}</strong>
          ${isApproved ? "<strong style=\"color: #35704f;\">genehmigt</strong>" : "<strong style=\"color: #a8433d;\">abgelehnt</strong>"}.
        </p>

        <div style="background: #fcfcf9; border: 1px solid #d5d8d0; border-left: 3px solid ${accent}; border-radius: 12px; padding: 18px; margin-bottom: 24px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
            <span style="color: #5a6570;">Zeitraum</span>
            <span style="font-weight: 700;">${esc(fmt(startDate))} – ${esc(fmt(endDate))}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
            <span style="color: #5a6570;">Arbeitstage</span>
            <span style="font-weight: 700;">${esc(daysCount)} Tage</span>
          </div>
          ${urlaubArt ? `
          <div style="display: flex; justify-content: space-between; font-size: 13px;">
            <span style="color: #5a6570;">Urlaubsart</span>
            <span style="font-weight: 700;">${esc(urlaubArt)}</span>
          </div>
          ` : ""}
        </div>

        ${!isApproved && rejectionReason ? `
        <div style="background: rgba(168,67,61,0.08); border: 1px solid rgba(168,67,61,0.25); border-radius: 12px; padding: 14px 18px; margin-bottom: 24px;">
          <p style="font-size: 12px; color: #a8433d; font-weight: 600; letter-spacing: 1px; margin: 0 0 6px;">BEGRÜNDUNG</p>
          <p style="font-size: 13px; color: #232b33; line-height: 1.6; margin: 0;">${esc(rejectionReason).replace(/\n/g, "<br/>")}</p>
        </div>
        ` : ""}

        <a href="${APP_URL}/vacation" style="display: inline-block; background: #2f5f8f; color: #fcfcf9; padding: 14px 28px; border-radius: 10px; font-weight: 700; text-decoration: none; font-size: 15px;">
          Zu meinen Anträgen →
        </a>

        <p style="color: #5a6570; font-size: 11px; margin-top: 32px; border-top: 1px solid #d5d8d0; padding-top: 16px;">
          Stundly · Daten in Deutschland (EU)
        </p>
      </div>
    `,
  });
}

// Kontakt-Form mesajı (site içi /kontakt formu → operatöre)
export async function sendContactFormEmail({
  fromName,
  fromEmail,
  subject,
  message,
  meta,
}: {
  fromName:  string;
  fromEmail: string;
  subject:   string;
  message:   string;
  meta?:     { ip?: string; userAgent?: string; referer?: string };
}) {
  const to = process.env.SUPPORT_TO_EMAIL;
  if (!to) throw new Error("SUPPORT_TO_EMAIL ist nicht konfiguriert");

  const safeBody = esc(message).replace(/\n/g, "<br/>");

  return sendEmail({
    from: FROM,
    to,
    replyTo: fromEmail,
    subject: subj(`[Stundly Kontakt] ${subject || "Neue Nachricht"}`),
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; background: #f5f5f0; color: #232b33; padding: 32px 28px; border-radius: 16px;">
        <div style="color: #2f5f8f; font-weight: 600; font-size: 14px; letter-spacing: 3px; margin-bottom: 24px;">STUNDLY · KONTAKT</div>

        <div style="background: #fcfcf9; border: 1px solid #d5d8d0; border-radius: 12px; padding: 14px 16px; margin-bottom: 18px;">
          <div style="font-size: 11px; color: #5a6570; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Von</div>
          <div style="font-size: 14px; font-weight: 700;">${esc(fromName)}</div>
          <div style="font-size: 12px; color: #2f5f8f; margin-top: 2px;">${esc(fromEmail)}</div>
        </div>

        <div style="background: #fcfcf9; border: 1px solid #d5d8d0; border-radius: 12px; padding: 14px 16px; margin-bottom: 18px;">
          <div style="font-size: 11px; color: #5a6570; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Betreff</div>
          <div style="font-size: 14px; font-weight: 700;">${esc(subject || "(kein Betreff)")}</div>
        </div>

        <div style="background: #fcfcf9; border: 1px solid #d5d8d0; border-left: 3px solid #2f5f8f; border-radius: 12px; padding: 16px 18px; margin-bottom: 18px;">
          <div style="font-size: 11px; color: #5a6570; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">Nachricht</div>
          <div style="font-size: 14px; line-height: 1.7; color: #232b33;">${safeBody}</div>
        </div>

        ${meta ? `
        <div style="font-size: 10px; color: #5a6570; line-height: 1.6; border-top: 1px solid #d5d8d0; padding-top: 12px;">
          ${meta.ip      ? `<div>IP: ${esc(meta.ip)}</div>` : ""}
          ${meta.referer ? `<div>Ref: ${esc(meta.referer)}</div>` : ""}
          ${meta.userAgent ? `<div>UA: ${esc(meta.userAgent.slice(0, 200))}</div>` : ""}
        </div>
        ` : ""}

        <p style="color: #5a6570; font-size: 11px; margin-top: 18px;">
          Antworten geht direkt an ${esc(fromEmail)} (Reply-To gesetzt).
        </p>
      </div>
    `,
  });
}

// Abonelik başladı maili
export async function sendSubscriptionConfirmationEmail({
  to,
  name,
  planName,
  periodEnd,
  amount,
  interval = "month",
}: {
  to: string;
  name: string;
  planName: string;
  periodEnd: string;
  /** fertig formatiert, z. B. "9,99 €" */
  amount: string;
  /** Stripe recurring.interval: "month" | "year" */
  interval?: string;
}) {
  return sendEmail({
    from: FROM,
    to,
    subject: subj(`Dein Stundly ${planName}-Abonnement ist aktiv`),
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; background: #f5f5f0; color: #232b33; padding: 40px 32px; border-radius: 16px;">
        <div style="color: #2f5f8f; font-weight: 600; font-size: 18px; letter-spacing: 3px; margin-bottom: 32px;">STUNDLY</div>

        <h1 style="font-size: 24px; font-weight: 600; margin-bottom: 12px;">Abonnement aktiv</h1>
        <p style="color: #5a6570; font-size: 14px; line-height: 1.7; margin-bottom: 24px;">
          Hallo ${esc(name)}, dein <strong style="color: #232b33;">${esc(planName)}</strong>-Abonnement ist jetzt aktiv.
        </p>

        <div style="background: #fcfcf9; border: 1px solid #d5d8d0; border-radius: 12px; padding: 18px; margin-bottom: 24px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
            <span style="color: #5a6570;">Plan</span>
            <span style="font-weight: 700;">${esc(planName)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px;">
            <span style="color: #5a6570;">Betrag</span>
            <span style="font-weight: 700;">${esc(amount)} / ${interval === "year" ? "Jahr" : "Monat"}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 13px;">
            <span style="color: #5a6570;">Nächste Zahlung</span>
            <span style="font-weight: 700;">${esc(periodEnd)}</span>
          </div>
        </div>

        <p style="color: #5a6570; font-size: 12px; margin-bottom: 8px;">
          Endpreis · gemäß § 19 UStG ohne Umsatzsteuer (Kleinunternehmer-Regelung).
        </p>
        <p style="color: #5a6570; font-size: 12px;">
          Rechnungen und Abonnementverwaltung findest du in deinem <a href="${APP_URL}/company/billing" style="color: #2f5f8f;">Abrechnungsbereich</a>.
        </p>
      </div>
    `,
  });
}
