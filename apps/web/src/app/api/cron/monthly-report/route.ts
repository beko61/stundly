import { NextResponse } from "next/server";
import { createClient as createAdmin } from "@supabase/supabase-js";
import type { TimeEntry } from "@workly/shared";
import { computeMonthlyReportStats, sendMonthlyReportEmail } from "@/lib/email/monthlyReport";
import { notdienstBelongsToMonth, notdienstLoadRange } from "@/lib/utils/weekMonth";
import { fetchAllRows, fetchForUsers } from "@/lib/email/fetchRows";
import { MAIL_PAUSE_MS } from "@/lib/email/resend";

const SKIPPED  = "empty month — skipped";
const NO_EMAIL = "no email — skipped";

/**
 * Monthly Report Cron — her ayın 1'i 06:00 UTC.
 *
 * Sadece `profiles.monthly_report_enabled=true` olan aktif kullanıcılara
 * önceki ayın özet raporunu gönderir. Notdienst-Wochen-Zuordnung uygulanır.
 *
 * Autorization: Bearer $CRON_SECRET.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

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

  // Önceki ay: bu ayın 1'inde çalışıyoruz, önceki ay = getMonth() (0-indexed)
  // Ör: 2026-08-01 çalışıyor → prev = 2026-07 (Temmuz)
  const prevMonth = now.getMonth() === 0 ? 12 : now.getMonth();
  const prevYear  = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const monthStartISO = `${prevYear}-${pad2(prevMonth)}-01`;
  const daysInPrev = new Date(prevYear, prevMonth, 0).getDate();
  const monthEndISO = `${prevYear}-${pad2(prevMonth)}-${pad2(daysInPrev)}`;
  const yearStartISO = `${prevYear}-01-01`;
  const yearEndISO   = `${prevYear}-12-31`;

  // 1. Opt-in aktif kullanıcılar + 2. time_entries (o yıl) + notdienst_entries (o ay ±7 gün hafta atfı için)
  //    parçalı/sayfalı; okuma hatasında 500 (eksik veriyle mail yok)
  type Sub = { user_id: string; full_name: string | null; email: string | null };
  type Nd = { user_id: string; date: string; start_time: string | null; end_time: string | null };
  let subscribers: Sub[];
  let allTimeEntries: TimeEntry[];
  let allNotdienst: Nd[];
  try {
    subscribers = await fetchAllRows<Sub>((from, to) => admin
      .from("profiles")
      .select("user_id, full_name, email")
      .eq("monthly_report_enabled", true)
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("user_id")
      .range(from, to));

    if (subscribers.length === 0) {
      return NextResponse.json({ ran_at: nowIso, total: 0, sent: 0, failed: 0 });
    }

    const userIds = subscribers.map((s) => s.user_id);
    const ndRange = notdienstLoadRange(prevYear, prevMonth);
    [allTimeEntries, allNotdienst] = await Promise.all([
      fetchForUsers<TimeEntry>(userIds, (ids, from, to) => admin.from("time_entries")
        .select("id, user_id, date, start_time, end_time, break_minutes, day_type, is_night_shift, note, tags, synced_at, created_at, updated_at")
        .in("user_id", ids)
        .gte("date", yearStartISO)
        .lte("date", yearEndISO)
        .order("id")
        .range(from, to)),
      fetchForUsers<Nd>(userIds, (ids, from, to) => admin.from("notdienst_entries")
        .select("user_id, date, start_time, end_time")
        .in("user_id", ids)
        .gte("date", ndRange.start)
        .lte("date", ndRange.end)
        .order("id")
        .range(from, to)),
    ]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[cron/monthly-report] Daten konnten nicht gelesen werden:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const entriesByUser = new Map<string, TimeEntry[]>();
  const ndByUser      = new Map<string, Array<{ date: string; start_time: string | null; end_time: string | null }>>();
  for (const e of allTimeEntries) {
    const key = e.user_id;
    if (!entriesByUser.has(key)) entriesByUser.set(key, []);
    entriesByUser.get(key)!.push(e);
  }
  for (const n of allNotdienst) {
    const key = n.user_id;
    // Hafta-Pazar-ay-atfı burada uygulanır
    if (!notdienstBelongsToMonth(n.date, prevYear, prevMonth)) continue;
    if (!ndByUser.has(key)) ndByUser.set(key, []);
    ndByUser.get(key)!.push({ date: n.date, start_time: n.start_time, end_time: n.end_time });
  }

  // 3. Her user için email gönder (MAIL_PAUSE_MS delay)
  const results: Array<{ user_id: string; ok: boolean; error?: string }> = [];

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
      // O aya ait entries
      const monthEntries = userEntries.filter((e) => e.date >= monthStartISO && e.date <= monthEndISO);
      const stats = computeMonthlyReportStats({
        year:        prevYear,
        month:       prevMonth,
        entries:     monthEntries,
        notdienst:   ndByUser.get(uid) ?? [],
        yearEntries: userEntries,
      });
      // Boş ay — skip
      if (
        stats.monthWorkedMin === 0 &&
        stats.monthUrlaubDays === 0 &&
        stats.monthKrankDays === 0 &&
        stats.monthNotdienstDays === 0
      ) {
        results.push({ user_id: uid, ok: false, error: SKIPPED });
        continue;
      }
      await sendMonthlyReportEmail({ to: email, name: name || email, stats });
      results.push({ user_id: uid, ok: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[cron/monthly-report] send failed for ${uid}:`, msg);
      results.push({ user_id: uid, ok: false, error: msg });
    }
    await new Promise((resolve) => setTimeout(resolve, MAIL_PAUSE_MS));
  }

  const sent    = results.filter((r) => r.ok).length;
  const skipped = results.filter((r) => r.error === SKIPPED || r.error === NO_EMAIL).length;
  const failed  = results.length - sent - skipped;
  if (failed > 0) console.error(`[cron/monthly-report] ${failed} Mail(s) fehlgeschlagen`);

  // Alles fehlgeschlagen (z. B. RESEND_API_KEY fehlt) → 500, damit der Cron-Lauf als Fehler sichtbar wird
  return NextResponse.json(
    { ran_at: nowIso, total: subscribers.length, sent, failed, skipped, year: prevYear, month: prevMonth },
    { status: failed > 0 && sent === 0 ? 500 : 200 },
  );
}
