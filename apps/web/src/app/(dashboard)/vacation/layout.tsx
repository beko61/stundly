import type { Metadata } from "next";

export const metadata: Metadata = { title: "Urlaub" };

export default function VacationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
