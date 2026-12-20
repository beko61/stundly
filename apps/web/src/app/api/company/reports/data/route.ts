import { NextRequest, NextResponse } from "next/server";
import { rowForYear } from "@/lib/salary/byYear";
import { salarySettingsFromRow } from "@/lib/salary/settings";
import { applyContract, contractFromProfile, type Contract } from "@/lib/company/contract";
import { overtimeCarry } from "@/lib/vacation/overtimeCarry";
import { notdienstYearLoadRange, DEFAULT_TARGET_HOURS_PER_MONTH } from "@/lib/utils/monthStats";
import { calcYearRows, type YearlyReportInput } from "@/lib/pdf/yearlyReportPdf";
import type { SalarySettings, TimeEntry } from "@workly/shared";

/** Vorjahre für die Übertrags-Kette (wie hooks/queries/useOvertimeCarry) */
const CARRY_YEARS = 5;
import { getCompanyAdminContext } from "@/lib/company/admin";
import { getFeiertage } from "@/lib/utils/feiertage";
import { notdienstBelongsToMonth, notdienstLoadRange, notdienstMonthOf } from "@/lib/utils/weekMonth";
import { loadMemberAccess, loadMonthMembers, visibleFn } from "@/lib/company/membership";
import { applyBriefkopf, briefkopfFromCompany, COMPANY_BRIEFKOPF_SELECT } from "@/lib/company/briefkopf";
import { memberSoll } from "@/lib/company/lohn";

/**
 * GET /api/company/reports/data?year=2026&month=6&userId=<optional>
 * GET /api/company/reports/data?year=2026&scope=year&userId=<id>   → ganzes Jahr (Jahresbericht)
 *
 * Company admin için ay-bazlı veri dump (export için JSON).
 *  - userId verilirse: tek çalışan (PDF veya detail CSV için)
 *  - userId yoksa:    alle, die im Zeitraum zur Firma gehörten (Sammel-CSV, DATEV) — lib/company/membership loadMonthMembers
 *
 * Güvenlik:
 *  - company_admin gate
 *  - userId aynı şirkette mi?
 *
 * Profile field'ları PDF helper'ın ihtiyaç duyduğu şekilde döner
 * (vorname, nachname, personal_nr, abteilung, vorgesetzter, signature_data,
 *  firma_*, logo_data, company_email).
 */
export async function GET(req: NextRequest) {
  const ctx = await getCompanyAdminContext();
  if (!ctx) return NextResponse.json({ error: "Keine Berechtigung." }, { status: 403 });
  const { admin, companyId } = ctx;

  const sp = req.nextUrl.searchParams;
  const yearRaw  = parseInt(sp.get("year")  ?? "", 10);
  const monthRaw = parseInt(sp.get("month") ?? "", 10);
  const userId   = sp.get("userId");
  const isYear   = sp.get("scope") === "year";

  const now = new Date();
  const year  = Number.isInteger(yearRaw)  && yearRaw  >= 2020 && yearRaw  <= 2100 ? yearRaw  : now.getFullYear();
  const month = Number.isInteger(monthRaw) && monthRaw >= 1    && monthRaw <= 12   ? monthRaw : now.getMonth() + 1;

  const daysIn = new Date(year, month, 0).getDate();
  const firstDay = isYear ? `${year}-01-01` : `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay  = isYear ? `${year}-12-31` : `${year}-${String(month).padStart(2, "0")}-${String(daysIn).padStart(2, "0")}`;

  // ── Şirket bilgisi + Briefkopf (Migration 036; vorher nur Name/Adresse) ──
  const full = await admin.from("companies").select(COMPANY_BRIEFKOPF_SELECT).eq("id", companyId).maybeSingle();
  const company = (full.error
    ? (await admin.from("companies").select("name, address_line1, postal_code, city").eq("id", companyId).maybeSingle()).data
    : full.data) as Record<string, unknown> | null;
  const briefkopf = briefkopfFromCompany(company);

  // ── Hedef Mitarbeiter listesi ──────────────────────────────────
  let employees: Array<Record<string, unknown>> = [];
  if (userId) {
    // Tek Mitarbeiter — same-company doğrula
    const { data: emp } = await admin
      .from("profiles")
      .select("user_id, full_name, email, vorname, nachname, personal_nr, abteilung, vorgesetzter, signature_data, firma_strasse, firma_plz, firma_ort, firma_telefon, logo_data, bundesland, company_id")
      .eq("user_id", userId)
      .single();
    // auch ehemalige Mitarbeiter (Migration 042) — Daten nur aus dem Zeitraum der Zugehörigkeit
    const acc = emp ? (await loadMemberAccess(admin, companyId, [userId])).get(userId) : undefined;
    if (!emp || !acc || (!acc.former && emp.company_id !== companyId)) {
      return NextResponse.json({ error: "Mitarbeiter nicht in deinem Unternehmen" }, { status: 404 });
    }
    employees = [emp];
  } else {
    // Wer im Zeitraum zur Firma gehörte (wie Lohn-Vorbereitung und Monatsauswertung):
    // auch ausgetretene/gelöschte Mitarbeiter, niemand vor dem Beitritt; Deaktivierte wie bisher nicht.
    const { members } = await loadMonthMembers(admin, companyId, firstDay, lastDay);
    const ids = members.filter((m) => m.active || m.former || m.deletedOn !== null).map((m) => m.user_id);
    const { data: list } = ids.length > 0
      ? await admin
          .from("profiles")
          .select("user_id, full_name, email, vorname, nachname, personal_nr, abteilung, vorgesetzter, signature_data, firma_strasse, firma_plz, firma_ort, firma_telefon, logo_data, bundesland")
          .in("user_id", ids)
          .order("nachname", { ascending: true })
      : { data: [] };
    employees = list ?? [];
  }
  const userIds = employees.map(e => e.user_id as string);
  const access = await loadMemberAccess(admin, companyId, userIds);
  const visible = visibleFn(access);

  // ── Time entries (aylık) ───────────────────────────────────────
  const { data: timeEntries } = userIds.length > 0
    ? await admin
        .from("time_entries")
        .select("user_id, id, date, start_time, end_time, break_minutes, day_type, note, is_night_shift, tags")
        .in("user_id", userIds)
        .gte("date", firstDay).lte("date", lastDay)
        .order("date", { ascending: true })
    : { data: [] };

  // ── Notdienst — hafta-Pazar-ay-atfı ────────────────────────────
  // Bir Notdienst-Woche, haftasının Pazar'ının bulunduğu ayda sayılır.
  // Monat: ab Vormonat laden — DATEV-Brutto zahlt den Notdienst-Bonus des Vormonats (wie Gehalt).
  const pm = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
  const ndRange = isYear
    ? { start: notdienstLoadRange(year, 1).start, end: notdienstLoadRange(year, 12).end }
    : { start: notdienstLoadRange(pm.y, pm.m).start, end: notdienstLoadRange(year, month).end };
  const { data: ndRaw } = userIds.length > 0
    ? await admin
        .from("notdienst_entries")
        .select("user_id, date, start_time, end_time, erledigt, kunde, adresse, note")
        .in("user_id", userIds)
        .gte("date", ndRange.start).lte("date", ndRange.end)
        .order("date", { ascending: true })
    : { data: [] };
  const ndEntries = (ndRaw ?? []).filter(n => isYear
    ? Array.from({ length: 12 }, (_, i) => i + 1).some(m => notdienstBelongsToMonth(n.date, year, m))
    : notdienstBelongsToMonth(n.date, year, month));
  const ndVormonat = isYear ? [] : (ndRaw ?? []).filter(n => notdienstBelongsToMonth(n.date, pm.y, pm.m));

  // ── Lohn-Einstellungen + Vertrag (DATEV, Soll für PDF) ─────────
  // Gleiche Priorität wie Lohn-Vorbereitung und Gehalt: Vertrag > Lohn-Einstellung > 174
  const [{ data: salaryRows }, contractRes, pauschaleRes] = userIds.length > 0
    ? await Promise.all([
        admin.from("salary_settings").select("*").in("user_id", userIds),
        admin.from("profiles").select("user_id, contract_weekly_hours, contract_vacation_days, contract_start").in("user_id", userIds),
        admin.from("companies").select("notdienst_pauschale").eq("id", companyId).maybeSingle(),
      ])
    : [{ data: [] }, { data: [], error: null }, { data: null, error: null }];
  const rawPauschale = pauschaleRes.error ? null : (pauschaleRes.data as { notdienst_pauschale: number | string | null } | null)?.notdienst_pauschale;
  const pauschale = rawPauschale != null ? Number(rawPauschale) : null;
  const contractByUser = new Map<string, Contract | null>();
  if (!contractRes.error) {
    for (const r of (contractRes.data ?? []) as Record<string, unknown>[]) contractByUser.set(String(r["user_id"]), contractFromProfile(r));
  }
  const allSalaryRows = (salaryRows ?? []) as (SalarySettings & { created_at?: string | null })[];
  const settingsFor = (uid: string, y = year): SalarySettings => {
    const row = rowForYear(allSalaryRows.filter((r) => r.user_id === uid), y);
    const base = row ? salarySettingsFromRow(row) : salarySettingsFromRow({
      id: "", user_id: uid, valid_from: `${y}-01-01`, hourly_rate: 0, overtime_rate_multiplier: 1,
      night_shift_bonus: 0, notdienst_bonus: 0, monthly_target_hours: DEFAULT_TARGET_HOURS_PER_MONTH,
    });
    if (!(base.monthly_target_hours > 0)) base.monthly_target_hours = DEFAULT_TARGET_HOURS_PER_MONTH;
    const c = contractByUser.get(uid) ?? null;
    // Steuerdaten des Mitarbeiters gehen nicht an den Browser der Firma (Brutto braucht sie nicht)
    delete base.steuerklasse; delete base.kirchensteuer; delete base.hat_kinder; delete base.tax_mode; delete base.manuell_abzug;
    return applyContract(base, pauschale != null ? { ...(c ?? { weekly_hours: null, vacation_days: null, start_date: null }), notdienst_pauschale: pauschale } : c);
  };

  // ── Feiertage je Mitarbeiter (sein Bundesland, Standard NI) ────
  const feiertageCache = new Map<string, Record<string, string>>();
  const feiertageFor = (bl: string) => {
    if (!feiertageCache.has(bl)) feiertageCache.set(bl, getFeiertage(year, bl));
    return feiertageCache.get(bl)!;
  };
  const bundesland = (employees[0]?.bundesland as string) ?? "NI";

  // ── Löschdatum (Löschung beendet die Zugehörigkeit wie ein Austritt) ──
  const { data: delRows } = userIds.length > 0
    ? await admin.from("profiles").select("user_id, deleted_at").in("user_id", userIds)
    : { data: [] };
  const deletedOn = new Map(((delRows ?? []) as { user_id: string; deleted_at: string | null }[])
    .filter((r) => r.deleted_at).map((r) => [r.user_id, r.deleted_at!.slice(0, 10)]));

  const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  // Gleiches Soll wie Lohn-Vorbereitung (Ein-/Austritt bzw. Löschung mitten im Monat → anteilig)
  // bis: Stichtag (Jahresbericht-Konto "bis heute") — begrenzt den Zeitraum wie eine Löschung
  const sollFor = (uid: string, targetHours: number, feiertage: Record<string, string>, entryDates: string[], y: number, m: number, bis: string | null = null) => {
    const del = deletedOn.get(uid) ?? null;
    return memberSoll({
      targetHours, feiertage, year: y, month: m, entryDates,
      ranges: access.get(uid)?.ranges ?? [], deletedOn: bis && (!del || bis < del) ? bis : del,
      contractStart: contractByUser.get(uid)?.start_date ?? null,
    });
  };

  // ── Jahresbericht: Überstunden-Übertrag aus den Vorjahren (Kette wie useOvertimeCarry) ──
  // Saldo je Vorjahr = Arbeitszeitkonto seines Jahresberichts (Soll nur für die Zeit der Zugehörigkeit)
  let uebertragMins: number | null = null;
  if (isYear && userId) {
    const thisYear = now.getFullYear();
    const years = Array.from({ length: CARRY_YEARS }, (_, i) => year - 1 - i).filter((y) => y <= thisYear);
    if (years.length > 0) {
      const oldest = years[years.length - 1]!;
      const [{ data: oldTe }, { data: oldNd }] = await Promise.all([
        admin.from("time_entries").select("date, start_time, end_time, break_minutes, day_type, tags")
          .eq("user_id", userId).gte("date", `${oldest}-01-01`).lte("date", `${year - 1}-12-31`),
        admin.from("notdienst_entries").select("date, start_time, end_time, erledigt")
          .eq("user_id", userId).gte("date", notdienstYearLoadRange(oldest).start).lte("date", notdienstYearLoadRange(year - 1).end),
      ]);
      const te = ((oldTe ?? []) as TimeEntry[]).filter((e) => visible(userId, e.date));
      const nd = ((oldNd ?? []) as YearlyReportInput["notdienst"]).filter((n) => visible(userId, n.date));
      const dates = [...te, ...nd].map((e) => e.date);
      const yearDiffs: Record<number, number> = {};
      for (const y of years) {
        const entries = te.filter((e) => e.date.startsWith(`${y}-`));
        const feiertage = getFeiertage(y, bundesland);
        const targetHoursPerMonth = settingsFor(userId, y).monthly_target_hours;
        const soll = (m: number, bis?: string) => sollFor(userId, targetHoursPerMonth, feiertage, dates, y, m, bis);
        yearDiffs[y] = entries.length === 0 ? 0 : calcYearRows({
          year: y, entries, feiertage, targetHoursPerMonth, today: now,
          notdienst: nd.filter((n) => notdienstMonthOf(n.date).year === y),
          sollMonate: Array.from({ length: 12 }, (_, i) => soll(i + 1)),
          ...(y === thisYear ? { sollHeute: soll(now.getMonth() + 1, todayLocal) } : {}),
        }).totals.kontoMins;
      }
      uebertragMins = overtimeCarry(allSalaryRows.filter((r) => r.user_id === userId), year, yearDiffs).carryMin;
    }
  }

  // ── Aggregate Mitarbeiter bazlı ────────────────────────────────
  const result = employees.map(emp => {
    const uid = emp.user_id as string;
    const base = settingsFor(uid);
    const entries   = (timeEntries ?? []).filter(t => t.user_id === uid && visible(uid, t.date));
    const notdienst = (ndEntries  ?? []).filter(n => n.user_id === uid && visible(uid, n.date));
    const ft = feiertageFor((emp.bundesland as string | null) ?? "NI");
    // wie Lohn: alle sichtbaren Notdienste mit Datum im Monat (firstDateIn filtert)
    const entryDates = [...entries, ...(ndRaw ?? []).filter(n => n.user_id === uid && visible(uid, n.date))].map((e) => e.date as string);
    const sollIn = (m: number, bis: string | null = null) => sollFor(uid, base.monthly_target_hours, ft, entryDates, year, m, bis);
    const soll = isYear ? { targetHours: base.monthly_target_hours, feiertage: ft } : sollIn(month);
    const settings = { ...base, monthly_target_hours: soll.targetHours };
    return {
      profile: applyBriefkopf(emp, briefkopf),
      entries,
      notdienst,
      /** Notdienste des Vormonats (nur Monat) — DATEV-Bonus */
      notdienstVormonat: ndVormonat.filter(n => n.user_id === uid && visible(uid, n.date)),
      settings,
      targetHoursPerMonth: soll.targetHours,
      feiertage: soll.feiertage,
      /** Jahr: Soll je Monat (Index 0 = Januar), gleiche Rechnung wie der Monatsbericht */
      ...(isYear ? { sollMonate: Array.from({ length: 12 }, (_, i) => sollIn(i + 1)) } : {}),
      /** Jahr = laufendes Jahr: Soll des laufenden Monats bis heute (Arbeitszeitkonto "Stand heute") */
      ...(isYear && year === now.getFullYear() ? { sollHeute: sollIn(now.getMonth() + 1, todayLocal) } : {}),
      uebertragMins,
    };
  });

  return NextResponse.json({
    year, month, scope: isYear ? "year" : "month", bundesland,
    companyName: (company as { name?: string } | null)?.name ?? null,
    feiertage: feiertageFor(bundesland),
    employees: result,
  });
}
