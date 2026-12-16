import { NextResponse } from "next/server";
import { createClient as createAdmin } from "@supabase/supabase-js";
import type { TimeEntry } from "@workly/shared";
import { computeWeeklyDigestStats, sendWeeklyDigestEmail, weeklyDigestFetchFrom } from "@/lib/email/weeklyDigest";
import { fetchAllRows, fetchForUsers } from "@/lib/email/fetchRows";
import { MAIL_PAUSE_MS } from "@/lib/email/resend";

/**
 * Weekly Digest Cron — her Pazartesi 06:00 UTC.
 *
 * Sadece `profiles.weekly_digest_enabled=true` olan aktif kullanıcılara
 * geçen haftanın özet mailini gönderir.
 *
 * Autorization: Bearer $CRON_SECRET (DSGVO cron ile aynı).
 *
 * Rate limiting: her mail arasında MAIL_PAUSE_MS (600 ms; Resend varsayılan 2 istek/sn,
 * 429'da sendEmail bir kez yeniden dener). ~450 user için 270s < 300s (Vercel cap).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const SKIPPED  = "empty week — skipped";
const NO_EMAIL = "no email — skipped";

interface DigestResult {
  user_id: string;
  ok:      boolean;
  error?:  string;
}

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return NextResponse.json({ error: "CRON_SECRET fehlt" }, { status: 500 });

  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (token !== cronSecret) return NextResponse.json({ error: "Nicht berechtigt" }, { status: 401 });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRole) {
    return NextResponse.json({ error: "Supabase-Konfiguration fehlt" }, { status: 500 });
  }

  const admin = createAdmin(supabaseUrl, serviceRole, { auth: { persistSession: false } });
  const now = new Date();
  const nowIso = now.toISOString();
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const todayISO = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

  // 1. Opt-in aktif kullanıcılar + 2. veri — parçalı/sayfalı; okuma hatasında 500 (eksik veriyle mail yok)
  type Sub = { user_id: string; full_name: string | null; email: string | null };
  type Nd = { user_id: string; date: string; start_time: string | null; end_time: string | null };
  let subscribers: Sub[];
  let allTimeEntries: TimeEntry[];
  let allNotdienst: Nd[];
  try {
    subscribers = await fetchAllRows<Sub>((from, to) => admin
      .from("profiles")
      .select("user_id, full_name, email")
      .eq("weekly_digest_enabled", true)
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("user_id")
      .range(from, to));

    if (subscribers.length === 0) {
      return NextResponse.json({ ran_at: nowIso, total: 0, sent: 0, failed: 0 });
    }

    // Geçen hafta (Pazartesi−7 … Pazar) yıl/ay başını geçebilir → hafta + bu ay + yıl (Krankheit) kapsanır
    const { timeFrom, notdienstFrom } = weeklyDigestFetchFrom(todayISO);
    const userIds = subscribers.map((s) => s.user_id);
    [allTimeEntries, allNotdienst] = await Promise.all([
      fetchForUsers<TimeEntry>(userIds, (ids, from, to) => admin.from("time_entries")
        .select("id, user_id, date, start_time, end_time, break_minutes, day_type, is_night_shift, note, tags, synced_at, created_at, updated_at")
        .in("user_id", ids)
        .gte("date", timeFrom)
        .lte("date", todayISO)
        .order("id")
        .range(from, to)),
      fetchForUsers<Nd>(userIds, (ids, from, to) => admin.from("notdienst_entries")
        .select("user_id, date, start_time, end_time")
        .in("user_id", ids)
        .gte("date", notdienstFrom)
        .lte("date", todayISO)
        .order("id")
        .range(from, to)),
    ]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[cron/weekly-digest] Daten konnten nicht gelesen werden:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const entriesByUser  = new Map<string, TimeEntry[]>();
  const ndByUser       = new Map<string, Array<{ date: string; start_time: string | null; end_time: string | null }>>();
  for (const e of allTimeEntries) {
    const key = e.user_id;
    if (!entriesByUser.has(key)) entriesByUser.set(key, []);
    entriesByUser.get(key)!.push(e);
  }
  for (const n of allNotdienst) {
    const key = n.user_id;
    if (!ndByUser.has(key)) ndByUser.set(key, []);
    ndByUser.get(key)!.push({ date: n.date, start_time: n.start_time, end_time: n.end_time });
  }

  // 3. Her user için email gönder (MAIL_PAUSE_MS delay)
  const results: DigestResult[] = [];
  for (const sub of subscribers) {
    const uid   = sub.user_id;
    const email = sub.email;
    const name  = sub.full_name ?? "";
    if (!email) {
      results.push({ user_id: uid, ok: false, error: NO_EMAIL });
      continue;
    }
    try {
      const userEntries = entriesByUser.get(uid) ?? [];
      const stats = computeWeeklyDigestStats({
        refDate:     todayISO,
        entries:     userEntries,
        notdienst:   ndByUser.get(uid) ?? [],
        yearEntries: userEntries,
      });
      // Boş hafta — mail gönderme (aksi halde spam algısı)
      if (
        stats.weekWorkedMin === 0 &&
        stats.weekUrlaubDays === 0 &&
        stats.weekKrankDays === 0 &&
        stats.weekNotdienstDays === 0
      ) {
        results.push({ user_id: uid, ok: false, error: SKIPPED });
        continue;
      }
      await sendWeeklyDigestEmail({ to: email, name: name || email, stats });
      results.push({ user_id: uid, ok: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[cron/weekly-digest] send failed for ${uid}:`, msg);
      results.push({ user_id: uid, ok: false, error: msg });
    }
    // Resend rate limit safety
    await new Promise((resolve) => setTimeout(resolve, MAIL_PAUSE_MS));
  }

  const skipped = results.filter((r) => r.error === SKIPPED || r.error === NO_EMAIL).length;
  const sent    = results.filter((r) => r.ok).length;
  const failed  = results.length - sent - skipped;
  if (failed > 0) console.error(`[cron/weekly-digest] ${failed} Mail(s) fehlgeschlagen`);

  // Alles fehlgeschlagen (z. B. RESEND_API_KEY fehlt) → 500, damit der Cron-Lauf als Fehler sichtbar wird
  return NextResponse.json({
    ran_at:  nowIso,
    total:   subscribers.length,
    sent,
    failed,
    skipped,
  }, { status: failed > 0 && sent === 0 ? 500 : 200 });
}
