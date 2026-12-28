import type { SalarySettings, TimeEntry, MonthSummary } from "../types";
import { DAY_TYPES } from "../constants/dayTypes";
import { calculateWorkDuration, minutesToHours, sumWorkedMinutes } from "./timeCalc";
import { calcMonthlySfn } from "./sfn";

export interface SalaryBreakdown {
  base_pay: number;
  overtime_pay: number;
  night_shift_bonus: number;
  notdienst_bonus: number;
  /** §3b EStG Zuschlag Brutto (0, wenn `sfn_enabled` false) */
  sfn_zuschlag: number;
  /** §3b EStG Anteil, der von der Lohnsteuer-Basis abgezogen wird */
  sfn_lst_frei: number;
  /** §1 SvEV Anteil, der von der SV-Basis abgezogen wird */
  sfn_sv_frei: number;
  total_gross: number;
  worked_hours: number;
  overtime_hours: number;
}

/**
 * Günün gerçek Sollstunden (dakika cinsinden).
 *
 * VEREINFACHTES MODELL (07.06.2026):
 *   Urlaub / Krank / Feiertag werden auf jedem Werktag (Mo-Fr) wie ein
 *   Standard-Arbeitstag 08:00–17:00 mit 1h Pause = 8h netto gezählt.
 *   Sa/So zählen 0. Damit ist die Differenz für den Nutzer leicht
 *   nachvollziehbar (jeder Urlaub-Tag = 8h, kein Mo-Do/Fr-Sonderfall).
 */
function getDayStdMinutes(dateStr: string): number {
  // Lokale Mitternacht — "YYYY-MM-DD" allein wäre UTC und westlich von UTC der Vortag
  const dow = new Date(`${dateStr}T00:00:00`).getDay();
  if (dow === 0 || dow === 6) return 0;
  return 8 * 60;
}

/**
 * Calculate full salary breakdown for a list of time entries in a month.
 *
 * options.notdienstDaysOverride: dışarıdan Notdienst gün sayısı (notdienst_entries
 *   tablosundan sayılmış olarak). Verilirse entries içindeki day_type=NOTDIENST
 *   sayımı yerine bu değer kullanılır.
 *   Önemli: Notdienst genelde bir ay sonra ödendiği için Salary page bunu
 *   ÖNCEKI ay'dan yüklemeli (Ocak Notdienst → Şubat Brutto).
 */
export function calculateMonthlySalary(
  entries: TimeEntry[],
  settings: SalarySettings,
  options?: {
    notdienstDaysOverride?: number;
    /** SFN hesabı için gerekli — settings.sfn_enabled=true ise geçirilmeli */
    feiertage?: Record<string, string>;
    /** Verilirse: `feiertage` içindeki girişsiz tatiller 8h sayılır (calcMonthStats ile aynı) */
    month?: { year: number; month: number };
    /** Unbezahlter Urlaub / Elternzeit: Soll'dan ve maaştan düşen dakika (calcMonthStats ile aynı) */
    sollEntfallenMin?: number;
  }
): SalaryBreakdown {
  const targetMinutes = Math.max(0, settings.monthly_target_hours * 60 - (options?.sollEntfallenMin ?? 0));
  let regularMinutes = 0;
  let overtimeMinutes = 0;
  let nightShiftMinutes = 0;
  let notdienstDays = 0;

  for (const entry of entries) {
    if (entry.day_type === DAY_TYPES.NOTDIENST) {
      notdienstDays++;
      continue;
    }

    // Bezahlte Abwesenheit: IMMER Sollstunden (Mo–Fr 8h, wie calcMonthStats), auch wenn Zeiten gespeichert sind
    if (
      entry.day_type === DAY_TYPES.KRANK    ||
      entry.day_type === DAY_TYPES.FEIERTAG ||
      entry.day_type === DAY_TYPES.URLAUB
    ) {
      regularMinutes += getDayStdMinutes(entry.date);
      continue;
    }

    if (entry.day_type === DAY_TYPES.FREI) continue;
    if (!entry.start_time || !entry.end_time) continue;

    // Sadece ARBEITEN gerçek saatler kullanır
    const { net_minutes } = calculateWorkDuration(
      entry.start_time,
      entry.end_time,
      entry.break_minutes
    );

    if (entry.is_night_shift) {
      nightShiftMinutes += net_minutes;
    } else {
      regularMinutes += net_minutes;
    }
  }

  // Auto-Feiertag: girişi olmayan tatil günleri (Mo-Fr 8h)
  if (options?.month && options.feiertage) {
    const prefix = `${options.month.year}-${String(options.month.month).padStart(2, "0")}-`;
    const entryDates = new Set(entries.map((e) => e.date));
    for (const d of Object.keys(options.feiertage)) {
      if (d.startsWith(prefix) && !entryDates.has(d)) regularMinutes += getDayStdMinutes(d);
    }
  }

  const totalWorkedMinutes = regularMinutes + nightShiftMinutes;
  const overWorkedMinutes  = Math.max(0, totalWorkedMinutes - targetMinutes);

  // Festgehalt-Logik (Almanya KOBİ standardı):
  // - Aylık brutto = Sollstunden × Stundenlohn (sözleşmedeki sabit maaş)
  // - Eğer Mehrarbeit yapılırsa (worked > soll): zuschlag eklenir
  // - Eğer worked < soll: yine tam maaş ödenir (ay tamamlanacak varsayım, Urlaub/Krank Sollstunden'i karşılar)
  const targetHours   = targetMinutes / 60;
  const workedHours   = minutesToHours(totalWorkedMinutes);
  const overtimeHours = minutesToHours(overWorkedMinutes);
  const nightHours    = minutesToHours(nightShiftMinutes);

  // Base pay: garantili Festgehalt (Soll-Stunden × Rate)
  const base_pay        = targetHours * settings.hourly_rate;
  // Mehrarbeit ek tutar (multiplier - 1, çünkü baz zaten ödendi)
  // Unter 1 (z. B. -25 oder leer) ist kein gültiger Faktor und würde vom Festgehalt abziehen
  const overtime_pay    = overtimeHours * settings.hourly_rate * Math.max(0, settings.overtime_rate_multiplier - 1);
  const night_bonus     = nightHours * settings.night_shift_bonus;
  const effectiveNotdienstDays = options?.notdienstDaysOverride ?? notdienstDays;
  const notdienst_bonus = effectiveNotdienstDays * settings.notdienst_bonus;

  // §3b EStG SFN-Zuschläge — sadece settings.sfn_enabled=true ise hesaplanır
  let sfn_zuschlag = 0, sfn_lst_frei = 0, sfn_sv_frei = 0;
  if (settings.sfn_enabled) {
    const feiertage = options?.feiertage ?? {};
    const sfn = calcMonthlySfn(entries, feiertage, settings.hourly_rate);
    sfn_zuschlag = sfn.totalZuschlag;
    sfn_lst_frei = sfn.lstFrei;
    sfn_sv_frei  = sfn.svFrei;
  }

  const total_gross = base_pay + overtime_pay + night_bonus + notdienst_bonus + sfn_zuschlag;

  return {
    base_pay,
    overtime_pay,
    night_shift_bonus: night_bonus,
    notdienst_bonus,
    sfn_zuschlag,
    sfn_lst_frei,
    sfn_sv_frei,
    total_gross,
    worked_hours:   workedHours,
    overtime_hours: overtimeHours,
  };
}

/**
 * Quick estimate: hourly rate × worked hours (no overtime/bonus breakdown).
 */
export function estimateSalary(workedMinutes: number, hourlyRate: number): number {
  return minutesToHours(workedMinutes) * hourlyRate;
}

/**
 * Build a MonthSummary from a list of time entries.
 */
export function buildMonthSummary(
  year: number,
  month: number,
  entries: TimeEntry[],
  settings: SalarySettings
): MonthSummary {
  const workedMinutes = sumWorkedMinutes(
    entries.filter((e) => e.start_time && e.end_time)
  );
  const targetMinutes = settings.monthly_target_hours * 60;
  const overtimeMinutes = workedMinutes - targetMinutes;

  const countType = (type: string) =>
    entries.filter((e) => e.day_type === type).length;

  const { total_gross } = calculateMonthlySalary(entries, settings);

  return {
    year,
    month,
    total_hours:    minutesToHours(workedMinutes),
    target_hours:   settings.monthly_target_hours,
    overtime_hours: minutesToHours(overtimeMinutes),
    arbeiten_days:  countType(DAY_TYPES.ARBEITEN),
    urlaub_days:    countType(DAY_TYPES.URLAUB),
    krank_days:     countType(DAY_TYPES.KRANK),
    notdienst_days: countType(DAY_TYPES.NOTDIENST),
    feiertag_days:  countType(DAY_TYPES.FEIERTAG),
    frei_days:      countType(DAY_TYPES.FREI),
    estimated_salary: total_gross,
  };
}
