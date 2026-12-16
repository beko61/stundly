import type { Metadata } from "next";
import { pageMeta } from "@/lib/marketing/pageMeta";
import { BETA_END_DATE_LABEL } from "@/lib/beta";
import { PLAN_PRICES, euro } from "@/lib/pricing";

export const metadata: Metadata = pageMeta({
  path: "/pricing",
  title: "Preise",
  description: `Stundly Preispläne — Basic kostenlos · ${PLAN_PRICES.individual.name} ${euro(PLAN_PRICES.individual.monthly)} · Team ${euro(PLAN_PRICES.team.monthly)} · Unternehmen ${euro(PLAN_PRICES.business.monthly)} / Monat. Bis ${BETA_END_DATE_LABEL} komplett kostenlos.`,
});

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
