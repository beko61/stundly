/**
 * Lohn-Vorbereitung laden — gemeinsam für Seite, Versand-API und Cron.
 * Erwartet einen service_role-Client (liest Team-Daten).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { rowsForYearByUser } from "@/lib/salary/byYear";
import type { TimeEntry } from "@workly/shared";
import { getFeiertage } from "@/lib/utils/feiertage";
import { notdienstLoadRange } from "@/lib/utils/weekMonth";
import { DEFAULT_TARGET_HOURS_PER_MONTH } from "@/lib/utils/monthStats";
import { monthlyTargetFromWeekly } from "./contract";
import { loadMonthMembers, visibleFn } from "./membership";
import { clipRanges, computeLohnRows, firstDateIn, memberWindow, type LohnEmployee, type LohnNd, type LohnRow } from "./lohn";

export const MONTHS_DE = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];

export interface CompanyLohnSettings {
  name:                 string;
  notdienst_pauschale:  number | null;
  steuerberater_email:  string | null;
  steuerberater_auto:   boolean;
  team_digest_enabled:  boolean;
  /** false = Migration 035 fehlt noch */
  settingsSupported:    boolean;
}

export async function loadCompanySettings(admin: SupabaseClient, companyId: string): Promise<CompanyLohnSettings> {
  const { data, error } = await admin.from("companies")
    .select("name, notdienst_pauschale, steuerberater_email, steuerberater_auto, team_digest_enabled")
    .eq("id", companyId).maybeSingle();
  if (!error && data) {
    const d = data as Record<string, unknown>;
    return {
      name: String(d["name"] ?? ""),
      notdienst_pauschale: d["notdienst_pauschale"] != null ? Number(d["notdienst_pauschale"]) : null,
      steuerberater_email: (d["steuerberater_email"] as string | null) ?? null,
      steuerberater_auto: !!d["steuerberater_auto"],
      team_digest_enabled: !!d["team_digest_enabled"],
      settingsSupported: true,
    };
  }
  const { data: basic } = await admin.from("companies").select("name, notdienst_pauschale").eq("id", companyId).maybeSingle();
  const b = (basic ?? {}) as Record<string, unknown>;
  return {
    name: String(b["name"] ?? ""),
    notdienst_pauschale: b["notdienst_pauschale"] != null ? Number(b["notdienst_pauschale"]) : null,
    steuerberater_email: null, steuerberater_auto: false, team_digest_enabled: false, settingsSupported: false,
  };
}

export async function loadLohnMonth(admin: SupabaseClient, companyId: string, year: number, month: number): Promise<{
  company: CompanyLohnSettings; rows: LohnRow[]; monthLabel: string;
}> {
  const company = await loadCompanySettings(admin, companyId);
  const monthLabel = `${MONTHS_DE[month - 1]} ${year}`;
  const pad = (n: number) => String(n).padStart(2, "0");
  const first = `${year}-${pad(month)}-01`;
  const last = `${year}-${pad(month)}-${pad(new Date(year, month, 0).getDate())}`;

  // Wer im Monat zur Firma gehörte — auch ausgetretene und gelöschte Mitarbeiter, niemand vor dem Beitritt
  const { members, access } = await loadMonthMembers(admin, companyId, first, last);
  const memberOf = new Map(members.map((m) => [m.user_id, m]));
  const ids = members.map((m) => m.user_id);
  if (ids.length === 0) return { company, rows: [], monthLabel };
  const { data: profs } = await admin.from("profiles")
    .select("user_id, full_name, email, personal_nr, bundesland").in("user_id", ids);
  type Person = { user_id: string; full_name: string | null; email: string | null; personal_nr: string | null; bundesland: string | null };
  const people = (profs ?? []) as Person[];
  const visible = visibleFn(access);

  // Notdienst ab Vormonat laden: Pauschale = Notdienste des Vormonats (wie Gehalt)
  const range = { start: notdienstLoadRange(month === 1 ? year - 1 : year, month === 1 ? 12 : month - 1).start, end: notdienstLoadRange(year, month).end };
  const [{ data: te }, { data: nd }, { data: cl }, { data: ss }, contractRes] = await Promise.all([
    // tags: Unbezahlter Urlaub / Elternzeit / Sonderurlaub (lib/vacation/urlaubArt)
    admin.from("time_entries").select("user_id, date, day_type, start_time, end_time, break_minutes, tags").in("user_id", ids).gte("date", first).lte("date", last),
    admin.from("notdienst_entries").select("user_id, date, start_time, end_time, erledigt").in("user_id", ids).gte("date", range.start).lte("date", range.end),
    admin.from("month_closings").select("user_id, status").eq("company_id", companyId).in("user_id", ids).eq("year", year).eq("month", month),
    admin.from("salary_settings").select("user_id, monthly_target_hours, valid_from, created_at").in("user_id", ids),
    admin.from("profiles").select("user_id, contract_weekly_hours, contract_start").in("user_id", ids),
  ]);

  const target = new Map<string, number>();
  const contractStart = new Map<string, string>();
  // Lohn-Einstellung des Mitarbeiters für dieses Jahr (lib/salary/byYear)
  type SsRow = { user_id: string; monthly_target_hours: number | null; valid_from: string | null; created_at: string | null };
  for (const [u, s] of rowsForYearByUser((ss ?? []) as SsRow[], year)) {
    if (Number(s.monthly_target_hours) > 0) target.set(u, Number(s.monthly_target_hours));
  }
  if (!contractRes.error) {
    for (const c of (contractRes.data ?? []) as { user_id: string; contract_weekly_hours: number | null; contract_start: string | null }[]) {
      if (c.contract_start) contractStart.set(c.user_id, c.contract_start);
      if (c.contract_weekly_hours != null) target.set(c.user_id, monthlyTargetFromWeekly(Number(c.contract_weekly_hours)));
    }
  }

  const entries = ((te ?? []) as (TimeEntry & { user_id: string })[]).filter((e) => visible(e.user_id, e.date));
  const withData = new Set(entries.map((e) => e.user_id));
  const ndVisible = ((nd ?? []) as LohnNd[]).filter((n) => visible(n.user_id, n.date));
  // Frühester eigener Eintrag im Monat — liegt er vor dem Beitritt (Foto-Import), gilt volles Soll
  const datesOf = (uid: string) => [...entries, ...ndVisible].filter((d) => d.user_id === uid).map((d) => d.date);
  const feiertageCache = new Map<string, Record<string, string>>();
  const employees: LohnEmployee[] = people
    // deaktiviert (nicht gelöscht/ausgetreten) ohne Daten → nicht listen (bisheriges Verhalten)
    .filter((p) => { const m = memberOf.get(p.user_id); return !m || m.active || m.former || m.deletedOn !== null || withData.has(p.user_id); })
    .map((p) => {
      const bl = p.bundesland ?? "NI";
      if (!feiertageCache.has(bl)) feiertageCache.set(bl, getFeiertage(year, bl));
      const m = memberOf.get(p.user_id);
      // Löschung beendet die Zugehörigkeit wie ein Austritt → Soll im Löschmonat anteilig (Eintrittsmonat ebenso)
      const ranges = clipRanges(access.get(p.user_id)?.ranges ?? [], m?.deletedOn ?? null);
      return {
        user_id: p.user_id, name: p.full_name ?? p.email ?? "—", personal_nr: p.personal_nr ?? null,
        targetHours: target.get(p.user_id) ?? DEFAULT_TARGET_HOURS_PER_MONTH,
        feiertage: feiertageCache.get(bl)!,
        window: memberWindow(ranges, contractStart.get(p.user_id) ?? null, first, last, firstDateIn(datesOf(p.user_id), first, last)),
        hinweis: m?.deletedOn ? "gelöscht" as const : m?.former ? "ausgeschieden" as const : null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "de"));

  const rows = computeLohnRows({
    employees, entries, ndEntries: ndVisible,
    closings: new Map(((cl ?? []) as { user_id: string; status: "approved" | "submitted" }[]).map((c) => [c.user_id, c.status])),
    year, month, pauschale: company.notdienst_pauschale,
  });
  return { company, rows, monthLabel };
}
