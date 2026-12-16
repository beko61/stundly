"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Einladung annehmen, wenn schon jemand angemeldet ist — gleicher Ablauf wie nach dem Login
 * (/api/invitations/accept, dann Sitzung auffrischen für die neue Rolle).
 */
export function JoinNowButton({ token, email, invitedEmail }: { token: string; email: string; invitedEmail: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sameEmail = email.trim().toLowerCase() === invitedEmail.trim().toLowerCase();

  async function join() {
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/invitations/accept", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
      });
      const json = await res.json().catch(() => ({})) as { redirectTo?: string; error?: string };
      if (!res.ok || !json.redirectTo) { setError(json.error ?? "Einladung konnte nicht angenommen werden."); return; }
      await createClient().auth.refreshSession();
      router.push(json.redirectTo);
      router.refresh();
    } catch {
      setError("Netzwerkfehler — bitte erneut versuchen.");
    } finally {
      setBusy(false);
    }
  }

  async function switchAccount() {
    await createClient().auth.signOut();
    router.push(`/login?token=${token}`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>
        Angemeldet als <strong style={{ color: "var(--text)" }}>{email}</strong>
      </p>
      {sameEmail ? (
        <button type="button" className="btn btn-primary" style={{ padding: "13px", fontSize: 16 }} disabled={busy} onClick={() => void join()}>
          {busy ? "Bitte warten…" : "Beitreten"}
        </button>
      ) : (
        <p role="alert" style={{ fontSize: 14, color: "var(--red)", margin: 0, lineHeight: 1.6 }}>
          Diese Einladung gilt für eine andere E-Mail-Adresse. Melde dich mit dem eingeladenen Konto an.
        </p>
      )}
      {error && <p role="alert" style={{ fontSize: 14, color: "var(--red)", margin: 0 }}>{error}</p>}
      <button type="button" className="btn" disabled={busy} onClick={() => void switchAccount()}
        style={{ padding: "13px", fontSize: 14, background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--text)" }}>
        Mit anderem Konto anmelden
      </button>
    </div>
  );
}
