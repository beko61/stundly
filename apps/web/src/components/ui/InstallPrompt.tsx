"use client";

import { Icon } from "@/components/ui/Icon";
import { useLayoutEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Platform = "android-chrome" | "ios-safari" | "other";

function detectPlatform(): Platform {
  if (typeof window === "undefined") return "other";
  const ua = window.navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  // Also show on narrow viewports (mobile Chrome desktop mode, narrow tablets)
  const isNarrow = window.innerWidth <= 900;
  if (isIOS) return "ios-safari";
  if (isAndroid || isNarrow) return "android-chrome";
  return "other";
}

/**
 * „App installieren“-Karte im Profil/Einstellungen — nur auf dem Handy und wenn noch nicht installiert.
 * Seit dem Design-Audit 01.12 gibt es kein schwebendes mehr (lag in der App über Formularfeldern).
 *  • Android Chrome → if `beforeinstallprompt` fires, button calls prompt().
 *    Otherwise the button opens an instruction modal ("3-Punkt-Menü → App installieren").
 *  • iOS Safari → button opens an instruction modal (Safari has no programmatic
 *    install API; user must use the Share menu).
 *  • Desktop / standalone (already installed) → nothing shown.
 */
export function InstallPrompt() {
  const [platform, setPlatform] = useState<Platform>("other");
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);
  const [howto, setHowto] = useState<"ios" | "android" | null>(null);

  // Layout-Effekt: Karte erscheint vor dem ersten Zeichnen, nicht danach (sonst springt die Seite, CLS)
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;

    // Already installed (standalone)?
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator && (window.navigator as { standalone?: boolean }).standalone === true);
    if (isStandalone) return;

    const p = detectPlatform();
    setPlatform(p);

    // Only show on mobile platforms
    if (p === "other") return;

    // Chrome path: capture event so button works programmatically
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    setShow(true);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleClick = async () => {
    if (platform === "ios-safari") {
      setHowto("ios");
      return;
    }
    // Android Chrome
    if (installEvent) {
      try {
        await installEvent.prompt();
        const res = await installEvent.userChoice;
        if (res.outcome === "accepted") {
          setShow(false);
          return;
        }
        close();
      } catch {
        setHowto("android");
      }
      return;
    }
    // Chrome event not fired → show manual instructions
    setHowto("android");
  };

  const close = () => {
    setShow(false);
    setHowto(null);
  };

  if (!show && !howto) return null;

  return (
    <>
      {show && (
        <div className="card" style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
          <span aria-hidden="true" style={{ fontSize: 22 }}><Icon name="phone" /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>Stundly als App installieren</div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>Auf den Home-Bildschirm — schneller Zugriff, kein App Store.</div>
          </div>
          <button type="button" onClick={handleClick} className="btn btn-primary" style={{ padding: "8px 14px", fontSize: 14, whiteSpace: "nowrap" }}>
            Installieren
          </button>
        </div>
      )}

      {howto && (
        <div
          role="dialog"
          aria-label="Installationsanleitung"
          onClick={close}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(27,33,39,0.7)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--surface)",
              borderRadius: 10,
              padding: 24,
              maxWidth: 380,
              width: "100%",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ fontSize: 28, marginBottom: 12, textAlign: "center" }}><Icon name="phone" /></div>
            <h3 style={{ fontWeight: 600, fontSize: 18, marginBottom: 12, textAlign: "center" }}>
              {howto === "ios" ? "So installierst du Stundly" : "Stundly als App installieren"}
            </h3>
            {howto === "ios" ? (
              <ol style={{ paddingLeft: 22, fontSize: 14, lineHeight: 1.9, color: "var(--muted)" }}>
                <li>Tippe unten auf das <strong style={{ color: "var(--text)" }}>Teilen-Symbol</strong> (Quadrat mit Pfeil ↑)</li>
                <li>Scrolle nach unten</li>
                <li>Wähle <strong style={{ color: "var(--text)" }}>„Zum Home-Bildschirm“</strong></li>
                <li>Tippe oben rechts auf <strong style={{ color: "var(--text)" }}>„Hinzufügen“</strong></li>
              </ol>
            ) : (
              <ol style={{ paddingLeft: 22, fontSize: 14, lineHeight: 1.9, color: "var(--muted)" }}>
                <li>Tippe oben rechts auf das <strong style={{ color: "var(--text)" }}>3-Punkte-Menü</strong> (⋮)</li>
                <li>Wähle <strong style={{ color: "var(--text)" }}>„App installieren“</strong> oder <strong style={{ color: "var(--text)" }}>„Zum Startbildschirm hinzufügen“</strong></li>
                <li>Bestätige mit <strong style={{ color: "var(--text)" }}>„Installieren“</strong></li>
              </ol>
            )}
            <button
              type="button"
              onClick={close}
              style={{
                marginTop: 18,
                width: "100%",
                padding: "12px",
                background: "var(--accent)",
                color: "var(--on-accent)",
                border: "none",
                borderRadius: 10,
                fontWeight: 600,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              Verstanden
            </button>
          </div>
        </div>
      )}
    </>
  );
}
