import { createClient as createAdmin } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/rateLimit/check";
import { berlinNowLocal } from "@/lib/company/notdienstZentrale";
import { SCANS_PER_MONTH } from "@/lib/plan/entitlements";

/** Buckets mit diesem Präfix überleben den täglichen Cleanup-Cron (Monatszähler). */
export const SCAN_MONTH_PREFIX = "scan_month:";

const WINDOW_SEC = 32 * 86400; // länger als jeder Monat; der Monat selbst steht im Bucket

function bucketFor(kind: keyof typeof SCANS_PER_MONTH, id: string): string {
  return `${SCAN_MONTH_PREFIX}${kind}:${id}:${berlinNowLocal().slice(0, 7)}`;
}

/**
 * Kalendermonat-Limit für Foto-Scans (KI-Kosten): je Person bzw. je Firma.
 * Erst direkt vor dem KI-Aufruf zählen; `refund` gibt den Scan zurück, wenn nichts dabei herauskam.
 */
export async function takeMonthlyScan(kind: keyof typeof SCANS_PER_MONTH, id: string) {
  const bucket = bucketFor(kind, id);
  const limit = SCANS_PER_MONTH[kind];
  const { allowed, count } = await checkRateLimit({ bucket, limit, windowSec: WINDOW_SEC, failClosed: true });
  return {
    allowed,
    // count < limit bei Ablehnung = Datenbankfehler, nicht aufgebraucht
    error: count >= limit
      ? `Die ${limit} Foto-Scans für diesen Monat sind aufgebraucht. Ab dem 1. des nächsten Monats geht es weiter.`
      : "Foto-Scan gerade nicht möglich. Bitte später erneut versuchen.",
    refund: () => refund(bucket),
  };
}

async function refund(bucket: string): Promise<void> {
  const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { data, error } = await admin.from("rate_limit_events")
    .select("id").eq("bucket", bucket).order("id", { ascending: false }).limit(1).maybeSingle();
  const res = data ? await admin.from("rate_limit_events").delete().eq("id", data.id) : null;
  if (error || res?.error) console.error("[scan] Monatszähler nicht zurückgegeben:", error ?? res?.error);
}
