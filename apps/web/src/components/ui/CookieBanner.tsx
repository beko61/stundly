"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readConsent, saveConsent, type Consent } from "@/lib/consent";

export function CookieBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!readConsent()) setShow(true);
  }, []);

  const handle = (choice: Consent) => {
    saveConsent(choice);
    setShow(false);
  };

  if (!show) return null;

  return (
    <div
      className="cookie-banner"
      role="dialog"
      aria-live="polite"
      aria-label="Cookie-Einwilligung"
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        background: "var(--surface)",
        borderTop: "1px solid var(--border)",
        padding: "16px 16px calc(16px + env(safe-area-inset-bottom))",
        zIndex: 9999,
        boxShadow: "0 -4px 24px rgba(27,33,39,0.3)",
      }}
    >
      <div className="cookie-banner-inner">
        <div className="cookie-banner-text">
          <strong style={{ display: "block", marginBottom: 4 }}>Cookies & Datenschutz</strong>
          Für den Login brauchen wir notwendige Cookies. Wenn du zustimmst, zählen wir außerdem mit
          Vercel Analytics, welche Seiten besucht werden. Ändern kannst du das jederzeit in der{" "}
          <Link
            href="/datenschutz"
            style={{ color: "var(--accent2)", textDecoration: "underline" }}
          >
            Datenschutzerklärung
          </Link>
        </div>
        <div className="cookie-banner-buttons">
          <button
            type="button"
            onClick={() => handle("rejected")}
            className="btn cookie-banner-btn"
          >
            Nur notwendige
          </button>
          <button
            type="button"
            onClick={() => handle("accepted")}
            className="btn btn-primary cookie-banner-btn"
          >
            Alle akzeptieren
          </button>
        </div>
      </div>
    </div>
  );
}
