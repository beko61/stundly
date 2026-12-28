import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { deletableRanges } from "@/lib/account/deletableRanges";
import { AUTOFILL_TAG } from "@/lib/company/monthCheck";

/**
 * DELETE /api/account/year-fill?year=2027
 * Entfernt die automatisch gefüllten Tage des Jahres (Markierung "autofill"). Selbst eingetragene oder
 * geänderte Tage haben die Markierung nicht und bleiben. Gleiche Grenzen wie "Daten zurücksetzen":
 * in einer Firma gesperrt, Zeiten früherer Firmen und freigegebene Monate bleiben.
 */
export async function DELETE(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });

  const year = Number(req.nextUrl.searchParams.get("year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return NextResponse.json({ error: "Ungültiges Jahr." }, { status: 400 });
  }

  const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { data: prof, error: profErr } = await admin
    .from("profiles").select("company_id").eq("user_id", user.id).maybeSingle();
  if (profErr) return NextResponse.json({ error: "Löschen gerade nicht möglich. Bitte später erneut." }, { status: 500 });
  if (prof?.company_id) {
    return NextResponse.json(
      { error: "In einer Firma kannst du gefüllte Tage nicht selbst löschen. Bitte wende dich an deinen Arbeitgeber." },
      { status: 403 },
    );
  }
  const gaps = await deletableRanges(admin, user.id);
  if (!gaps) return NextResponse.json({ error: "Löschen gerade nicht möglich. Bitte später erneut." }, { status: 500 });

  let removed = 0;
  for (const g of gaps) {
    const from = g.from && g.from > `${year}-01-01` ? g.from : `${year}-01-01`;
    const to = g.to && g.to < `${year}-12-31` ? g.to : `${year}-12-31`;
    if (from > to) continue;
    const { error, count } = await admin.from("time_entries").delete({ count: "exact" })
      .eq("user_id", user.id).gte("date", from).lte("date", to).contains("tags", [AUTOFILL_TAG]);
    if (error) return NextResponse.json({ error: "Löschen fehlgeschlagen. Bitte erneut versuchen." }, { status: 500 });
    removed += count ?? 0;
  }

  // Rest = geschützte Tage (frühere Firma, freigegebene Monate)
  const { count: kept } = await admin.from("time_entries").select("id", { count: "exact", head: true })
    .eq("user_id", user.id).gte("date", `${year}-01-01`).lte("date", `${year}-12-31`).contains("tags", [AUTOFILL_TAG]);

  await admin.from("audit_log").insert({
    actor_user_id: user.id, action: "year_fill_removed", resource_type: "time_entry", payload: { year, removed },
  });
  return NextResponse.json({ removed, kept: kept ?? 0 });
}
