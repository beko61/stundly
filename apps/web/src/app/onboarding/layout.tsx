import type { Metadata } from "next";

export const metadata: Metadata = { title: "Einrichtung" };

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="onboarding-shell"
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        background: "var(--bg)",
      }}
    >
      <div style={{ width: "100%", maxWidth: 480 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <span style={{
            color: "var(--accent2)", fontSize: 14, fontWeight: 600
          }}>
            Stundly
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
