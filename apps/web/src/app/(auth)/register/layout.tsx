import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import { FREE_UNTIL_TEXT } from "@/lib/beta";

export const metadata: Metadata = pageMeta({
  path: "/register",
  title: "Kostenlos starten",
  description: `Erstelle dein Stundly-Konto. ${FREE_UNTIL_TEXT} — keine Kreditkarte erforderlich.`,
});

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
