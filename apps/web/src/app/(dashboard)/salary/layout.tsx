import type { Metadata } from "next";

export const metadata: Metadata = { title: "Gehalt" };

export default function SalaryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
