"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { homePathForRole } from "@/lib/auth/homePath";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token   = params.get("token");
  const blocked = params.get("blocked");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    blocked === "deleted"  ? "Dein Konto wurde gelöscht. Bitte wende dich an deinen Administrator."
  : blocked === "inactive" ? "Dein Konto ist deaktiviert. Bitte wende dich an deinen Administrator."
  : null
  );
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError) {
      setError("E-Mail oder Passwort ist falsch.");
      setLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    // Soft-delete / deaktiviert gate (nicht für Super-Admin — siehe Dashboard-Layout)
    const { data: gateProfile } = await supabase
      .from("profiles")
      .select("is_active, deleted_at, is_super_admin")
      .eq("user_id", user.id)
      .single();
    const firmaSperrt = gateProfile?.is_super_admin !== true;
    if (firmaSperrt && gateProfile?.deleted_at) {
      await supabase.auth.signOut();
      setError("Dein Konto wurde gelöscht. Bitte wende dich an deinen Administrator.");
      setLoading(false);
      return;
    }
    if (firmaSperrt && gateProfile?.is_active === false) {
      await supabase.auth.signOut();
      setError("Dein Konto ist deaktiviert. Bitte wende dich an deinen Administrator.");
      setLoading(false);
      return;
    }

    // Davet token'i ile geldiyse önce kabul akışını çalıştır
    if (token) {
      let acceptRes: Response;
      let accept: { redirectTo?: string; error?: string };
      try {
        acceptRes = await fetch("/api/invitations/accept", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ token }),
        });
        accept = await acceptRes.json().catch(() => ({}));
      } catch {
        setError("Netzwerkfehler — Einladung konnte nicht angewendet werden. Bitte erneut versuchen.");
        setLoading(false);
        return;
      }
      if (acceptRes.ok && accept.redirectTo) {
        // JWT'de eski user_role claim var (migration 028 hook). Server-side
        // role az önce değişti — fresh claim için session refresh şart.
        // Yoksa middleware /company path'ini eski role ile reddediyor.
        await supabase.auth.refreshSession();
        router.push(accept.redirectTo);
        router.refresh();
        return;
      }
      // Davet hatalı/expired: auf der Seite bleiben und den Grund zeigen (vorher sofort weitergeleitet →
      // Meldung nie sichtbar, "es passiert nichts"). Angemeldet ist man trotzdem.
      if (!acceptRes.ok) {
        setError(accept.error ?? "Einladung konnte nicht angewendet werden.");
        setLoading(false);
        return;
      }
    }

    // Rol-bazlı yönlendirme
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    router.push(homePathForRole(profile?.role));

    router.refresh();
  }

  return (
    <div className="card" style={{ padding: "28px 24px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 6 }}>
        {token ? "Anmelden & Einladung annehmen" : "Willkommen zurück"}
      </h1>
      <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 24 }}>
        {token ? "Melde dich an, um deinem Team beizutreten." : "Melde dich an, um fortzufahren."}
      </p>

      <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <label className="label" htmlFor="login-email">E-Mail</label>
          <input
            id="login-email"
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="deine@email.de"
            required
            autoComplete="email"
          />
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label className="label" htmlFor="login-password">Passwort</label>
            <Link
              href="/forgot-password"
              style={{ color: "var(--accent2)", fontSize: 12, fontWeight: 600, textDecoration: "none" }}
            >
              Vergessen?
            </Link>
          </div>
          <input
            id="login-password"
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            autoComplete="current-password"
          />
        </div>

        {error && (
          <p style={{ color: "var(--red)", fontSize: 14, background: "color-mix(in srgb, var(--red) 10%, transparent)", padding: "10px 12px", borderRadius: 6 }}>
            {error}
          </p>
        )}

        <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 4 }}>
          {loading ? "Laden..." : token ? "Anmelden & beitreten" : "Anmelden"}
        </button>
      </form>

      <p style={{ textAlign: "center", marginTop: 20, color: "var(--muted)", fontSize: 14 }}>
        Noch kein Konto?{" "}
        <Link href={token ? `/register?token=${token}` : "/register"} style={{ color: "var(--accent2)", fontWeight: 600 }}>
          Registrieren
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="card" style={{ padding: 32, textAlign: "center" }}>Laden...</div>}>
      <LoginForm />
    </Suspense>
  );
}
