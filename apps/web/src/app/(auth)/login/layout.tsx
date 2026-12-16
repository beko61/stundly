import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";

export const metadata: Metadata = pageMeta({
  path: "/login",
  title: "Anmelden",
  description: "Melde dich in deinem Stundly-Konto an, um deine Arbeitszeit, Urlaub und Lohnberechnung zu verwalten.",
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
