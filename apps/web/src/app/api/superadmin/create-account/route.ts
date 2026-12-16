import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { TRIAL_DAYS } from "@/lib/plan/entitlements";

async function checkSuperAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("is_super_admin").eq("user_id", user.id).single();
  if (profile?.is_super_admin !== true) return null;
  return user;
}

export async function POST(req: NextRequest) {
  const caller = await checkSuperAdmin();
  if (!caller) return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });

  const body = await req.json().catch(() => null) as Record<string, string | undefined> | null;
  if (!body) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  const { email, password, full_name, role, company_name, bundesland } = body;

  if (!email || !password || !full_name || !role) {
    return NextResponse.json({ error: "Zorunlu alanlar eksik" }, { status: 400 });
  }
  if (!["individual", "employee", "company_admin"].includes(role as string)) {
    return NextResponse.json({ error: "Geçersiz rol" }, { status: 400 });
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    return NextResponse.json({ error: "Şifre 8–72 karakter olmalı" }, { status: 400 });
  }

  const admin = createAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // 1. Auth kullanıcısı oluştur
  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });

  if (authErr || !created.user) {
    return NextResponse.json({ error: authErr?.message ?? "Kullanıcı oluşturulamadı" }, { status: 500 });
  }

  const userId = created.user.id;

  // Yarım kalan hesap bırakma: hata olursa oluşturulanları geri al (firma → auth kullanıcısı, profil cascade)
  const rollback = async (msg: string, companyId?: string) => {
    if (companyId) {
      const { error } = await admin.from("companies").delete().eq("id", companyId);
      if (error) console.error("[superadmin/create-account] rollback company:", error.message);
    }
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) console.error("[superadmin/create-account] rollback user:", error.message);
    return NextResponse.json({ error: msg }, { status: 500 });
  };

  // 2. Profile güncelle (trigger zaten oluşturur, role'ü set et)
  const { error: profErr } = await admin.from("profiles").update({ role, full_name }).eq("user_id", userId);
  if (profErr) return rollback("Profil güncellenemedi: " + profErr.message);

  // 3. Firma oluştur (company_admin için)
  if (role === "company_admin" && company_name) {
    const slug = company_name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

    const { data: company, error: compErr } = await admin.from("companies").insert({
      name: company_name,
      slug: `${slug}-${Date.now()}`,
      bundesland: bundesland ?? "NI",
      country_code: "DE",
      owner_id: userId,
    }).select("id").single();

    if (compErr || !company) {
      return rollback("Firma oluşturulamadı: " + compErr?.message);
    }

    // Profili firma ile ilişkilendir
    const { error: linkErr } = await admin.from("profiles").update({ company_id: company.id }).eq("user_id", userId);
    if (linkErr) return rollback("Profil firmaya bağlanamadı: " + linkErr.message, company.id);

    // Trial subscription oluştur
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + TRIAL_DAYS);
    const { error: subErr } = await admin.from("subscriptions").insert({
      company_id: company.id,
      plan: "trial",
      status: "trialing",
      currency: "EUR",
      trial_end: trialEnd.toISOString(),
    });
    // Hesap kullanılabilir; deneme kaydı eksikse logla (geri alma gerekmez)
    if (subErr) console.error("[superadmin/create-account] trial subscription:", subErr.message);
  }

  await admin.from("audit_log").insert({
    actor_user_id: caller.id,
    action:        "superadmin.account_created",
    resource_type: "auth_user",
    resource_id:   userId,
    payload:       { email, role },
  });

  return NextResponse.json({ success: true, user_id: userId, email });
}
