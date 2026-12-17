import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Herkesin erişebileceği rotalar (giriş gerektirmez)
// /api/stripe/webhook: Stripe sendet keine Session-Cookies — ohne diesen Eintrag leitete die
// Middleware jeden Webhook per 307 auf /login um und Stripe verwarf ihn (seit dem Initial Commit).
// Die Route prüft selbst die Stripe-Signatur (STRIPE_WEBHOOK_SECRET).
const PUBLIC_PATHS = ["/login", "/register", "/join", "/forgot-password", "/reset-password", "/onboarding", "/", "/pricing", "/impressum", "/datenschutz", "/agb", "/avv", "/demo", "/kontakt", "/handwerker", "/notdienst-verwaltung", "/vergleich", "/ueberstundenrechner", "/zuschlagsrechner", "/rufbereitschaft-verguetung", "/notdienstpauschale-rechner", "/stundenzettel-vorlage", "/stundenzettel-excel-vorlage", "/stundenzettel-genehmigen", "/stundenzettel-digitalisieren", "/notdienstplan-vorlage", "/urlaubsantrag-vorlage", "/rapportzettel-vorlage", "/arbeitszeitkonto-vorlage", "/arbeitszeitrechner", "/arbeitszeiterfassung-pflicht-handwerk", "/firma", "/kuendigen", "/api/contact", "/api/kuendigung", "/api/errors", "/api/cron", "/api/stripe/webhook", "/api/email/unsubscribe"];

// Geschützte App-Bereiche: ohne Login → /login. Alles andere, was weder öffentlich noch geschützt ist,
// läuft durch und bekommt von Next die 404-Seite (vorher: jede unbekannte Adresse → /login, "Soft-404").
const PROTECTED_PATHS = ["/dashboard", "/tracker", "/reports", "/salary", "/settings", "/vacation", "/team", "/company", "/superadmin", "/billing", "/password-change", "/api"];

const matches = (pathname: string, paths: string[]) => paths.some((p) => pathname === p || pathname.startsWith(p + "/"));

/** Ohne Login auf /login umleiten? Nur für geschützte App-Bereiche, nicht für öffentliche oder unbekannte Adressen. */
export function needsLogin(pathname: string): boolean {
  return !matches(pathname, PUBLIC_PATHS) && matches(pathname, PROTECTED_PATHS);
}

// Sadece company_admin erişebilir
const COMPANY_ADMIN_PATHS = ["/company", "/team"];

// Sadece Super-Admin (profiles.is_super_admin) erişebilir
const SUPER_ADMIN_PATHS = ["/superadmin"];

// Migration 028 custom_access_token_hook JWT'ye `user_role` claim ekler.
// JWT payload zaten getUser() ile validate edildikten sonra decode edip
// role okuyoruz — ekstra DB round-trip yok.
function readUserRoleFromJwt(accessToken: string): string | null {
  try {
    const payload = accessToken.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const decoded = atob(padded);
    const parsed = JSON.parse(decoded) as { user_role?: string };
    return typeof parsed.user_role === "string" ? parsed.user_role : null;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env["NEXT_PUBLIC_SUPABASE_URL"]!,
    process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"]!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: unknown }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            // Cookie options type from @supabase/ssr; cast to Next's ResponseCookie partial.
            // eslint-disable-next-line
            response.cookies.set(name, value, options as any)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  // Giriş yapmamış → korumalı uygulama yolundaysa login'e yönlendir (bilinmeyen adres → 404)
  if (!user && needsLogin(pathname)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Giriş yapmış → login/register'a gitmeye çalışırsa yönlendir
  // Ausnahme: Einladungslink (/login?token=…) — sonst ging der Token verloren und der Beitritt passierte nie
  const hasInviteToken = request.nextUrl.searchParams.has("token");
  if (user && !hasInviteToken && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Rol koruması — sadece company / superadmin path'lerinde çalışır.
  // (Soft-delete gate layout'larda + login sayfasında yapılıyor.)
  if (user) {
    const isCompanyPath    = COMPANY_ADMIN_PATHS.some((p) => pathname.startsWith(p));
    const isSuperAdminPath = SUPER_ADMIN_PATHS.some((p) => pathname.startsWith(p));

    if (isCompanyPath || isSuperAdminPath) {
      // Önce JWT claim'den oku (migration 028 hook). getSession() cookies'den
      // okur, network yok. Hook aktif değilse veya legacy session ise claim
      // null gelir — profiles fallback kalır (davranış eskisi gibi).
      let role: string | null = null;
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        role = readUserRoleFromJwt(session.access_token);
      }

      if (role === null) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("user_id", user.id)
          .single();
        role = profile?.role ?? "individual";
      }

      if (isSuperAdminPath) {
        // Super-Admin ist ein eigenes Merkmal (profiles.is_super_admin, Migration 039), nicht die Rolle
        const { data: sa } = await supabase
          .from("profiles")
          .select("is_super_admin")
          .eq("user_id", user.id)
          .single();
        if (sa?.is_super_admin !== true) {
          return NextResponse.redirect(new URL("/dashboard", request.url));
        }
      }
      if (isCompanyPath && role !== "company_admin") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    // Static + metadata route'ları auth middleware'inden hariç tut
    // 673d…01cf.txt: IndexNow-Schlüsseldatei (public/), muss ohne Login erreichbar sein — scripts/seo-kontrol.ps1
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|icons|robots.txt|sitemap.xml|673d482b3e7a2319a90f72347d4f01cf.txt|opengraph-image|twitter-image|apple-icon|icon).*)",
  ],
};
