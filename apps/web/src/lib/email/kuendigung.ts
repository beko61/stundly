import { sendEmail, esc, subj } from "@/lib/email/resend";
import { KUENDIGUNG_INFO_EMAIL } from "@/lib/kuendigung";

const FROM = "Stundly <noreply@stundly.de>";

/** Alles, was die Bestätigung nach § 312k Abs. 4 BGB enthalten muss: Inhalt, Zugang, Vertragsende */
export interface KuendigungMail {
  name: string;
  email: string;
  vertrag: string;
  firma: string;
  art: string;
  grund: string;
  wunsch: string;
  eingang: string;
  vertragsende: string;
  hinweis: string;
}

function zeilen(k: KuendigungMail): [string, string][] {
  const z: [string, string][] = [
    ["Name", k.name],
    ["E-Mail des Stundly-Kontos", k.email],
    ["Vertrag", k.vertrag],
  ];
  if (k.firma) z.push(["Firma", k.firma]);
  z.push(["Art der Kündigung", k.art]);
  if (k.grund) z.push(["Kündigungsgrund", k.grund]);
  z.push(
    ["Gewünschter Zeitpunkt", k.wunsch],
    ["Eingang der Kündigung", k.eingang],
    ["Vertragsende", k.vertragsende],
  );
  return z;
}

function html(titel: string, einleitung: string, k: KuendigungMail): string {
  const rows = zeilen(k).map(([l, v]) => `
        <tr>
          <td style="padding: 6px 12px 6px 0; color: #5a6570; font-size: 13px; vertical-align: top; white-space: nowrap;">${esc(l)}</td>
          <td style="padding: 6px 0; font-size: 14px; color: #232b33;">${esc(v).replace(/\n/g, "<br/>")}</td>
        </tr>`).join("");
  return `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; background: #f5f5f0; color: #232b33; padding: 32px 28px; border-radius: 16px;">
        <div style="color: #2f5f8f; font-weight: 600; font-size: 14px; letter-spacing: 3px; margin-bottom: 24px;">STUNDLY · KÜNDIGUNG</div>
        <h1 style="font-size: 20px; margin: 0 0 12px;">${esc(titel)}</h1>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 18px;">${esc(einleitung)}</p>
        <div style="background: #fcfcf9; border: 1px solid #d5d8d0; border-radius: 12px; padding: 14px 16px; margin-bottom: 18px;">
          <table style="border-collapse: collapse; width: 100%;">${rows}
          </table>
        </div>
        ${k.hinweis ? `<p style="font-size: 13px; line-height: 1.6; color: #5a6570; margin: 0 0 18px;">${esc(k.hinweis)}</p>` : ""}
        <p style="font-size: 12px; color: #5a6570; margin: 0;">Fragen? Schreib an ${KUENDIGUNG_INFO_EMAIL}.</p>
      </div>`;
}

/** Bestätigung an den Kunden (Textform, § 312k Abs. 4 BGB) */
export async function sendKuendigungBestaetigung(to: string[], k: KuendigungMail) {
  return sendEmail({
    from: FROM,
    to,
    replyTo: KUENDIGUNG_INFO_EMAIL,
    subject: subj(`Deine Kündigung bei Stundly ist eingegangen (${k.eingang})`),
    html: html(
      "Deine Kündigung ist eingegangen",
      `Hallo ${k.name}, wir bestätigen den Eingang deiner Kündigung mit folgendem Inhalt:`,
      k,
    ),
  });
}

/** Benachrichtigung an Stundly */
export async function sendKuendigungIntern(k: KuendigungMail) {
  return sendEmail({
    from: FROM,
    to: KUENDIGUNG_INFO_EMAIL,
    replyTo: k.email,
    subject: subj(`[Stundly Kündigung] ${k.vertrag} · ${k.art} · ${k.email}`),
    html: html("Neue Kündigung", "Über die Schaltfläche \"Verträge hier kündigen\" ist eine Kündigung eingegangen:", k),
  });
}
