import type { Metadata } from "next";

export const metadata: Metadata = { title: "Zeiterfassung" };

export default function TrackerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
