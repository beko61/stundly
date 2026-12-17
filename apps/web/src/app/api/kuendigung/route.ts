import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/rateLimit/check";
import { stripe } from "@/lib/stripe/server";
import { sendKuendigungBestaetigung, sendKuendigungIntern, type KuendigungMail } from "@/lib/email/kuendigung";
import {
  KuendigungSchema, planeVertragsende, vertragLabel, formatDatum, formatDatumZeit,
  type KuendigungInput, type Plan,
} from "@/lib/kuendigung";

const LIMIT_PER_HOUR = 5;
const WINDOW_SEC = 3600;

// Service-Role-Client: dynamische Tabellen (kuendigungen ab Migration 049)
// eslint-disable-next-line
type Admin = any;

type StripeSubRaw = {
  start_date: number;
  items: { data: { current_period_start: number; current_period_end: number }[] };
};

/** Bezahltes Abo zur Konto-E-Mail: eigenes (Plus) oder das Firmen-Abo, wenn die Person Firmen-Admin ist. */
async function findeAbo(admin: Admin, d: KuendigungInput) {
  const pattern = d.email.replace(/[\\%_]/g, "\\$&");
  const { data: prof, error } = await admin.from("profiles")
    .select("user_id, company_id, role").ilike("email", pattern).limit(1).maybeSingle();
  if (error) console.error("[/api/kuendigung] Profil-Suche:", error);
  if (!prof) return { userId: null, sub: null };

  const eigen = d.vertrag === "individual";
  if (!eigen && !(prof.company_id && prof.role === "company_admin")) return { userId: prof.user_id as string, sub: null };

  const { data: sub, error: subErr } = await admin.from("subscriptions")
    .select("id, stripe_subscription_id")
    .eq(eigen ? "user_id" : "company_id", eigen ? prof.user_id : prof.company_id)
    .not("stripe_subscription_id", "is", null)
    .in("status", ["active", "trialing", "past_due"])
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (subErr) console.error("[/api/kuendigung] Abo-Suche:", subErr);
  return { userId: prof.user_id as string, sub: (sub ?? null) as { id: string; stripe_subscription_id: string } | null };
}

/**
 * POST /api/kuendigung — Kündigung über "Verträge hier kündigen" (§ 312k BGB), ohne Login.
 * Eingang wird hier gesetzt. Ordentliche Kündigung eines gefundenen Stripe-Abos wird sofort vorgemerkt;
 * alles andere prüft info@stundly.de. Speichern und Mails dürfen fehlschlagen — die Kündigung gilt trotzdem
 * als eingegangen, der Kunde sieht seine Bestätigung auf der Seite.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage" }, { status: 400 });
  }

  // Honeypot
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true });
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0]!.trim();
  const rl = await checkRateLimit({ bucket: `kuendigung:${ip}`, limit: LIMIT_PER_HOUR, windowSec: WINDOW_SEC });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Zu viele Anfragen. Bitte später erneut versuchen oder an info@stundly.de schreiben." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  const parsed = KuendigungSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Ungültige Angaben" }, { status: 400 });
  }
  const d = parsed.data;
  const eingang = new Date();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const admin: Admin = url && key ? createAdmin(url, key, { auth: { persistSession: false } }) : null;

  let userId: string | null = null;
  let subRow: { id: string; stripe_subscription_id: string } | null = null;
  if (admin) {
    try {
      ({ userId, sub: subRow } = await findeAbo(admin, d));
    } catch (err) {
      console.error("[/api/kuendigung] Zuordnung fehlgeschlagen:", err);
    }
  }

  let plan: Plan | null = null;
  let automatisch = false;
  if (subRow && d.art === "ordentlich" && process.env.STRIPE_SECRET_KEY) {
    try {
      const s = await stripe.subscriptions.retrieve(subRow.stripe_subscription_id) as unknown as StripeSubRaw;
      const item = s.items.data[0];
      if (item) {
        plan = planeVertragsende({
          art: d.art, wirksamZum: d.wirksamZum, eingang,
          abo: { start: new Date(s.start_date * 1000), periodStart: new Date(item.current_period_start * 1000), periodEnd: new Date(item.current_period_end * 1000) },
        });
        if (plan.aktion === "periodenende") {
          await stripe.subscriptions.update(subRow.stripe_subscription_id, { cancel_at_period_end: true });
          automatisch = true;
        } else if (plan.aktion === "frist") {
          await stripe.subscriptions.update(subRow.stripe_subscription_id, {
            cancel_at: Math.floor(plan.ende.getTime() / 1000), proration_behavior: "none",
          });
          automatisch = true;
        }
      }
    } catch (err) {
      console.error("[/api/kuendigung] Stripe-Kündigung fehlgeschlagen:", err);
      plan = null;
      automatisch = false;
    }
  }

  const ende = plan?.ende ?? (d.wirksamZum ? new Date(`${d.wirksamZum}T12:00:00Z`) : null);
  const vertragsende = ende ? formatDatum(ende) : "zum frühestmöglichen Zeitpunkt";
  const hinweis = !subRow
    ? "Zu dieser E-Mail-Adresse haben wir kein kostenpflichtiges Abo gefunden. Deine Kündigung ist trotzdem eingegangen; wir prüfen sie und melden uns, falls etwas unklar ist."
    : d.art === "ausserordentlich"
      ? "Außerordentliche Kündigungen prüfen wir einzeln. Du bekommst eine Antwort per E-Mail."
      : plan?.aktion === "frist"
        ? "Im Voraus gezahlte Beträge für die Zeit nach dem Vertragsende erstatten wir anteilig."
        : automatisch
          ? "Bis zum Vertragsende kannst du Stundly wie bisher nutzen. Danach wird nichts mehr abgebucht."
          : "Wir prüfen deine Kündigung und melden uns per E-Mail.";
  const status = automatisch ? (plan?.aktion === "frist" ? "beendet_erstattung_pruefen" : "beendet") : subRow ? "pruefen" : "kein_abo";

  const mail: KuendigungMail = {
    name: d.name,
    email: d.email,
    vertrag: vertragLabel(d.vertrag),
    firma: d.firma,
    art: d.art === "ordentlich" ? "Ordentliche Kündigung" : "Außerordentliche Kündigung",
    grund: d.grund,
    wunsch: d.wirksamZum ? `zum ${formatDatum(new Date(`${d.wirksamZum}T12:00:00Z`))}` : "zum frühestmöglichen Zeitpunkt",
    eingang: formatDatumZeit(eingang),
    vertragsende,
    hinweis,
  };

  if (admin) {
    try {
      const { error } = await admin.from("kuendigungen").insert({
        created_at: eingang.toISOString(),
        name: d.name,
        email: d.email,
        bestaetigung_email: d.bestaetigungEmail,
        contract: d.vertrag,
        firma: d.firma || null,
        art: d.art,
        grund: d.grund || null,
        wirksam_zum: d.wirksamZum || null,
        vertragsende: ende ? ende.toISOString() : null,
        user_id: userId,
        subscription_id: subRow?.id ?? null,
        status,
      });
      if (error) console.error("[/api/kuendigung] Speichern fehlgeschlagen:", error);
    } catch (err) {
      console.error("[/api/kuendigung] Speichern fehlgeschlagen:", err);
    }
  }

  // Wurde ein Abo gefunden, bekommt auch die Konto-Adresse die Bestätigung (Schutz vor fremden Kündigungen)
  const empfaenger = [...new Set([d.bestaetigungEmail, ...(subRow ? [d.email] : [])])];
  let mailGesendet = true;
  try {
    await sendKuendigungBestaetigung(empfaenger, mail);
  } catch (err) {
    mailGesendet = false;
    console.error("[/api/kuendigung] Bestätigungs-Mail fehlgeschlagen:", err);
  }
  try {
    await sendKuendigungIntern(mail);
  } catch (err) {
    console.error("[/api/kuendigung] Interne Mail fehlgeschlagen:", err);
  }

  return NextResponse.json({ ok: true, ...mail, mailGesendet, eingangIso: eingang.toISOString() });
}
