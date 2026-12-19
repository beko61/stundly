import { NextResponse } from "next/server";
import { passwordError } from "@/lib/validation/password";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rateLimit/check";

/**
 * POST /api/account/change-password
 *
 * Body: { password: string }
 *
 * Login zorunlu. Şifre BURADA (service role) değiştirilir, ancak başarılıysa
 * must_change_password = false olur. Eskiden şifre client'ta değişiyordu ve bu
 * endpoint sadece flag'i temizliyordu → şifre değiştirmeden doğrudan POST ile
 * zorunlu değişiklik atlanabiliyordu.
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });

  const rl = await checkRateLimit({ bucket: `change_password:${user.id}`, limit: 10, windowSec: 3600 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Zu viele Versuche. Bitte später erneut." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  const body = await req.json().catch(() => ({})) as { password?: unknown };
  const password = typeof body.password === "string" ? body.password : "";
  const pwErr = passwordError(password);
  if (pwErr) {
    return NextResponse.json({ error: pwErr }, { status: 400 });
  }

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Nur für den erzwungenen ersten Wechsel (dort gibt es kein altes Passwort abzufragen). Sonst könnte
  // jemand mit einer offenen Sitzung das Passwort übernehmen → normaler Weg: "Passwort vergessen".
  const { data: prof } = await admin
    .from("profiles").select("must_change_password").eq("user_id", user.id).maybeSingle();
  if (prof?.must_change_password !== true) {
    return NextResponse.json({ error: "Bitte nutze „Passwort vergessen“." }, { status: 403 });
  }

  const { error: pwdErr } = await admin.auth.admin.updateUserById(user.id, { password });
  if (pwdErr) {
    // Fehlercode bevorzugt; Textvergleich nur als Rückfall für ältere Auth-Versionen ohne code
    const same = pwdErr.code === "same_password"
      || pwdErr.message === "New password should be different from the old password.";
    return NextResponse.json({
      error: same ? "Neues Passwort muss anders sein als das alte."
        : pwdErr.code === "weak_password" ? "Dieses Passwort ist zu unsicher oder schon in Datenlecks aufgetaucht. Bitte wähle ein anderes."
        : "Passwort konnte nicht geändert werden.",
    }, { status: 400 });
  }

  const { error } = await admin
    .from("profiles")
    .update({ must_change_password: false })
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: "Speichern fehlgeschlagen" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
