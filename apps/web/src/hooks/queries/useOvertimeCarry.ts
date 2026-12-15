"use client";

import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import type { TimeEntry } from "@workly/shared";
import { createClient } from "@/lib/supabase/client";
import { useSessionUserId } from "@/hooks/useSessionUserId";
import { useSalarySettingsRows } from "./useSalarySettings";
import { timeEntriesRangeKey } from "./useTimeEntries";
import { notdienstEntriesKey } from "./useNotdienstEntries";
import { rowForYear } from "@/lib/salary/byYear";
import { overtimeCarry, type OvertimeCarry } from "@/lib/vacation/overtimeCarry";
import {
  calcOvertimeToDate, notdienstYearLoadRange, DEFAULT_TARGET_HOURS_PER_MONTH, type NdEntry,
} from "@/lib/utils/monthStats";
import { getFeiertage } from "@/lib/utils/feiertage";

/** So viele Vorjahre werden für die Übertrags-Kette geladen (je Jahr eine Abfrage). */
const CARRY_YEARS = 5;

async function fetchRange(table: "time_entries" | "notdienst_entries", userId: string, start: string, end: string) {
  const { data, error } = await createClient()
    .from(table).select("*").eq("user_id", userId).gte("date", start).lte("date", end)
    .order("date", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

/**
 * Überstunden-Übertrag für `year` (lib/vacation/overtimeCarry): Saldo des Vorjahres — gleiche Rechnung
 * wie "Gesamt Überstunden" (calcOvertimeToDate) — plus dessen Übertrag (Kette über bis zu CARRY_YEARS
 * Vorjahre), oder der vom Nutzer gesetzte Wert.
 */
export function useOvertimeCarry(year: number, bundesland: string): OvertimeCarry & { loading: boolean } {
  const userId = useSessionUserId();
  const { data: rows = [], isLoading: lRows } = useSalarySettingsRows();
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: CARRY_YEARS }, (_, i) => year - 1 - i);
  // Zukunftsjahre haben keinen Saldo → nicht laden
  const enabledFor = (y: number) => typeof userId === "string" && y <= thisYear;

  const te = useQueries({
    queries: years.map((y) => ({
      queryKey: timeEntriesRangeKey(userId, `${y}-01-01`, `${y}-12-31`),
      enabled:  enabledFor(y),
      queryFn:  () => fetchRange("time_entries", userId!, `${y}-01-01`, `${y}-12-31`),
    })),
  });
  const nd = useQueries({
    queries: years.map((y) => {
      const r = notdienstYearLoadRange(y);
      return {
        queryKey: notdienstEntriesKey(userId, r.start, r.end),
        enabled:  enabledFor(y),
        queryFn:  () => fetchRange("notdienst_entries", userId!, r.start, r.end),
      };
    }),
  });

  const loading = lRows || te.some((q) => q.isLoading) || nd.some((q) => q.isLoading);
  // Ändert sich, sobald eine der Abfragen neue Daten hat
  const stamp = [...te, ...nd].map((q) => q.dataUpdatedAt).join(",");

  return useMemo(() => {
    const todayISO = new Date().toISOString().slice(0, 10);
    const yearDiffs: Record<number, number> = {};
    years.forEach((y, i) => {
      if (y > thisYear) return; // Kette endet hier
      const entries = (te[i]?.data ?? []) as unknown as TimeEntry[];
      const row = rowForYear(rows, y);
      yearDiffs[y] = entries.length === 0 ? 0 : calcOvertimeToDate({
        entries,
        ndEntries: (nd[i]?.data ?? []) as unknown as NdEntry[],
        feiertage: getFeiertage(y, bundesland),
        year:      y,
        targetHoursPerMonth: row?.monthly_target_hours ? Number(row.monthly_target_hours) : DEFAULT_TARGET_HOURS_PER_MONTH,
        todayISO,
      }).diffMin;
    });
    return { ...overtimeCarry(rows, year, yearDiffs), loading };
    // te/nd: neue Arrays je Render — `stamp` steht für ihren Inhalt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, year, bundesland, loading, stamp, thisYear]);
}
