import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/rateLimit/check";
import { deletableRanges } from "@/lib/account/deletableRanges";

// Destructive: tüm zaman/entry verilerini siler. Günde 3 attempt yeterli
// (yanlışlıkla iki kere basınca 2. erişim reddedilmez; ama serial abuse önlenir).
const RESET_DATA_LIMIT_PER_DAY = 3;
const RESET_DATA_WINDOW_SEC    = 86400;

/**
 * Kullanıcının tüm zaman/giriş verilerini siler — ama hesabı, profil bilgilerini
 * ve Lohn-Einstellungen'i korur. Yanlış import / test sonrası temizlik için.
 *
 * Siler:
 *   time_entries · notdienst_entries · vacation_requests · salary_records
 *
 * Saklar:
 *   profiles · salary_settings · auth.users · audit_log
 *
 * Onay: client tarafında modal + "LÖSCHEN" yazma + body.confirm === "LÖSCHEN".
 * Audit-log'a yazılır (DSGVO + güvenlik için iz bırakır).
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });
  }

  // Rate limit — destructive, günde 3
  const rl = await checkRateLimit({
    bucket:    `reset_data:${user.id}`,
    limit:     RESET_DATA_LIMIT_PER_DAY,
    windowSec: RESET_DATA_WINDOW_SEC,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Zu viele Löschversuche. Bitte später erneut." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  // Onay metni kontrolü — yanlış POST koruması
  let confirm: string | undefined;
  try {
    const body = await req.json() as { confirm?: string };
    confirm = body.confirm;
  } catch {
    return NextResponse.json({ error: "Body fehlt" }, { status: 400 });
  }
  if (confirm !== "LÖSCHEN") {
    return NextResponse.json(
      { error: "Bestätigung fehlt. Tippe LÖSCHEN ein, um fortzufahren." },
      { status: 400 }
    );
  }

  const admin = createAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Firmen-Mitarbeiter: Zeiten sind Unterlagen des Arbeitgebers (Aufbewahrung, freigegebene Monate)
  // → nicht selbst löschbar. Nur Einzelnutzer ohne Firma.
  const { data: prof } = await admin
    .from("profiles").select("company_id").eq("user_id", user.id).maybeSingle();
  if (prof?.company_id) {
    return NextResponse.json(
      { error: "In einer Firma kannst du deine Zeiten nicht selbst zurücksetzen. Bitte wende dich an deinen Arbeitgeber." },
      { status: 403 },
    );
  }

  // Frühere Firmen: Einträge aus der Zeit der Zugehörigkeit und freigegebene Monate bleiben
  // (Unterlagen des Arbeitgebers). Gelöscht wird nur in den Lücken dazwischen.
  const gaps = await deletableRanges(admin, user.id);
  if (!gaps) {
    return NextResponse.json({ error: "Löschen gerade nicht möglich. Bitte später erneut." }, { status: 500 });
  }

  const tables = [
    { t: "time_entries",      col: "date" },
    { t: "notdienst_entries", col: "date" },
    { t: "vacation_requests", col: "start_date" },
    { t: "salary_records",    col: null },   // eigene Notizen ohne Datum — vollständig
  ] as const;

  const counts: Record<string, number> = {};
  for (const { t, col } of tables) {
    counts[t] = 0;
    for (const g of col ? gaps : [{ from: null, to: null }]) {
      let q = admin.from(t).delete({ count: "exact" }).eq("user_id", user.id);
      if (col && g.from) q = q.gte(col, g.from);
      if (col && g.to)   q = q.lte(col, g.to);
      const { error, count } = await q;
      if (error) {
        return NextResponse.json(
          { error: `Fehler beim Löschen aus ${t}: ${error.message}`, counts },
          { status: 500 }
        );
      }
      counts[t] = (counts[t] ?? 0) + (count ?? 0);
    }
  }

  // Audit log (DSGVO + sorumluluğu izle)
  await admin.from("audit_log").insert({
    actor_user_id: user.id,
    action: "data_reset",
    resource_type: "user_time_data",
  });

  const total = Object.values(counts).reduce((s, c) => s + c, 0);
  return NextResponse.json({ success: true, deleted: counts, total });
}
