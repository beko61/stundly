/**
 * Audit-Log (Firmen-Panel): Aktions-Schlüssel → deutsche Bezeichnung, Details aus dem Payload.
 * Reine Funktionen — Seite /company/audit und Tests.
 */

export interface AuditMeta { label: string; color: string; icon: string }

const ACTIONS: Record<string, AuditMeta> = {
  "vacation.approved":          { label: "Urlaub genehmigt",                 color: "var(--green)",  icon: "✓" },
  "vacation.rejected":          { label: "Urlaub abgelehnt",                 color: "var(--red)",    icon: "✕" },
  "employee.created":           { label: "Mitarbeiter angelegt",             color: "var(--green)",  icon: "+" },
  "employee.activated":         { label: "Mitarbeiter aktiviert",            color: "var(--green)",  icon: "+" },
  "employee.deactivated":       { label: "Mitarbeiter deaktiviert",          color: "var(--red)",    icon: "−" },
  "employee.soft_deleted":      { label: "Mitarbeiter gelöscht",             color: "var(--red)",    icon: "trash" },
  "employee.restored":          { label: "Mitarbeiter wiederhergestellt",    color: "var(--green)",  icon: "↺" },
  "employee.removed":           { label: "Mitarbeiter aus dem Team entfernt", color: "var(--orange)", icon: "−" },
  "employee.left":              { label: "Mitarbeiter ausgetreten",          color: "var(--orange)", icon: "−" },
  "employee.contract_updated":  { label: "Vertragsdaten geändert",           color: "var(--accent2)", icon: "pencil" },
  "invitation.created":         { label: "Einladungslink erstellt",          color: "var(--accent2)", icon: "+" },
  "entry.corrected":            { label: "Zeiteintrag korrigiert",           color: "var(--accent2)", icon: "pencil" },
  "entries.imported":           { label: "Zeiten per Foto-Import übernommen", color: "var(--accent2)", icon: "camera" },
  "entries.year_filled":        { label: "Jahr mit Standardzeiten gefüllt",  color: "var(--accent2)", icon: "+" },
  "entries.year_fill_removed":  { label: "Jahresfüllung entfernt",           color: "var(--orange)", icon: "−" },
  "month.approved":             { label: "Monat freigegeben",                color: "var(--green)",  icon: "✓" },
  "month.reopened":             { label: "Monat wieder geöffnet",            color: "var(--orange)", icon: "↺" },
  "notdienst.marked_transferred": { label: "Notdienst als überwiesen markiert", color: "var(--green)", icon: "✓" },
  "notdienst.marked_unpaid":    { label: "Notdienst als offen markiert",     color: "var(--orange)", icon: "↺" },
  "notdienst.payment_confirmed": { label: "Notdienst-Zahlung bestätigt",     color: "var(--green)",  icon: "✓" },
  "notdienst.payment_disputed": { label: "Notdienst-Zahlung nicht erhalten", color: "var(--red)",    icon: "✕" },
  "notdienst.rota_updated":     { label: "Notdienst-Plan geändert",          color: "var(--accent2)", icon: "siren" },
  "lohn.sent_to_steuerberater": { label: "Lohn-Vorbereitung an Steuerberater gesendet", color: "var(--accent2)", icon: "✓" },
  "company.settings_updated":   { label: "Firmeneinstellungen geändert",     color: "var(--accent2)", icon: "pencil" },
};

/** Unbekannte Schlüssel: neutral "Sonstige Änderung" statt Rohtext */
export function auditMeta(action: string): AuditMeta {
  return ACTIONS[action] ?? { label: "Sonstige Änderung", color: "var(--muted)", icon: "•" };
}

/** "2027-03-02" (auch mit Uhrzeit) → "02.03.2027"; sonst unverändert */
export function dateDE(v: unknown): string {
  const s = String(v ?? "");
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : s;
}

const MONTHS = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const num = (v: unknown) => String(v).replace(".", ",");

function contractPart(label: string, before: unknown, after: unknown, fmt: (v: unknown) => string): string | null {
  const f = (v: unknown) => (v === null || v === undefined ? "selbst gepflegt" : fmt(v));
  if (before === undefined) return after === null || after === undefined ? null : `${label} ${f(after)}`;
  if (before === after) return null;
  return `${label} ${f(before)} → ${f(after)}`;
}

/** Zusatzinfos je Aktion (ohne Namen — die zeigt die Seite selbst) */
export function auditDetails(action: string, payload: Record<string, unknown> | null): string[] {
  const p = payload ?? {};
  const out: string[] = [];
  if (action.startsWith("vacation.") && p["start_date"]) {
    out.push(`${dateDE(p["start_date"])} – ${dateDE(p["end_date"] ?? "")}`);
  }
  if (p["rejection_reason"]) out.push(`„${String(p["rejection_reason"]).slice(0, 60)}“`);
  if (action === "employee.contract_updated") {
    const b = (p["before"] ?? undefined) as Record<string, unknown> | undefined;
    const parts = [
      contractPart("Wochenstunden", b?.["weekly_hours"], p["weekly_hours"], (v) => `${num(v)} h`),
      contractPart("Urlaubstage", b?.["vacation_days"], p["vacation_days"], (v) => String(v)),
      contractPart("Beginn", b?.["start_date"], p["start_date"], dateDE),
    ].filter((x): x is string => !!x);
    if (parts.length) out.push(parts.join(", "));
  }
  if (action === "invitation.created" && p["email"]) out.push(String(p["email"]));
  if ((action.startsWith("notdienst.") || action === "entry.corrected") && p["date"]) out.push(dateDE(p["date"]));
  if (action === "entry.corrected" && p["reason"]) out.push(`„${String(p["reason"]).slice(0, 60)}“`);
  if ((action.startsWith("month.") || action === "lohn.sent_to_steuerberater") && p["month"] && p["year"]) {
    out.push(`${MONTHS[Number(p["month"]) - 1] ?? p["month"]} ${p["year"]}`);
  }
  if (action.startsWith("entries.year_") && p["year"]) out.push(String(p["year"]));
  return out;
}
