import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";

export const metadata: Metadata = pageMeta({
  path: "/forgot-password",
  title: "Passwort vergessen",
  description: "Passwort für dein Stundly-Konto zurücksetzen — wir schicken dir einen Link per E-Mail.",
});

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
