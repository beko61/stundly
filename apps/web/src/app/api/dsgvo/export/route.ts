import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/rateLimit/check";
import { fetchAllRows } from "@/lib/email/fetchRows";

// DSGVO export — expensive multi-table query. DoS önleme: günde 5 attempt.
const EXPORT_LIMIT_PER_DAY = 5;
const EXPORT_WINDOW_SEC    = 86400;

// DSGVO Art. 15 / 20 — Auskunft & Datenübertragbarkeit
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });

  const rl = await checkRateLimit({
    bucket:    `dsgvo_export:${user.id}`,
    limit:     EXPORT_LIMIT_PER_DAY,
    windowSec: EXPORT_WINDOW_SEC,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Zu viele Export-Anfragen. Bitte später erneut versuchen." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  const admin = createAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Alle personenbezogenen Tabellen des Users — inkl. Notdienst (Kunde/Adresse) und
  // Lohnaufzeichnungen, die hier früher fehlten. Seitenweise (PostgREST max. 1000 Zeilen);
  // jeder Lesefehler bricht den Export ab — keine unvollständige Auskunft als "fertig".
  type Row = Record<string, unknown>;
  const all = (table: string, cols = "*", userCol = "user_id", order = ["id"]) =>
    fetchAllRows<Row>((from, to) => {
      let q = admin.from(table).select(cols).eq(userCol, user.id);
      for (const o of order) q = q.order(o);
      return q.range(from, to) as unknown as PromiseLike<{ data: Row[] | null; error: { message: string } | null }>;
    });

  let exportData: Record<string, unknown>;
  try {
    const [profile, timeEntries, notdienst, anhaenge, salarySettings, salaryRecords, vacations, deletionRequests, corrections, closings, memberships, auditLog] = await Promise.all([
      admin.from("profiles").select("*").eq("user_id", user.id).maybeSingle().then(({ data, error }) => {
        if (error) throw new Error(error.message);
        return data;
      }),
      all("time_entries", "*", "user_id", ["date", "id"]),
      all("notdienst_entries", "*", "user_id", ["date", "id"]),
      all("notdienst_anhaenge"),
      all("salary_settings"),
      all("salary_records"),
      all("vacation_requests"),
      all("deletion_requests"),
      all("entry_corrections"),
      all("month_closings"),
      all("company_memberships"),
      // payload kann Daten anderer Personen enthalten (Chef-Aktionen) → nur Zeitpunkt und Art
      all("audit_log", "created_at, action, resource_type", "actor_user_id", ["created_at", "id"]),
    ]);

    exportData = {
      export_date: new Date().toISOString(),
      user_id: user.id,
      email: user.email,
      profile,
      time_entries: timeEntries,
      notdienst_entries: notdienst,
      notdienst_anhaenge: anhaenge,   // Fotos + Kundenunterschriften (Data-URLs)
      salary_settings: salarySettings,
      salary_records: salaryRecords,
      vacation_requests: vacations,
      deletion_requests: deletionRequests,
      entry_corrections: corrections,
      month_closings: closings,
      company_memberships: memberships,
      audit_log: auditLog,
    };
  } catch (err) {
    console.error("[dsgvo/export]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Export fehlgeschlagen — deine Daten konnten nicht vollständig gelesen werden. Bitte später erneut versuchen." },
      { status: 500 },
    );
  }

  // Audit log
  await admin.from("audit_log").insert({
    actor_user_id: user.id,
    action: "data_export",
    resource_type: "all_user_data",
  });

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="stundly-daten-${new Date().toISOString().split("T")[0]}.json"`,
    },
  });
}
