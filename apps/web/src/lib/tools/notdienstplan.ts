/** Notdienstplan (öffentliche Seite /notdienstplan-vorlage) — Wochen reihum verteilen. */
import { addDays } from "@/lib/company/notdienstZentrale";
import { getFeiertage } from "@/lib/utils/feiertage";
import { isoWeek } from "@/lib/utils/weekMonth";

export interface PlanWoche {
  kw: number;
  von: string;        // ISO
  bis: string;        // ISO, letzter Tag (einschließlich)
  name: string;
  feiertage: { date: string; name: string }[];
}

export interface PlanInput {
  namen: string[];
  start: string;      // erster Tag der ersten Woche (ISO)
  wochen: number;
  bundesland: string | null;
  /** von Hand getauschte Wochen: Index → Name */
  tausch?: Record<number, string>;
}

/** Feiertage im Zeitraum [von, bis], auch über den Jahreswechsel */
export function feiertageZwischen(von: string, bis: string, bundesland: string | null): { date: string; name: string }[] {
  if (!bundesland || !von || !bis) return [];
  const out: { date: string; name: string }[] = [];
  for (let y = Number(von.slice(0, 4)); y <= Number(bis.slice(0, 4)); y++) {
    for (const [date, name] of Object.entries(getFeiertage(y, bundesland))) {
      if (date >= von && date <= bis) out.push({ date, name });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Eine Zeile = ein Name; Leerzeilen und Doppelte fallen weg */
export function parseNamen(text: string): string[] {
  return [...new Set(text.split(/[\n,;]/).map((n) => n.trim()).filter(Boolean))].slice(0, 50);
}

export function buildPlan(i: PlanInput): PlanWoche[] {
  if (!i.namen.length || !/^\d{4}-\d{2}-\d{2}$/.test(i.start)) return [];
  return Array.from({ length: i.wochen }, (_, k) => {
    const von = addDays(i.start, k * 7);
    const bis = addDays(von, 6);
    const getauscht = i.tausch?.[k];
    return {
      kw: isoWeek(von), von, bis,
      name: getauscht && i.namen.includes(getauscht) ? getauscht : i.namen[k % i.namen.length]!,
      feiertage: feiertageZwischen(von, bis, i.bundesland),
    };
  });
}

export function verteilung(plan: PlanWoche[], namen: string[]): { name: string; wochen: number; feiertage: number }[] {
  return namen.map((name) => {
    const eigene = plan.filter((w) => w.name === name);
    return { name, wochen: eigene.length, feiertage: eigene.reduce((s, w) => s + w.feiertage.length, 0) };
  });
}
