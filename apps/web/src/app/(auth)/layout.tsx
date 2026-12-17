import Link from "next/link";
import { LogoMark } from "@/components/ui/LogoMark";

// Design-Audit 01.12: vorher navy Verlauf (#1a1a2e → #0f3460) + winziges Logo — wirkte wie eine andere Website.
// Jetzt gleicher Hintergrund + Logo wie Startseite.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell min-h-screen flex items-center justify-center p-4"
         style={{ background: "var(--bg)" }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <Link href="/" style={{ color: "var(--accent2)", fontSize: 22, fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 10 }}>
            <LogoMark size={36} />
            Stundly
          </Link>
        </div>
        {children}
        {/* Impressum/Datenschutz auf jeder öffentlichen Seite erreichbar (§ 5 DDG) */}
        <p className="text-center mt-6" style={{ fontSize: 13 }}>
          <Link href="/impressum" style={{ color: "var(--muted)" }}>Impressum</Link>
          {" · "}
          <Link href="/datenschutz" style={{ color: "var(--muted)" }}>Datenschutz</Link>
          {" · "}
          <Link href="/kuendigen" style={{ color: "var(--muted)" }}>Verträge hier kündigen</Link>
        </p>
      </div>
    </div>
  );
}
