"use client";

import { notdienstLoadRange } from "@/lib/utils/weekMonth";
import { Icon } from "@/components/ui/Icon";
import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { dbErrorText } from "@/lib/supabase/errorText";
import {
  calculateMonthlySalary,
  calcNettoFromBrutto,
  calcKrankheitEpisodes,
  ENTGFG_KRANKHEIT_LIMIT_DAYS,
} from "@workly/shared";
import type { TimeEntry, SalarySettings, KrankheitEpisode } from "@workly/shared";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTrackerStore } from "@/store/trackerStore";
import { usePrivacyMode, maskMoney } from "@/lib/privacy";
import { getFeiertage } from "@/lib/utils/feiertage";
import { sollEntfallenMinOf } from "@/lib/utils/monthStats";
import { RecordModal } from "./components/RecordModal";
import { SalaryHeader } from "./components/SalaryHeader";
import { YearlyCharts } from "./components/YearlyCharts";
import { TaxSettingsCard } from "./components/TaxSettingsCard";
import { SettingsCard } from "./components/SettingsCard";
import { MonthBreakdown } from "./components/MonthBreakdown";
import { useTimeEntriesQuery, useTimeEntriesRangeQuery } from "@/hooks/queries/useTimeEntries";
import { useNotdienstEntriesQuery } from "@/hooks/queries/useNotdienstEntries";
import { useSalarySettingsQuery, useUpsertSalarySettings } from "@/hooks/queries/useSalarySettings";
import { useCompanyMembership } from "@/hooks/queries/useCompanyMembership";
import { applyContract } from "@/lib/company/contract";
import { urlaubskontoFor } from "@/lib/vacation/urlaubskonto";
import { salarySettingsFromRow, notdienstDaysForBilling as ndBilling } from "@/lib/salary/settings";
import { usePlan } from "@/hooks/usePlan";
import { SALARY_LS_KEY } from "@/lib/salary/byYear";
import { useOvertimeCarry } from "@/hooks/queries/useOvertimeCarry";
import { PlusBadge, PlusSheet } from "@/components/plan/PlusSheet";

const MONTHS     = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const MONTHS_S   = ["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];
const LS_KEY     = SALARY_LS_KEY; // Browser-Kopie mit _year (lib/salary/byYear)

interface MonthRecord {
  id:        string;
  user_id:   string;
  year:      number;
  month:     number;
  brutto:    number;
  netto:     number;
  note:      string | null;
}

const DEFAULT_SETTINGS: SalarySettings = {
  id: "local", user_id: "local", valid_from: "",
  hourly_rate:              15,
  overtime_rate_multiplier: 1.25,
  night_shift_bonus:        3,
  notdienst_bonus:          50,
  monthly_target_hours:     174,
  steuerklasse:             "I",
  kirchensteuer:            0,
  hat_kinder:               false,
  tax_mode:                 "auto",
  manuell_abzug:            0,
  urlaub_anspruch:          30,
  sfn_enabled:              false,
  employment_start_date:    null,
  employment_end_date:      null,
  urlaub_carry_over:        0,
  ueberstunden_uebertrag:   null,
};

function loadLocalSettings(): SalarySettings {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) as Partial<SalarySettings> };
  } catch { /* ignore */ }
  return DEFAULT_SETTINGS;
}

export default function SalaryPage() {
  const now = new Date();
  const [year,     setYear]     = useState(now.getFullYear());
  const [month,    setMonth]    = useState(now.getMonth() + 1);
  const router = useRouter();
  const setTrackerMonth = useTrackerStore(s => s.setMonth);
  // ── RQ hooks ─────────────────────────────────────────────────────────────
  // Erst übernehmen, wenn die Query wirklich fertig ist: isPending deckt die noch unbekannte User-ID
  // (Query deaktiviert → isLoading wäre false), isFetching einen veralteten Cache-Stand (z. B. "noch keine
  // Einstellungen" aus localStorage vor der Einrichtung). Sonst wurden Standardwerte (15 €/h, 174 h)
  // geladen und per Auto-Save gespeichert.
  const { data: salaryData, isPending: lSalaryPending, isFetching: lSalaryFetching } = useSalarySettingsQuery(year);
  const lSalarySettings = lSalaryPending || lSalaryFetching;
  const upsertSalarySettings = useUpsertSalarySettings();

  const [records,  setRecords]  = useState<MonthRecord[]>([]);
  const plan = usePlan();
  const detail = plan.can("salary_details"); // Basic: nur Brutto
  const [plusOpen, setPlusOpen] = useState(false);
  const [settings, setSettings] = useState<SalarySettings>(DEFAULT_SETTINGS);
  const [settingsSaved,  setSettingsSaved]  = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Einstellungen gelten je Jahr: geladen wird für das angezeigte Jahr; gespeichert wird nur,
  // was der Nutzer ändert — in das Jahr, in dem er es geändert hat (pending.year).
  const hydratedYear = useRef<number | null>(null);
  const pending = useRef<{ year: number; settings: SalarySettings } | null>(null);

  // Modal state
  const [recordModal, setRecordModal] = useState(false);
  const [mBrutto, setMBrutto] = useState("");
  const [mNetto,  setMNetto]  = useState("");
  const [mNote,   setMNote]   = useState("");
  const [mSaving, setMSaving] = useState(false);

  function saveSettings(p: { year: number; settings: SalarySettings }) {
    const st = p.settings;
    try { localStorage.setItem(LS_KEY, JSON.stringify({ ...st, _year: p.year })); } catch { /* privat/voll — DB-Speichern trotzdem */ }
    const values = {
      hourly_rate:              st.hourly_rate,
      overtime_rate_multiplier: st.overtime_rate_multiplier,
      night_shift_bonus:        st.night_shift_bonus,
      notdienst_bonus:          st.notdienst_bonus,
      monthly_target_hours:     st.monthly_target_hours,
      steuerklasse:             st.steuerklasse ?? "I",
      kirchensteuer:            st.kirchensteuer ?? 0,
      hat_kinder:               st.hat_kinder ?? false,
      tax_mode:                 st.tax_mode ?? "auto",
      manuell_abzug:            st.manuell_abzug ?? 0,
      urlaub_anspruch:          st.urlaub_anspruch ?? 30,
      sfn_enabled:              st.sfn_enabled ?? false,
      employment_start_date:    st.employment_start_date ?? null,
      employment_end_date:      st.employment_end_date ?? null,
      urlaub_carry_over:        st.urlaub_carry_over ?? 0,
      ueberstunden_uebertrag:   st.ueberstunden_uebertrag ?? null,
    };
    upsertSalarySettings.mutate({ year: p.year, values }, {
      onSuccess: () => {
        setSettingsSaved(true);
        setTimeout(() => setSettingsSaved(false), 1500);
      },
      onError: (err) => {
        // Nicht verlieren: beim nächsten Änderungs-/Jahreswechsel erneut versuchen
        if (!pending.current) pending.current = p;
        alert("Einstellungen konnten nicht gespeichert werden: " + (err instanceof Error ? err.message : "Fehler"));
      },
    });
  }

  // Beim Verlassen der Seite: noch wartende (entprellte) Änderung nicht verwerfen
  const saveSettingsRef = useRef(saveSettings);
  saveSettingsRef.current = saveSettings;
  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (pending.current) { saveSettingsRef.current(pending.current); pending.current = null; }
  }, []);

  /** Änderung durch den Nutzer (Karten) — wird für das angezeigte Jahr gespeichert */
  function editSettings(next: SalarySettings | ((s: SalarySettings) => SalarySettings)) {
    setSettings((s) => {
      const n = typeof next === "function" ? next(s) : next;
      pending.current = { year, settings: n };
      return n;
    });
  }

  // Einstellungen des angezeigten Jahres laden (erneut beim Jahreswechsel; offene Änderung vorher speichern)
  useEffect(() => {
    if (lSalarySettings) return; // hâlâ fetching
    if (hydratedYear.current === year) return;
    if (pending.current && pending.current.year !== year) {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveSettings(pending.current);
      pending.current = null;
    }
    const loaded = salaryData ? salarySettingsFromRow(salaryData) : loadLocalSettings();
    // Überstunden-Übertrag gilt nur für das Jahr seiner Zeile — Zeile eines Vorjahres → automatisch
    if (salaryData && !String(salaryData.valid_from ?? "").startsWith(`${year}-`)) {
      loaded.ueberstunden_uebertrag = null;
    }
    setSettings(loaded);
    if (salaryData) localStorage.setItem(LS_KEY, JSON.stringify({ ...loaded, _year: year }));
    hydratedYear.current = year;
    setSettingsLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salaryData, lSalarySettings, year]);

  // Vertragsdaten der Firma haben Vorrang (Soll-Stunden, Urlaubsanspruch, Beschäftigt seit)
  const { data: membership } = useCompanyMembership();
  const contract = membership?.contract ?? null;
  useEffect(() => {
    if (!settingsLoaded || !contract) return;
    setSettings(s => {
      const n = applyContract(s, contract);
      return n.monthly_target_hours === s.monthly_target_hours
        && n.urlaub_anspruch === s.urlaub_anspruch
        && n.employment_start_date === s.employment_start_date
        && n.notdienst_bonus === s.notdienst_bonus ? s : n;
    });
  }, [settingsLoaded, contract, year]);

  // Auto-save: nur Nutzeränderungen (pending), entprellt, in ihr Jahr
  useEffect(() => {
    if (!settingsLoaded || !pending.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (!pending.current) return;
      saveSettings(pending.current);
      pending.current = null;
    }, 600);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, settingsLoaded]);

  // yearEntries artık RQ hook'tan geliyor (aşağıda)
  const [bundesland,  setBundesland]  = useState("NI");

  // Bundesland aus Profil (Feiertage-Lookup für SFN §3b)
  useEffect(() => {
    async function loadBundesland() {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data } = await supabase
        .from("profiles").select("bundesland")
        .eq("user_id", session.user.id).maybeSingle();
      if (data?.bundesland) setBundesland(data.bundesland as string);
    }
    void loadBundesland();
  }, []);

  const feiertage = useMemo(() => getFeiertage(year, bundesland), [year, bundesland]);
  const otCarry = useOvertimeCarry(year, bundesland);

  // ── RQ hooks: time_entries (month + year) + notdienst (year, önceki Aralık dahil) ──
  const yearStart = `${year}-01-01`;
  const yearEnd   = `${year}-12-31`;
  const ndStart   = notdienstLoadRange(year - 1, 12).start; // Ocak salary için önceki Aralık payı (Wochen-Sonntag-Regel: Woche kann im November beginnen)
  const ndEnd     = `${year}-12-31`;

  const { data: monthEntriesRaw = [], isLoading: lMonth } = useTimeEntriesQuery(year, month);
  const { data: yearEntriesRaw  = [], isLoading: lYear  } = useTimeEntriesRangeQuery(yearStart, yearEnd);
  const { data: ndRawEntries    = [], isLoading: lNd    } = useNotdienstEntriesQuery(ndStart, ndEnd);

  const entries     = monthEntriesRaw as TimeEntry[];
  const yearEntries = yearEntriesRaw  as TimeEntry[];

  // Sadece date kolonu lazım — notdienst dates için mapping
  const yearNotdienstDates = useMemo(
    () => ndRawEntries.map(n => n.date),
    [ndRawEntries],
  );

  const loading = lMonth || lYear || lNd;

  // salary_records — henüz RQ hook yok, direct supabase kaldı
  useEffect(() => {
    async function loadRecords() {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data } = await supabase.from("salary_records").select("*")
        .eq("user_id", session.user.id).eq("year", year).order("month");
      if (data) setRecords(data as MonthRecord[]);
    }
    void loadRecords();
  }, [year]);

  /** Bu ayın brutto'suna giren Notdienst sayısı = ÖNCEKI ay'ın Notdienst'leri.
   *  Ocak için: önceki yılın Aralık ayı. */
  function notdienstDaysForBilling(billingYear: number, billingMonth: number): number {
    return ndBilling(yearNotdienstDates, billingYear, billingMonth);
  }

  // Auto-calc: 12 ay brutto + netto serisi (time_entries'ten)
  // Notdienst bir önceki ayın işidir → her ayın brutto'suna PREVIOUS month'un Notdienst'i ekleniyor
  const yearlyAuto = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      const monthEntries = yearEntries.filter(e => {
        // Datum als Text lesen — new Date("YYYY-MM-DD") ist UTC und kippte je nach Zeitzone in den Vormonat
        return Number(e.date.slice(5, 7)) === m && Number(e.date.slice(0, 4)) === year;
      });
      const ndDays = notdienstDaysForBilling(year, m);
      const bd = calculateMonthlySalary(monthEntries, settings, {
        notdienstDaysOverride: ndDays, feiertage, month: { year, month: m }, sollEntfallenMin: sollEntfallenMinOf(monthEntries),
      });
      const nc = calcNettoFromBrutto({
        year,
        monthBrutto:   bd.total_gross,
        steuerklasse:  settings.steuerklasse  ?? "I",
        kirchensteuer: settings.kirchensteuer ?? 0,
        hatKinder:     settings.hat_kinder    ?? false,
        taxMode:       settings.tax_mode      ?? "auto",
        manuellAbzug:  settings.manuell_abzug ?? 0,
        sfnLstFrei:    bd.sfn_lst_frei,
        sfnSvFrei:     bd.sfn_sv_frei,
      });
      return { month: m, brutto: bd.total_gross, netto: nc.netto, ndDays };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearEntries, year, settings, yearNotdienstDates, feiertage]);

  const yearlyAutoMax = Math.max(...yearlyAuto.map(a => a.brutto), 1);
  const yearlyAutoBruttoTotal = yearlyAuto.reduce((s, a) => s + a.brutto, 0);
  const yearlyAutoNettoTotal  = yearlyAuto.reduce((s, a) => s + a.netto, 0);

  /** Year-to-Date: nur abgeschlossene Monate (Brutto > 0 ODER vergangene Monate). */
  const ytd = useMemo(() => {
    const today = new Date();
    const isCurrentYear = year === today.getFullYear();
    const isPastYear    = year < today.getFullYear();
    // Vollständig abgeschlossene Monate (1-indexed):
    //   Vergangenes Jahr -> alle 12
    //   Aktuelles Jahr   -> aktueller Monat - 1 (Mai im Juni)
    //   Zukünftiges Jahr -> 0
    const completedMonths =
      isPastYear    ? 12 :
      isCurrentYear ? today.getMonth() :
                      0;
    const slice = yearlyAuto.slice(0, completedMonths);
    const brutto = slice.reduce((s, m) => s + m.brutto, 0);
    const netto  = slice.reduce((s, m) => s + m.netto,  0);
    const withData = slice.filter(m => m.brutto > 0).length;
    return { brutto, netto, completedMonths, withData };
  }, [yearlyAuto, year]);

  /** Bu ay brutto = bu ay çalışma + ÖNCEKI ay Notdienst (ödeme gecikmesi). */
  const currentMonthNotdienstDays = notdienstDaysForBilling(year, month);
  const breakdown = useMemo(
    () => calculateMonthlySalary(entries, settings, {
      notdienstDaysOverride: currentMonthNotdienstDays, feiertage, month: { year, month }, sollEntfallenMin: sollEntfallenMinOf(entries),
    }),
    [entries, settings, currentMonthNotdienstDays, feiertage, year, month],
  );

  // Otomatik Netto-Berechnung (Almanya 2024)
  const nettoCalc = useMemo(() => calcNettoFromBrutto({
    year,
    monthBrutto:   breakdown.total_gross,
    steuerklasse:  settings.steuerklasse  ?? "I",
    kirchensteuer: settings.kirchensteuer ?? 0,
    hatKinder:     settings.hat_kinder    ?? false,
    taxMode:       settings.tax_mode      ?? "auto",
    manuellAbzug:  settings.manuell_abzug ?? 0,
    sfnLstFrei:    breakdown.sfn_lst_frei,
    sfnSvFrei:     breakdown.sfn_sv_frei,
  }), [breakdown.total_gross, breakdown.sfn_lst_frei, breakdown.sfn_sv_frei,
       settings.steuerklasse, settings.kirchensteuer,
       settings.hat_kinder, settings.tax_mode, settings.manuell_abzug, year]);

  /** What-if simülatörü: Stundenlohn +1 € senaryosu, aylık Netto farkı.
   *  Kullanıcının pazarlık değeri için: "+1 €/h ne kazandırır?" */
  const whatIfPlusOne = useMemo(() => {
    const settingsPlus = { ...settings, hourly_rate: settings.hourly_rate + 1 };
    const bdPlus = calculateMonthlySalary(entries, settingsPlus, {
      notdienstDaysOverride: currentMonthNotdienstDays, feiertage, month: { year, month }, sollEntfallenMin: sollEntfallenMinOf(entries),
    });
    const ncPlus = calcNettoFromBrutto({
      year,
      monthBrutto:   bdPlus.total_gross,
      steuerklasse:  settings.steuerklasse  ?? "I",
      kirchensteuer: settings.kirchensteuer ?? 0,
      hatKinder:     settings.hat_kinder    ?? false,
      taxMode:       settings.tax_mode      ?? "auto",
      manuellAbzug:  settings.manuell_abzug ?? 0,
      sfnLstFrei:    bdPlus.sfn_lst_frei,
      sfnSvFrei:     bdPlus.sfn_sv_frei,
    });
    return {
      bruttoDelta: bdPlus.total_gross - breakdown.total_gross,
      nettoDelta:  ncPlus.netto       - nettoCalc.netto,
    };
  }, [entries, settings, currentMonthNotdienstDays, feiertage, year, month, breakdown.total_gross, nettoCalc.netto]);

  // §3 EntgFG — Krank-Episoden auf yearEntries (kalenderdays)
  const krankheitEpisodes = useMemo<KrankheitEpisode[]>(
    () => calcKrankheitEpisodes(yearEntries),
    [yearEntries],
  );
  const krankheitOverLimit = krankheitEpisodes.filter(e => e.days > ENTGFG_KRANKHEIT_LIMIT_DAYS);

  // §5 + §7 BUrlG — Urlaubskonto (Zwölftelung + Übertrag/Verfall 31.03)
  const urlaubskonto = useMemo(() => urlaubskontoFor({ settings, yearEntries, year }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.urlaub_anspruch, settings.employment_start_date, settings.employment_end_date,
      settings.urlaub_carry_over, yearEntries, year]);

  const [moneyHidden, togglePrivacy] = usePrivacyMode();
  const fmtEur    = (n: number) => maskMoney(n, moneyHidden);
  const fmtEurNoCents = (n: number) => maskMoney(n, moneyHidden, { decimals: 0 });

  // Yearly totals from records
  const yearlyBrutto = records.reduce((s, r) => s + r.brutto, 0);
  const yearlyNetto  = records.reduce((s, r) => s + r.netto,  0);
  const yearlyMax    = Math.max(...records.map(r => r.brutto), 1);

  // Current month record
  const curRecord = records.find(r => r.month === month);

  function prevMonth() { if (month === 1) { setYear(y => y-1); setMonth(12); } else setMonth(m => m-1); }
  function nextMonth() { if (month === 12) { setYear(y => y+1); setMonth(1); } else setMonth(m => m+1); }

  function openRecordModal() {
    setMBrutto(curRecord ? String(curRecord.brutto) : String(breakdown.total_gross.toFixed(2)));
    setMNetto(curRecord ? String(curRecord.netto) : "");
    setMNote(curRecord?.note ?? "");
    setRecordModal(true);
  }

  async function saveRecord() {
    setMSaving(true);
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { setMSaving(false); return; }

    const payload = {
      user_id: session.user.id,
      year,
      month,
      brutto:  parseFloat(mBrutto) || 0,
      netto:   parseFloat(mNetto)  || 0,
      note:    mNote || null,
    };

    if (curRecord) {
      const { error } = await supabase.from("salary_records").update(payload).eq("id", curRecord.id);
      if (error) { setMSaving(false); alert(dbErrorText(error, "Speichern fehlgeschlagen — bitte erneut versuchen.")); return; }
      setRecords(prev => prev.map(r => r.month === month ? { ...r, ...payload } : r));
    } else {
      const { data, error } = await supabase.from("salary_records").insert(payload).select().single();
      if (error || !data) { setMSaving(false); alert(dbErrorText(error, "Speichern fehlgeschlagen — bitte erneut versuchen.")); return; }
      setRecords(prev => [...prev, data as MonthRecord].sort((a,b) => a.month - b.month));
    }

    setMSaving(false);
    setRecordModal(false);
  }

  async function deleteRecord() {
    if (!curRecord) return;
    const supabase = createClient();
    const { error } = await supabase.from("salary_records").delete().eq("id", curRecord.id);
    if (error) { alert(dbErrorText(error, "Löschen fehlgeschlagen — bitte erneut versuchen.")); return; }
    setRecords(prev => prev.filter(r => r.month !== month));
    setRecordModal(false);
  }

  return (
    <>
      <SalaryHeader
        year={year}
        month={month}
        moneyHidden={moneyHidden}
        onYearChange={setYear}
        onPrevMonth={prevMonth}
        onNextMonth={nextMonth}
        onTogglePrivacy={togglePrivacy}
      />

      <div style={{ padding: "20px 16px 40px", display: "flex", flexDirection: "column", gap: 16, maxWidth: 960, margin: "0 auto" }}>

        <SettingsCard
          settings={settings}
          onChange={editSettings}
          loading={loading}
          ready={settingsLoaded}
          settingsSaved={settingsSaved}
          month={month}
          entriesCount={entries.length}
          totalGross={breakdown.total_gross}
          netto={nettoCalc.netto}
          fmtEur={fmtEur}
          whatIfNettoDelta={whatIfPlusOne.nettoDelta}
          simple={!detail}
          overtimeCarry={{ year, autoHours: Math.round(otCarry.autoMin / 60 * 100) / 100 }}
          locked={{
            monthly_target_hours:  contract?.weekly_hours  != null,
            urlaub_anspruch:       contract?.vacation_days != null,
            employment_start_date: contract?.start_date    != null,
            notdienst_bonus:       contract?.notdienst_pauschale != null,
          }}
        />

        {detail ? <TaxSettingsCard settings={settings} onChange={editSettings} /> : (
          <button type="button" className="card" onClick={() => setPlusOpen(true)} style={{
            textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", gap: 6, color: "var(--text)",
          }}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>Lohn im Detail <PlusBadge /></span>
            <span style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
              Netto, Steuerklasse, Zuschläge, Monats- und Jahresübersicht — mit Stundly Plus.
            </span>
          </button>
        )}
        {plusOpen && <PlusSheet feature="salary_details" onClose={() => setPlusOpen(false)} preview={plan.preview} />}

        {/* ── Year-to-Date Übersicht ── */}
        {detail && !loading && ytd.brutto > 0 && (
          <div style={{
            background: "color-mix(in srgb, var(--accent) 14%, var(--surface))",
            border: "1px solid color-mix(in srgb, var(--accent2) 30%, transparent)",
            borderRadius: 10,
            padding: "18px 20px",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent2)" }}>
                Seit Jahresbeginn {year}
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>
                {ytd.completedMonths > 0
                  ? `${MONTHS_S[0]} – ${MONTHS_S[ytd.completedMonths - 1]}`
                  : "—"}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
              <div style={{ textAlign: "center", background: "color-mix(in srgb, var(--green) 6%, transparent)", borderRadius: 10, padding: "10px 6px" }}>
                <div style={{ fontSize: 12, color: "var(--text)", fontWeight: 600, marginBottom: 3 }}>BRUTTO</div>
                <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 18, fontWeight: 600, color: "var(--green)" }}>
                  {fmtEur(ytd.brutto)}
                </div>
              </div>
              <div style={{ textAlign: "center", background: "color-mix(in srgb, var(--accent2) 6%, transparent)", borderRadius: 10, padding: "10px 6px" }}>
                <div style={{ fontSize: 12, color: "var(--text)", fontWeight: 600, marginBottom: 3 }}>NETTO</div>
                <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 18, fontWeight: 600, color: "var(--accent2)" }}>
                  {fmtEur(ytd.netto)}
                </div>
              </div>
              <div style={{ textAlign: "center", background: "color-mix(in srgb, var(--blue) 6%, transparent)", borderRadius: 10, padding: "10px 6px" }}>
                <div style={{ fontSize: 12, color: "var(--text)", fontWeight: 600, marginBottom: 3 }}>Ø NETTO BISHER</div>
                <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 18, fontWeight: 600, color: "var(--blue)" }}>
                  {fmtEur(ytd.withData > 0 ? ytd.netto / ytd.withData : 0)}
                </div>
              </div>
            </div>

            {/* 12-Monate Fortschritts-Balken */}
            <div style={{ display: "flex", gap: 3 }}>
              {Array.from({ length: 12 }, (_, i) => {
                const filled = i < ytd.completedMonths;
                const withData = yearlyAuto[i]?.brutto && yearlyAuto[i]!.brutto > 0;
                return (
                  <div
                    key={i}
                    title={`${MONTHS_S[i]}: ${withData ? fmtEur(yearlyAuto[i]!.netto) : "—"}`}
                    style={{
                      flex: 1,
                      height: 6,
                      borderRadius: 3,
                      background: filled
                        ? (withData ? "var(--accent2)" : "color-mix(in srgb, var(--accent2) 30%, transparent)")
                        : "var(--surface2)",
                      transition: "background 0.3s",
                    }}
                  />
                );
              })}
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6, textAlign: "center" }}>
              {ytd.withData} von {ytd.completedMonths} abgeschlossenen Monaten haben Daten
              {!yearlyAuto[(new Date()).getMonth()]?.brutto && year === new Date().getFullYear() && (
                <> · {MONTHS[(new Date()).getMonth()]} läuft noch</>
              )}
            </div>
          </div>
        )}

        {/* ── Monatsberechnung ── */}
        {loading ? (
          <div
            role="status"
            aria-label="Gehaltsdaten werden geladen"
            style={{ display: "flex", flexDirection: "column", gap: 12, padding: "6px 0" }}
          >
            <Skeleton fullWidth height={120} radius={12} />
            <Skeleton fullWidth height={180} radius={12} />
            <Skeleton fullWidth height={80}  radius={12} />
          </div>
        ) : entries.length === 0 && yearEntries.length === 0 ? (
          /* Yeni kullanıcı: bu yıl henüz hiç entry yok → setup hint */
          <div style={{
            background: "color-mix(in srgb, var(--accent) 14%, var(--surface))",
            border: "1px solid color-mix(in srgb, var(--accent2) 30%, transparent)",
            borderRadius: 10,
            padding: "24px 22px",
            textAlign: "center",
          }}>
            <div style={{ fontSize: 40, marginBottom: 10 }}><Icon name="euro" /></div>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
              Noch keine Berechnung möglich
            </div>
            <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.6, marginBottom: 18, maxWidth: 460, margin: "0 auto 18px" }}>
              Stelle oben deinen <strong style={{ color: "var(--text)" }}>Stundenlohn</strong> ein und erfasse anschließend deinen ersten Arbeitstag im Tracker. Stundly berechnet dann automatisch dein geschätztes Brutto- und Netto-Gehalt.
            </p>
            <Link href="/tracker" style={{
              display: "inline-block",
              padding: "12px 24px",
              background: "var(--accent)",
              color: "var(--on-accent)",
              borderRadius: 10,
              fontFamily: "var(--font-sans),sans-serif",
              fontSize: 14,
              fontWeight: 600,
              textDecoration: "none",
            }}>
              Zur Zeiterfassung →
            </Link>
          </div>
        ) : entries.length === 0 ? (
          /* Bu ayda entry yok ama yıllık var → küçük info notice */
          <div className="card" style={{
            textAlign: "center",
            background: "color-mix(in srgb, var(--accent2) 6%, var(--surface))",
            border: "1px solid color-mix(in srgb, var(--accent2) 25%, transparent)",
          }}>
            <div style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>
              <Icon name="info" /> Für <strong style={{ color: "var(--text)" }}>{MONTHS[month-1]} {year}</strong> gibt es noch keine Zeiteinträge — daher wird kein Lohn berechnet.
              <br />
              <Link href="/tracker" style={{ color: "var(--accent2)", fontWeight: 600, textDecoration: "none" }}>
                Arbeitstage erfassen →
              </Link>
            </div>
          </div>
        ) : !detail ? null : (
          <>
            <MonthBreakdown
              year={year}
              month={month}
              settings={settings}
              breakdown={breakdown}
              nettoCalc={nettoCalc}
              urlaubskonto={urlaubskonto}
              krankheitOverLimit={krankheitOverLimit}
              currentMonthNotdienstDays={currentMonthNotdienstDays}
              curRecord={curRecord}
              fmtEur={fmtEur}
              onOpenRecordModal={openRecordModal}
              onJumpToPrevMonthTracker={() => {
                const prevMonth = month === 1 ? 12 : month - 1;
                const prevYear  = month === 1 ? year - 1 : year;
                setTrackerMonth(prevYear, prevMonth);
                router.push("/tracker");
              }}
            />

            <YearlyCharts
              year={year}
              month={month}
              yearlyAuto={yearlyAuto}
              yearlyAutoMax={yearlyAutoMax}
              yearlyAutoBruttoTotal={yearlyAutoBruttoTotal}
              yearlyAutoNettoTotal={yearlyAutoNettoTotal}
              records={records}
              yearlyBrutto={yearlyBrutto}
              yearlyNetto={yearlyNetto}
              yearlyMax={yearlyMax}
              fmtEurNoCents={fmtEurNoCents}
            />
          </>
        )}
      </div>

      <RecordModal
        open={recordModal}
        month={month}
        year={year}
        brutto={mBrutto}
        netto={mNetto}
        note={mNote}
        saving={mSaving}
        hasExistingRecord={!!curRecord}
        fmtEur={fmtEur}
        onClose={() => setRecordModal(false)}
        onBruttoChange={setMBrutto}
        onNettoChange={setMNetto}
        onNoteChange={setMNote}
        onSave={() => void saveRecord()}
        onDelete={() => void deleteRecord()}
      />
    </>
  );
}
