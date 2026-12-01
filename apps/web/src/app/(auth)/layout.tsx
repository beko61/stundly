import Link from "next/link";

// Design-Audit 01.12: vorher navy Verlauf (#1a1a2e → #0f3460) + winziges Logo — wirkte wie eine andere Website.
// Jetzt gleicher Hintergrund + Logo wie Startseite.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell min-h-screen flex items-center justify-center p-4"
         style={{ background: "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(124,106,247,0.18) 0%, transparent 70%), var(--bg)" }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <Link href="/" style={{ color: "var(--accent2)", fontSize: 20, fontWeight: 800, letterSpacing: "0.18em", textDecoration: "none" }}>
            STUNDLY
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
