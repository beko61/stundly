import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Passwort vergessen",
  description: "Passwort für dein Stundly-Konto zurücksetzen — wir schicken dir einen Link per E-Mail.",
  alternates: { canonical: "/forgot-password" },
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
