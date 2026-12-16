/**
 * Gehaltseinstellungen + Notdienst-Abrechnungsmonat — gemeinsam für Gehalt und Dashboard,
 * damit beide denselben Brutto-Betrag zeigen (calculateMonthlySalary aus @workly/shared).
 */
import { calculateMonthlySalary } from "@workly/shared";
import type { SalarySettings, SalaryBreakdown, Steuerklasse, KirchensteuerRate, TaxMode, TimeEntry } from "@workly/shared";
import { notdienstBelongsToMonth } from "@/lib/utils/weekMonth";
import { sollEntfallenMinOf } from "@/lib/utils/monthStats";

/** DB-Zeile (numeric kommt teils als String) → typisierte Einstellungen */
export function salarySettingsFromRow(row: SalarySettings): SalarySettings {
  return {
    id:                       row.id,
    user_id:                  row.user_id,
    valid_from:               row.valid_from,
    hourly_rate:              Number(row.hourly_rate),
    overtime_rate_multiplier: Number(row.overtime_rate_multiplier),
    night_shift_bonus:        Number(row.night_shift_bonus),
    notdienst_bonus:          Number(row.notdienst_bonus),
    monthly_target_hours:     Number(row.monthly_target_hours),
    steuerklasse:             (row.steuerklasse as Steuerklasse | null) ?? "I",
    kirchensteuer:            (Number(row.kirchensteuer ?? 0) as KirchensteuerRate),
    hat_kinder:               Boolean(row.hat_kinder ?? false),
    tax_mode:                 (row.tax_mode as TaxMode | null) ?? "auto",
    manuell_abzug:            Number(row.manuell_abzug ?? 0),
    urlaub_anspruch:          Number(row.urlaub_anspruch ?? 30),
    sfn_enabled:              Boolean(row.sfn_enabled ?? false),
    employment_start_date:    row.employment_start_date ?? null,
    employment_end_date:      row.employment_end_date   ?? null,
    urlaub_carry_over:        Number(row.urlaub_carry_over ?? 0),
    // Migration 044 (test + live seit 19.11.2026); null = automatisch
    ueberstunden_uebertrag:   row.ueberstunden_uebertrag == null ? null : Number(row.ueberstunden_uebertrag),
  };
}

/** Stundenlohn wirklich eingetragen? (sonst kein geschätztes Brutto mit Platzhalter-Lohn) */
export function hasHourlyRate(row: SalarySettings | null | undefined): boolean {
  return !!row && Number(row.hourly_rate) > 0;
}

/**
 * Notdienste im Brutto eines Monats = die des VORMONATS (Januar: Dezember des Vorjahres).
 * Welcher Monat: Wochen-Sonntag-Regel (notdienstMonthOf) wie Zeit/Berichte — nicht das Kalenderdatum.
 * ndDates muss deshalb ab notdienstLoadRange(Vormonat).start geladen sein (bis 6 Tage vor dem 1.).
 */
export function notdienstDaysForBilling(ndDates: readonly string[], billingYear: number, billingMonth: number): number {
  const prevMonth = billingMonth === 1 ? 12 : billingMonth - 1;
  const prevYear  = billingMonth === 1 ? billingYear - 1 : billingYear;
  return ndDates.filter(d => notdienstBelongsToMonth(d, prevYear, prevMonth)).length;
}

/**
 * Brutto eines Monats — EINE Rechnung für Gehalt, Dashboard und Firma (DATEV).
 * entries = Zeiteinträge dieses Monats; ndDates = Notdienst-Daten inkl. Vormonat (siehe oben);
 * settings = Lohn-Einstellung des Jahres, Firmenvertrag schon angewendet (applyContract).
 */
export function bruttoForMonth(input: {
  entries:   TimeEntry[];
  ndDates:   readonly string[];
  settings:  SalarySettings;
  feiertage: Record<string, string>;
  year:      number;
  month:     number;
}): SalaryBreakdown {
  const { entries, ndDates, settings, feiertage, year, month } = input;
  return calculateMonthlySalary(entries, settings, {
    notdienstDaysOverride: notdienstDaysForBilling(ndDates, year, month),
    feiertage, month: { year, month }, sollEntfallenMin: sollEntfallenMinOf(entries),
  });
}
