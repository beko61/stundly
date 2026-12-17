import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/server";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { sendSubscriptionConfirmationEmail } from "@/lib/email/resend";
import { euro, PLAN_PRICES, type PaidPlanId } from "@/lib/pricing";
import type Stripe from "stripe";

function getAdminClient() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

// Stripe v22'de Subscription alanları farklı — unknown üzerinden erişiyoruz
type StripeSubRaw = {
  id: string;
  status: string;
  cancel_at_period_end: boolean;
  // Ab API 2025-03-31.basil steht der Zeitraum am Posten, nicht mehr am Abo
  items: { data: { price: { id: string }; current_period_start: number; current_period_end: number }[] };
  metadata: Record<string, string>;
  customer: string;
};

type StripeInvoiceRaw = {
  // Ab API 2025-03-31.basil unter parent, vorher invoice.subscription
  parent?: { subscription_details?: { subscription?: string | { id: string } | null } | null } | null;
};

// Die Datenbank (subscription_status) kennt nur active, trialing, past_due, canceled, incomplete
const STATUS_MAP: Record<string, string> = { unpaid: "past_due", paused: "past_due", incomplete_expired: "canceled" };
const dbStatus = (status: string) => STATUS_MAP[status] ?? status;

function dbPeriod(sub: StripeSubRaw) {
  const item = sub.items.data[0];
  if (!item) return {};
  return {
    current_period_start: new Date(item.current_period_start * 1000).toISOString(),
    current_period_end:   new Date(item.current_period_end   * 1000).toISOString(),
  };
}

/** Supabase wirft nicht selbst: ohne diese Prüfung gälte ein Event trotz Schreibfehler als verarbeitet. */
function check({ error }: { error: { message: string } | null }) {
  if (error) throw new Error(error.message);
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "No signature" }, { status: 400 });

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    // Konfigurationsfehler sichtbar machen — sonst sähe es aus wie eine falsche Signatur
    console.error("[stripe/webhook] STRIPE_WEBHOOK_SECRET ist nicht gesetzt");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    console.warn("[stripe/webhook] Signaturprüfung fehlgeschlagen:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const supabase = getAdminClient();

  // R1 fix — Idempotency guard.
  // Stripe retry mekanizması aynı event.id ile bir daha gelirse:
  //  - Eğer processed=true ise handler'ı yeniden çalıştırma (duplicate email
  //    + duplicate plan flip önle) → 200 early return.
  //  - Eğer henüz processed=false ise (bir önceki denemede yarıda kalmış)
  //    yeniden dene.
  const { data: existing } = await supabase
    .from("stripe_webhook_events")
    .select("processed")
    .eq("stripe_event_id", event.id)
    .maybeSingle();

  if (existing?.processed) {
    // Zaten işlenmiş — Stripe'a OK dön, tekrar retry etmesin.
    return NextResponse.json({ received: true, duplicate: true });
  }

  if (!existing) {
    // İlk defa görüyoruz — insert. Race condition olursa unique constraint
    // yakalayacak; ignore edip devam et.
    const { error: insertErr } = await supabase.from("stripe_webhook_events").insert({
      stripe_event_id: event.id,
      event_type: event.type,
      payload: event as unknown as Record<string, unknown>,
    });
    if (insertErr && !String(insertErr.message).includes("duplicate")) {
      console.error("[stripe/webhook] event insert failed:", insertErr.message);
    }
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(supabase, event.data.object as Stripe.Checkout.Session);
        break;
      case "customer.subscription.updated":
        await handleSubscriptionUpdated(supabase, event.data.object as unknown as StripeSubRaw);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(supabase, event.data.object as unknown as StripeSubRaw);
        break;
      case "invoice.payment_failed":
        await handlePaymentFailed(supabase, event.data.object as unknown as StripeInvoiceRaw);
        break;
    }

    await supabase.from("stripe_webhook_events").update({ processed: true }).eq("stripe_event_id", event.id);
  } catch (err) {
    await supabase.from("stripe_webhook_events").update({ error: String(err) }).eq("stripe_event_id", event.id);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

// Supabase service-role admin client — generic schema typing too strict for dynamic upserts.
// eslint-disable-next-line
type SupabaseAdmin = any;

async function handleCheckoutCompleted(supabase: SupabaseAdmin, session: Stripe.Checkout.Session) {
  const companyId = session.metadata?.company_id || null;
  const userId = session.metadata?.user_id || null;
  const customerId = session.customer as string;
  const subscriptionId = session.subscription as string;

  const stripeSub = await stripe.subscriptions.retrieve(subscriptionId) as unknown as StripeSubRaw;
  const priceId = stripeSub.items.data[0]?.price.id;

  const planMap: Record<string, string> = {
    [process.env.STRIPE_PRICE_INDIVIDUAL_MONTHLY ?? "x"]: "individual",
    [process.env.STRIPE_PRICE_INDIVIDUAL_YEARLY  ?? "x"]: "individual",
    [process.env.STRIPE_PRICE_TEAM_MONTHLY       ?? "x"]: "team",
    [process.env.STRIPE_PRICE_TEAM_YEARLY        ?? "x"]: "team",
    [process.env.STRIPE_PRICE_BUSINESS_MONTHLY   ?? "x"]: "business",
    [process.env.STRIPE_PRICE_BUSINESS_YEARLY    ?? "x"]: "business",
  };
  const plan = planMap[priceId ?? ""] ?? "individual";

  const row = {
    company_id: companyId,
    user_id: companyId ? null : userId,
    plan,
    status: dbStatus(stripeSub.status),
    stripe_customer_id: customerId,
    stripe_subscription_id: subscriptionId,
    stripe_price_id: priceId,
    ...dbPeriod(stripeSub),
    cancel_at_period_end: stripeSub.cancel_at_period_end,
    canceled_at: null,
    currency: "eur",
  };

  // Eine Zeile je Inhaber: die Testphase (oder ein altes Abo) wird zum bezahlten Abo
  const { data: existing, error: findErr } = await supabase.from("subscriptions").select("id")
    .eq(companyId ? "company_id" : "user_id", companyId ?? userId)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  check({ error: findErr });
  check(existing
    ? await supabase.from("subscriptions").update(row).eq("id", existing.id)
    : await supabase.from("subscriptions").insert(row));

  if (companyId) {
    check(await supabase.from("profiles").update({ plan }).eq("company_id", companyId));
  } else if (userId) {
    check(await supabase.from("profiles").update({ plan }).eq("user_id", userId));
  }

  // ── Confirmation email — sessizce yut, kritik akışı bozma ──
  try {
    let toEmail: string | null = session.customer_details?.email ?? null;
    let name: string = session.customer_details?.name ?? "Kunde";

    // company veya user profil bilgisi
    if (!toEmail || name === "Kunde") {
      if (userId) {
        const { data: prof } = await supabase.from("profiles")
          .select("email, vorname, full_name").eq("user_id", userId).maybeSingle();
        if (!toEmail) toEmail = prof?.email as string | null;
        if (name === "Kunde") name = (prof?.vorname as string | null) ?? (prof?.full_name as string | null) ?? "Kunde";
      } else if (companyId) {
        const { data: prof } = await supabase.from("profiles")
          .select("email, vorname, full_name").eq("company_id", companyId).eq("role", "company_admin").limit(1).maybeSingle();
        if (!toEmail) toEmail = prof?.email as string | null;
        if (name === "Kunde") name = (prof?.vorname as string | null) ?? (prof?.full_name as string | null) ?? "Kunde";
      }
    }

    const priceObj = stripeSub.items.data[0]?.price as unknown as { unit_amount?: number; recurring?: { interval?: string } };
    const amount = euro(priceObj?.unit_amount ? priceObj.unit_amount / 100 : 0);
    // Namen wie in der App (lib/pricing): Plus / Team / Unternehmen
    const planName = PLAN_PRICES[plan as PaidPlanId]?.name ?? PLAN_PRICES.individual.name;
    const periodEnd = new Date((stripeSub.items.data[0]?.current_period_end ?? 0) * 1000).toLocaleDateString("de-DE");

    if (toEmail) {
      await sendSubscriptionConfirmationEmail({ to: toEmail, name, planName, periodEnd, amount, interval: priceObj?.recurring?.interval ?? "month" });
    }
  } catch (err) {
    console.error("subscription email failed:", err);
  }
}

async function handleSubscriptionUpdated(supabase: SupabaseAdmin, sub: StripeSubRaw) {
  check(await supabase.from("subscriptions").update({
    status: dbStatus(sub.status),
    ...dbPeriod(sub),
    cancel_at_period_end: sub.cancel_at_period_end,
  }).eq("stripe_subscription_id", sub.id));
}

async function handleSubscriptionDeleted(supabase: SupabaseAdmin, sub: StripeSubRaw) {
  check(await supabase.from("subscriptions").update({
    status: "canceled",
    canceled_at: new Date().toISOString(),
  }).eq("stripe_subscription_id", sub.id));

  // Abo beendet → profiles.plan zurück (Gegenstück zu handleCheckoutCompleted; metadata kommt aus dem Checkout)
  const companyId = sub.metadata?.company_id || null;
  const userId = sub.metadata?.user_id || null;
  if (companyId) {
    check(await supabase.from("profiles").update({ plan: "trial" }).eq("company_id", companyId));
  } else if (userId) {
    check(await supabase.from("profiles").update({ plan: "trial" }).eq("user_id", userId));
  }
}

async function handlePaymentFailed(supabase: SupabaseAdmin, invoice: StripeInvoiceRaw) {
  const sub = invoice.parent?.subscription_details?.subscription;
  const subId = typeof sub === "string" ? sub : sub?.id;
  if (!subId) return;
  check(await supabase.from("subscriptions").update({ status: "past_due" }).eq("stripe_subscription_id", subId));
}

export const config = { api: { bodyParser: false } };
