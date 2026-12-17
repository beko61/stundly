/**
 * Kündigung über die Schaltfläche "Verträge hier kündigen" (§ 312k BGB).
 * Validierung und Berechnung des Vertragsendes — rein, ohne Supabase/Stripe, damit testbar.
 * Benutzt von app/api/kuendigung/route.ts und app/kuendigen/KuendigungForm.tsx.
 */
import { z } from "zod";
import { PLAN_PRICES, type PaidPlanId } from "@/lib/pricing";

export const KUENDIGUNG_INFO_EMAIL = "info@stundly.de";

export const VERTRAEGE = ["individual", "team", "business"] as const satisfies readonly PaidPlanId[];
export type Vertrag = (typeof VERTRAEGE)[number];

export const vertragLabel = (v: Vertrag) => PLAN_PRICES[v].name;

export const KuendigungSchema = z
  .object({
    art: z.enum(["ordentlich", "ausserordentlich"], { errorMap: () => ({ message: "Bitte wähle die Art der Kündigung." }) }),
    grund: z.string().trim().max(2000, "Der Kündigungsgrund ist zu lang (max. 2000 Zeichen).").optional().default(""),
    name: z.string().trim().min(2, "Bitte gib deinen Namen an.").max(200, "Name zu lang."),
    email: z.string().trim().toLowerCase().email("Bitte gib die E-Mail-Adresse deines Stundly-Kontos an.").max(254),
    vertrag: z.enum(VERTRAEGE, { errorMap: () => ({ message: "Bitte wähle den Vertrag, den du kündigen willst." }) }),
    firma: z.string().trim().max(200, "Firmenname zu lang.").optional().default(""),
    /** "" = zum frühestmöglichen Zeitpunkt (§ 312k Abs. 5 BGB), sonst YYYY-MM-DD */
    wirksamZum: z
      .string()
      .trim()
      .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Bitte gib ein gültiges Datum an.")
      .optional()
      .default(""),
    bestaetigungEmail: z.string().trim().toLowerCase().email("Bitte gib eine E-Mail-Adresse für die Bestätigung an.").max(254),
  })
  .superRefine((d, ctx) => {
    if (d.art === "ausserordentlich" && d.grund.length < 3) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["grund"], message: "Bitte gib bei einer außerordentlichen Kündigung den Grund an." });
    }
  });

export type KuendigungInput = z.infer<typeof KuendigungSchema>;

/** Datum/Uhrzeit für Bestätigungen, immer deutsche Zeit: "17.12.2026, 14:03 Uhr" */
export function formatDatumZeit(d: Date): string {
  return d.toLocaleString("de-DE", {
    timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  }) + " Uhr";
}

export function formatDatum(d: Date): string {
  return d.toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric" });
}

/** YYYY-MM-DD in deutscher Zeit */
export function berlinTag(d: Date): string {
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
}

/** Ein Monat später; fehlt der Tag im Zielmonat, der letzte Tag des Monats (31.01. → 28./29.02.). */
export function plusEinMonat(d: Date): Date {
  const r = new Date(d.getTime());
  const tag = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + 1);
  const letzter = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(tag, letzter));
  return r;
}

export interface AboZeitraum {
  /** Beginn des Abos (Stripe start_date) */
  start: Date;
  periodStart: Date;
  periodEnd: Date;
}

export type Plan =
  /** Abo endet am Ende der laufenden Periode (Stripe cancel_at_period_end) */
  | { aktion: "periodenende"; ende: Date }
  /** Abo endet vor dem Periodenende (Verlängerung auf unbestimmte Zeit, Frist ein Monat); Rest anteilig erstatten */
  | { aktion: "frist"; ende: Date }
  /** Nicht automatisch: außerordentlich oder Wunschdatum nach dem frühestmöglichen Termin */
  | { aktion: "pruefen"; ende: Date | null };

/**
 * Wann endet das Abo bei dieser Kündigung? (AGB § 7)
 * - In der ersten Laufzeit: zum Ende der Laufzeit.
 * - Nach einer Verlängerung: jederzeit mit einer Frist von einem Monat — höchstens bis zum Periodenende.
 * - Wunschdatum vor dem frühestmöglichen Termin: frühestmöglicher Termin. Danach: manuell (keine automatische Abbuchung riskieren).
 */
export function planeVertragsende(i: { art: KuendigungInput["art"]; wirksamZum: string; eingang: Date; abo: AboZeitraum }): Plan {
  if (i.art === "ausserordentlich") return { aktion: "pruefen", ende: i.wirksamZum ? new Date(`${i.wirksamZum}T12:00:00Z`) : null };

  // Verlängert, wenn die laufende Periode mehr als einen Tag nach Abo-Beginn startet
  const verlaengert = i.abo.periodStart.getTime() - i.abo.start.getTime() > 86400000;
  const frist = plusEinMonat(i.eingang);
  const frueheste = verlaengert && frist < i.abo.periodEnd
    ? { aktion: "frist" as const, ende: frist }
    : { aktion: "periodenende" as const, ende: i.abo.periodEnd };

  if (i.wirksamZum && i.wirksamZum > berlinTag(frueheste.ende)) {
    return { aktion: "pruefen", ende: new Date(`${i.wirksamZum}T12:00:00Z`) };
  }
  return frueheste;
}
