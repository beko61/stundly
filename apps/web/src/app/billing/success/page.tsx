"use client";

import { Icon } from "@/components/ui/Icon";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function SuccessContent() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const t = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          clearInterval(t);
          router.push("/dashboard");
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [router]);

  return (
    <div className="card" style={{ padding: "48px 28px", textAlign: "center", maxWidth: 520, margin: "0 auto" }}>
      <div style={{ fontSize: 40, marginBottom: 20 }}><Icon name="flag" /></div>

      <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 12 }}>
        Vielen Dank!
      </h1>
      <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.7, marginBottom: 24 }}>
        Dein Abonnement ist jetzt aktiv. Deine 30-tägige kostenlose Testphase hat begonnen — danach wird automatisch abgerechnet, sofern du nicht vorher kündigst.
      </p>

      <div style={{
        background: "color-mix(in srgb, var(--green) 12%, transparent)",
        border: "1px solid color-mix(in srgb, var(--green) 30%, transparent)",
        color: "var(--green)",
        padding: "12px 18px",
        borderRadius: 10,
        fontSize: 14,
        fontWeight: 600,
        marginBottom: 28,
      }}>
        ✓ Eine Bestätigungs-E-Mail wurde an dich gesendet
      </div>

      <Link
        href="/dashboard"
        className="btn btn-primary"
        style={{ width: "100%", padding: "14px", fontSize: 16, marginBottom: 12, display: "block", textAlign: "center", textDecoration: "none" }}
      >
        Zum Dashboard →
      </Link>

      <div style={{ fontSize: 12, color: "var(--muted)" }}>
        Du wirst in {countdown} Sekunde{countdown === 1 ? "" : "n"} automatisch weitergeleitet.
      </div>

      {sessionId && (
        <div style={{ marginTop: 24, fontSize: 12, color: "var(--muted)", fontFamily: "var(--font-sans), sans-serif" }}>
          Session: {sessionId.slice(0, 20)}…
        </div>
      )}
    </div>
  );
}

export default function BillingSuccessPage() {
  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh", display: "flex", alignItems: "center", padding: 24 }}>
      <Suspense fallback={<div className="card" style={{ padding: 32, textAlign: "center" }}>Laden...</div>}>
        <SuccessContent />
      </Suspense>
    </div>
  );
}
