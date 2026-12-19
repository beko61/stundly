"use client";

import { Icon } from "@/components/ui/Icon";
import { useEffect, useState, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { calculateWorkDuration, calculateMonthlySalary } from "@workly/shared";
import type { TimeEntry as SharedTimeEntry, SalarySettings as SharedSalarySettings } from "@workly/shared";
import { getFeiertage } from "@/lib/utils/feiertage";
import { notdienstBelongsToMonth, notdienstLoadRange } from "@/lib/utils/weekMonth";
import { calcMonthStats, type NdEntry as NdEntryHelper } from "@/lib/utils/monthStats";
import { usePrivacyMode } from "@/lib/privacy";
import { useTimeEntriesQuery, useTimeEntriesRangeQuery, useHasAnyTimeEntry } from "@/hooks/queries/useTimeEntries";
import { useNotdienstEntriesQuery } from "@/hooks/queries/useNotdienstEntries";
import { useSalarySettingsQuery } from "@/hooks/queries/useSalarySettings";
import { SALARY_LS_KEY, localSettingsForYear } from "@/lib/salary/byYear";
import { useCompanyMembership } from "@/hooks/queries/useCompanyMembership";
import { applyContract } from "@/lib/company/contract";
import { salarySettingsFromRow, hasHourlyRate, notdienstDaysForBilling } from "@/lib/salary/settings";
import { urlaubskontoFor } from "@/lib/vacation/urlaubskonto";
import { InviteColleaguesCard } from "@/components/ui/InviteColleaguesCard";
import { STANDARD_TIMES_LS_KEY } from "@/lib/utils/standardTimes";
import { nameParts } from "@/lib/utils/personName";

const MONTHS       = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const MONTHS_SHORT = ["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];
const TARGET_HOURS_DEFAULT = 174;
const NAME_LS_KEY = "stundly_vorname";
// Browser-Kopie der Gehalt-Seite gilt nur für ihr Jahr (lib/salary/byYear)

// Mo-Fr = 8h, Sa/So = 0. Urlaub/Krank/Feiertag immer 8h auf Werktagen.
function getDayStdMins(dateStr: string): number {
  const dow = new Date(dateStr).getDay();
  if (dow === 0 || dow === 6) return 0;
  return 8 * 60;
}

// Helper: feiertage Record → her ay için ayrı subset (Year mode breakdown için)
function monthFeiertageMap(yearFeiertage: Record<string,string>, year: number, month: number): Record<string,string> {
  const prefix = `${year}-${String(month).padStart(2,"0")}-`;
  const out: Record<string,string> = {};
  for (const [date, name] of Object.entries(yearFeiertage)) {
    if (date.startsWith(prefix)) out[date] = name;
  }
  return out;
}

function minsToTime(min: number): string {
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(min);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

function eur(n: number, hidden: boolean): string {
  if (hidden) return "••• €";
  return n.toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + " €";
}

interface TimeEntry {
  date: string;
  day_type: string;
  start_time: string | null;
  end_time: string | null;
  break_minutes: number;
  is_night_shift?: boolean;
}

interface NdEntry {
  date: string;
  start_time: string | null;
  end_time: string | null;
  erledigt: boolean | null;
}

interface SalarySettings {
  hourly_rate: number;
  monthly_target_hours: number;
  overtime_rate_multiplier: number;
  night_shift_bonus: number;
  notdienst_bonus: number;
  urlaub_anspruch: number;
}

const DEFAULT_SETTINGS: SalarySettings = {
  hourly_rate: 15,
  monthly_target_hours: 174,
  overtime_rate_multiplier: 1.25,
  night_shift_bonus: 0,
  notdienst_bonus: 0,
  urlaub_anspruch: 30,
};

function readLocalSalarySettings(year: number): Partial<SalarySettings> | null {
  try {
    return localSettingsForYear<SalarySettings>(localStorage.getItem(SALARY_LS_KEY), year);
  } catch {
    return null;
  }
}

function mergeSettings(base: SalarySettings, patch: Partial<SalarySettings> | null | undefined): SalarySettings {
  if (!patch) return base;
  return {
    hourly_rate:              Number(patch.hourly_rate              ?? base.hourly_rate),
    monthly_target_hours:     Number(patch.monthly_target_hours     ?? base.monthly_target_hours),
    overtime_rate_multiplier: Number(patch.overtime_rate_multiplier ?? base.overtime_rate_multiplier),
    night_shift_bonus:        Number(patch.night_shift_bonus        ?? base.night_shift_bonus),
    notdienst_bonus:          Number(patch.notdienst_bonus          ?? base.notdienst_bonus),
    urlaub_anspruch:          Number(patch.urlaub_anspruch          ?? base.urlaub_anspruch),
  };
}

export default function DashboardPage() {
  // Today değeri render-stable (mount edildiği tarih). Gün değişince re-mount
  // yeter — RQ key stabilize et
  const [today] = useState(() => new Date());
  const todayYear  = today.getFullYear();
  const todayMonth = today.getMonth() + 1;
  const todayStr   = today.toISOString().split("T")[0]!;

  // ── Selected month state (ay seçici için) ──
  const [selectedYear,  setSelectedYear]  = useState(todayYear);
  const [selectedMonth, setSelectedMonth] = useState(todayMonth);

  // Name aus dem letzten Besuch sofort zeigen — kam er erst nach dem Zeichnen, sprang die Begrüßung
  // auf 2 Zeilen und schob die ganze Seite nach unten (gemessen CLS 0,29 auf dem Handy)
  const [name, setName] = useState(() => {
    if (typeof window === "undefined") return "";
    try { return localStorage.getItem(NAME_LS_KEY) ?? ""; } catch { return ""; }
  });
  const [profileReady, setProfileReady] = useState(false);
  // Server kennt weder localStorage noch Query-Cache: beim Hydrieren erst „Laden…“, sonst Hydration-Fehler (Theme kippt)
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [bundesland, setBundesland] = useState("NI");
  const [moneyHidden] = usePrivacyMode();

  // ── Date ranges (memoized for RQ key stability) ──
  const yearStart  = `${selectedYear}-01-01`;
  const yearEnd    = `${selectedYear}-12-31`;
  const yearNdEnd  = `${selectedYear + 1}-01-07`;
  const ndRange    = useMemo(() => notdienstLoadRange(selectedYear, selectedMonth), [selectedYear, selectedMonth]);
  const last7Start = useMemo(() => {
    const d = new Date(today); d.setDate(d.getDate() - 6);
    return d.toISOString().split("T")[0]!;
  }, [today]);

  // ── React Query — 5 hook, dedup üzerinden 5 network call ──
  const { data: entriesRaw     = [], isLoading: lMonth     } = useTimeEntriesQuery(selectedYear, selectedMonth);
  const { data: ndRaw          = [], isLoading: lNd        } = useNotdienstEntriesQuery(ndRange.start, ndRange.end);
  const { data: yearEntriesRaw = [], isLoading: lYearEntry, status: yearStatus } = useTimeEntriesRangeQuery(yearStart, yearEnd);
  const { data: yearNdRaw      = [], isLoading: lYearNd    } = useNotdienstEntriesQuery(notdienstLoadRange(selectedYear - 1, 12).start, yearNdEnd);
  const { data: last7Raw       = [], isLoading: lLast7     } = useTimeEntriesRangeQuery(last7Start, todayStr);
  const { data: salaryData, isLoading: lSalary }              = useSalarySettingsQuery(selectedYear);
  const { data: membership }                                  = useCompanyMembership();

  // Lohn-Einstellungen + Name mit abwarten: sonst tauchte das Brutto-Panel bzw. der Name erst nach dem
  // Zeichnen auf und alles darunter rutschte (isLoading ist offline false → kein Dauer-„Laden…“)
  const loading = !hydrated || lMonth || lNd || lYearEntry || lYearNd || lLast7 || lSalary || (!profileReady && !name);

  // TimeEntry (shared) → local TimeEntry interface (subset) — structural assign
  const entries     = entriesRaw     as unknown as TimeEntry[];
  const yearEntries = yearEntriesRaw as unknown as TimeEntry[];
  const { data: hasAnyEntry, status: anyEntryStatus } = useHasAnyTimeEntry();
  const last7       = last7Raw       as unknown as TimeEntry[];

  // Notdienst month: hafta bu aya düşenleri filtrele
  const ndEntries = useMemo(
    () => (ndRaw as unknown as NdEntry[]).filter(nd =>
      notdienstBelongsToMonth(nd.date, selectedYear, selectedMonth)
    ),
    [ndRaw, selectedYear, selectedMonth],
  );
  const yearNd = yearNdRaw as unknown as NdEntry[];

  // Salary settings — RQ + localStorage merge (live sync)
  const [localPatch, setLocalPatch] = useState<Partial<SalarySettings> | null>(() =>
    typeof window !== "undefined" ? readLocalSalarySettings(todayYear) : null,
  );
  const settings: SalarySettings = useMemo(() => {
    const base: SalarySettings = salaryData ? {
      hourly_rate:              Number(salaryData.hourly_rate)              || DEFAULT_SETTINGS.hourly_rate,
      monthly_target_hours:     Number(salaryData.monthly_target_hours)     || DEFAULT_SETTINGS.monthly_target_hours,
      overtime_rate_multiplier: Number(salaryData.overtime_rate_multiplier) || DEFAULT_SETTINGS.overtime_rate_multiplier,
      night_shift_bonus:        Number(salaryData.night_shift_bonus)        || 0,
      notdienst_bonus:          Number(salaryData.notdienst_bonus)          || 0,
      urlaub_anspruch:          Number(salaryData.urlaub_anspruch)          || DEFAULT_SETTINGS.urlaub_anspruch,
    } : DEFAULT_SETTINGS;
    // Vertrag der Firma schlägt einen veralteten localStorage-Stand
    return applyContract(mergeSettings(base, localPatch), membership?.contract);
  }, [salaryData, localPatch, membership?.contract]);

  // Brutto: dieselbe Rechnung wie die Gehaltsseite (calculateMonthlySalary, Notdienst des Vormonats).
  // Ohne eingetragenen Stundenlohn kein Betrag — früher stand hier ein geschätzter Lohn mit 15 €/h.
  const hasWage = hasHourlyRate(salaryData);
  // Standardzeiten schon gespeichert (Einrichtung / Profil / anderes Gerät via StandardTimesSync)?
  const [hasStdTimes, setHasStdTimes] = useState(false);
  useEffect(() => {
    const check = () => { try { setHasStdTimes(localStorage.getItem(STANDARD_TIMES_LS_KEY) !== null); } catch { /* privat */ } };
    check();
    const onStorage = (e: StorageEvent) => { if (e.key === STANDARD_TIMES_LS_KEY) check(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const salarySettings = useMemo<SharedSalarySettings | null>(() => salaryData
    ? applyContract({ ...salarySettingsFromRow(salaryData), ...(localPatch as Partial<SharedSalarySettings> | null) }, membership?.contract)
    : null, [salaryData, localPatch, membership?.contract]);
  const ndDates = useMemo(() => (yearNdRaw as unknown as NdEntry[]).map(n => n.date), [yearNdRaw]);

  // Profile (isim + bundesland) — direkt supabase, single fetch on mount
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const supabase = createClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        const { data } = await supabase.from("profiles")
          .select("vorname, nachname, full_name, bundesland")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (cancelled) return;
        // Wie Profil/Berichte (nameParts: leerer Vorname → Name aus der Registrierung) — vorher stand hier „info“ aus der E-Mail
        const n = nameParts(data).vorname || session.user.email?.split("@")[0] || "";
        setName(n);
        try { localStorage.setItem(NAME_LS_KEY, n); } catch { /* privat */ }
        if (data?.bundesland) setBundesland(data.bundesland as string);
      } finally {
        if (!cancelled) setProfileReady(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Live-sync salary settings from Salary page (localStorage cross-tab + focus)
  useEffect(() => {
    function applyLocal() { setLocalPatch(readLocalSalarySettings(selectedYear)); }
    applyLocal();
    function onStorage(e: StorageEvent) {
      if (e.key === SALARY_LS_KEY && e.newValue) applyLocal();
    }
    function onVisible() {
      if (document.visibilityState === "visible") applyLocal();
    }
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [selectedYear]);

  // ── Feiertage (Yıllık — selected year için bir kez hesapla) ──
  const yearFeiertage = useMemo(
    () => getFeiertage(selectedYear, bundesland),
    [selectedYear, bundesland],
  );

  // ── Monthly stats (selected month) ──
  const stats = useMemo(() => {
    const monthFeiertage = monthFeiertageMap(yearFeiertage, selectedYear, selectedMonth);
    const r = calcMonthStats({
      entries:    entries as unknown as Parameters<typeof calcMonthStats>[0]["entries"],
      ndEntries:  ndEntries as NdEntryHelper[],
      feiertage:  monthFeiertage,
      year:       selectedYear,
      month:      selectedMonth,
      targetHoursPerMonth: settings.monthly_target_hours,
    });
    const brutto = hasWage && salarySettings
      ? calculateMonthlySalary(entries as unknown as SharedTimeEntry[], salarySettings, {
          notdienstDaysOverride: notdienstDaysForBilling(ndDates, selectedYear, selectedMonth), feiertage: yearFeiertage,
          month: { year: selectedYear, month: selectedMonth }, sollEntfallenMin: r.sollEntfallenMin,
        }).total_gross
      : 0;
    return {
      workedMin: r.workedMin, ndMin: r.ndMin, ndCount: r.ndCount, ndPaid: r.ndPaid,
      urlaubDays: r.urlaubDays, krankDays: r.krankDays, feiertagDays: r.feiertagDays,
      arbeitstageCount: r.arbeitenEntries,
      diffMin: r.diffMin, targetMin: r.targetMin, brutto,
    };
  }, [entries, ndEntries, settings, yearFeiertage, selectedYear, selectedMonth, hasWage, salarySettings, ndDates]);

  // ── Last 7 days bars (always relative to today) ──
  const days7 = useMemo(() => {
    const map = new Map(last7.map(e => [e.date, e]));
    const arr: { dateStr: string; label: string; minutes: number; isWeekend: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0]!;
      const dow = d.getDay();
      const e = map.get(dateStr);
      let mins = 0;
      if (e) {
        if (e.day_type === "urlaub" || e.day_type === "krank" || e.day_type === "feiertag") {
          mins = getDayStdMins(dateStr);
        } else if (e.start_time && e.end_time) {
          mins = calculateWorkDuration(e.start_time, e.end_time, e.break_minutes).net_minutes;
        }
      }
      arr.push({
        dateStr,
        label: ["So","Mo","Di","Mi","Do","Fr","Sa"][dow]!,
        minutes: mins,
        isWeekend: dow === 0 || dow === 6,
      });
    }
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last7]);

  const maxMin = Math.max(...days7.map(d => d.minutes), 60);

  // ── 12-month trend (selected year) ──
  const monthlyBreakdown = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      const monthEntries = yearEntries.filter(e => {
        const d = new Date(e.date);
        return d.getFullYear() === selectedYear && (d.getMonth() + 1) === m;
      });
      // Notdienst: haftasının Pazartesi'si bu aya düşenler (taşan günler dahil)
      const monthNd = yearNd.filter(n => notdienstBelongsToMonth(n.date, selectedYear, m));
      const monthFeiertage = monthFeiertageMap(yearFeiertage, selectedYear, m);
      const r = calcMonthStats({
        entries:    monthEntries as unknown as Parameters<typeof calcMonthStats>[0]["entries"],
        ndEntries:  monthNd as NdEntryHelper[],
        feiertage:  monthFeiertage,
        year:       selectedYear,
        month:      m,
        targetHoursPerMonth: settings.monthly_target_hours,
      });
      const brutto = hasWage && salarySettings
        ? calculateMonthlySalary(monthEntries as unknown as SharedTimeEntry[], salarySettings, {
            notdienstDaysOverride: notdienstDaysForBilling(ndDates, selectedYear, m), feiertage: yearFeiertage,
            month: { year: selectedYear, month: m }, sollEntfallenMin: r.sollEntfallenMin,
          }).total_gross
        : 0;
      return {
        month: m, label: MONTHS_SHORT[i]!,
        workedMin: r.workedMin, ndMin: r.ndMin, ndCount: r.ndCount, ndPaid: r.ndPaid,
        urlaubDays: r.urlaubDays, krankDays: r.krankDays, feiertagDays: r.feiertagDays,
        arbeitstageCount: r.arbeitenEntries,
        brutto,
      };
    });
  }, [yearEntries, yearNd, selectedYear, settings, yearFeiertage, hasWage, salarySettings, ndDates]);

  const yearlyMaxBrutto = Math.max(...monthlyBreakdown.map(m => m.brutto), 1);

  // ── Yearly totals ──
  const yearly = useMemo(() => {
    let workedMin = 0, ndMin = 0, ndCount = 0, urlaub = 0, krank = 0, arbeitstage = 0;
    let bruttoTotal = 0;
    for (const m of monthlyBreakdown) {
      workedMin   += m.workedMin;
      ndMin       += m.ndMin;
      ndCount     += m.ndCount;
      urlaub      += m.urlaubDays;
      krank       += m.krankDays;
      arbeitstage += m.arbeitstageCount;
      bruttoTotal += m.brutto;
    }
    return { workedMin, ndMin, ndCount, urlaub, krank, arbeitstage, bruttoTotal };
  }, [monthlyBreakdown]);

  // ── Next holiday ──
  const nextHoliday = useMemo(() => {
    const feiertage = getFeiertage(todayYear, bundesland);
    const todayStr = today.toISOString().split("T")[0]!;
    const upcoming = Object.entries(feiertage)
      .filter(([date]) => date >= todayStr)
      .sort(([a], [b]) => a.localeCompare(b))[0];
    if (!upcoming) return null;
    const d = new Date(upcoming[0]!);
    const daysAway = Math.ceil((d.getTime() - today.getTime()) / 86400000);
    return { name: upcoming[1]!, date: d, daysAway };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayYear, bundesland]);

  // Urlaubskonto: gleiche Rechnung wie Tracker, Urlaub und Gehalt
  const { konto: urlaubKontoRes, usedThisYear: urlaubUsed } = useMemo(
    () => urlaubskontoFor({ settings: salaryData, yearEntries, year: selectedYear, contract: membership?.contract }),
    [salaryData, yearEntries, selectedYear, membership?.contract],
  );
  const urlaubAnspruch = urlaubKontoRes.totalEntitlement;
  const urlaubKonto    = urlaubKontoRes.remaining;
  const greeting = today.getHours() < 11 ? "Guten Morgen" : today.getHours() < 18 ? "Hallo" : "Guten Abend";
  const diffColor = stats.diffMin >= 0 ? "var(--green)" : "var(--red)";

  // Month navigation
  function shiftMonth(delta: number) {
    let y = selectedYear, m = selectedMonth + delta;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    setSelectedYear(y);
    setSelectedMonth(m);
  }
  const isCurrentMonth = selectedYear === todayYear && selectedMonth === todayMonth;

  if (loading) return <div style={{ textAlign: "center", padding: 80, color: "var(--muted)" }}>Laden…</div>;

  // Yeni kullanıcı: hesapta hiç entry yok (yıl değil, tüm hesap) → setup guide göster
  // (nur nach erfolgreichem Laden — offline ohne gespeicherte Daten ist "leer" ≠ "neu")
  const isNewUser = yearStatus === "success" && yearEntries.length === 0
    && anyEntryStatus === "success" && hasAnyEntry === false;

  if (isNewUser) {
    return (
      <div className="dash-wrapper">
        <div className="dash-greet">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, minHeight: 36 }}>
          <h1>{greeting}{name ? `, ${name}` : ""}</h1>
          {!isCurrentMonth && (
            <button type="button" className="btn btn-secondary" style={{ padding: "6px 14px", flexShrink: 0 }}
              onClick={() => { setSelectedYear(todayYear); setSelectedMonth(todayMonth); }}>
              Heute
            </button>
          )}
        </div>
          <p>Willkommen bei Stundly — in 3 Schritten startklar.</p>
        </div>

        {/* Setup guide card */}
        <div style={{
          background: "color-mix(in srgb, var(--accent) 12%, var(--surface))",
          border: "1px solid color-mix(in srgb, var(--accent2) 30%, transparent)",
          borderRadius: 10,
          padding: "24px 22px",
          marginBottom: 20,
        }}>
          <div style={{ fontSize: 12, color: "var(--accent2)", fontWeight: 600, marginBottom: 14 }}>
            In 3 Schritten startklar
          </div>

          {/* Erst eintragen, dann einstellen — neue Nutzer sollen sofort einen Eintrag haben */}
          {[
            {
              n: 1,
              icon: "clock",
              title: "Heute eintragen",
              desc: "Auf den heutigen Tag tippen, Zeiten prüfen, speichern. Notdienste trägst du am Tag über „+ Notdienst hinzufügen“ ein.",
              cta: "Zur Zeiterfassung",
              href: "/tracker",
              done: false, // Guide verschwindet mit dem ersten Eintrag
            },
            {
              n: 2,
              icon: "clock",
              title: "Standardzeiten festlegen",
              desc: "Beginn / Ende / Pause für Mo–Do und Fr — wird beim Auto-Befüllen und für neue Einträge verwendet.",
              cta: "Standardzeiten einstellen",
              href: "/settings",
              done: hasStdTimes,
            },
            {
              n: 3,
              icon: "euro",
              title: "Stundenlohn & Steuer",
              desc: "Stundenlohn, Sollstunden, Steuerklasse — für die automatische Lohnberechnung.",
              cta: "Lohn einstellen",
              href: "/salary",
              done: hasWage,
            },
          ].map(step => (
            <Link
              key={step.n}
              href={step.href}
              style={{
                display: "flex", alignItems: "center", gap: 14,
                padding: "14px 16px",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 10,
                marginBottom: 10,
                textDecoration: "none",
                color: "var(--text)",
              }}
            >
              <div style={{
                width: 38, height: 38, borderRadius: "50%",
                background: "color-mix(in srgb, var(--accent2) 18%, transparent)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 600, color: "var(--accent2)",
                flexShrink: 0,
                ...(step.done ? { background: "color-mix(in srgb, var(--green) 18%, transparent)", color: "var(--green)" } : {}),
              }} aria-label={step.done ? `Schritt ${step.n} erledigt` : undefined}>
                {step.done ? "✓" : step.n}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>
                  <Icon name={step.icon} /> {step.title}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
                  {step.desc}
                </div>
                <div style={{ fontSize: 12, color: step.done ? "var(--green)" : "var(--accent2)", fontWeight: 600, marginTop: 6 }}>
                  {step.done ? "Erledigt ✓" : `${step.cta} →`}
                </div>
              </div>
            </Link>
          ))}

          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 10, textAlign: "center" }}>
            Sobald du den ersten Eintrag erfasst hast, siehst du hier dein vollständiges Dashboard.
          </div>
        </div>

        <div className="dash-panel">
          <div className="dash-panel-title">Schnellzugriff</div>
          <div className="dash-actions">
            <Link href="/tracker" className="dash-action">
              <span className="dash-action-icon"><Icon name="clock" /></span>
              <span>Heute erfassen</span>
              <span className="dash-action-arrow">→</span>
            </Link>
            <Link href="/settings" className="dash-action">
              <span className="dash-action-icon"><Icon name="gear" /></span>
              <span>Einstellungen</span>
              <span className="dash-action-arrow">→</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dash-wrapper">
      {/* Greeting */}
      <div className="dash-greet">
        <h1>{greeting}{name ? `, ${name}` : ""}</h1>
        <p>Hier ist deine Übersicht.</p>
      </div>

      {/* Month picker */}
      <div className="dash-month-row">
        <div className="month-switch">
          <button type="button" onClick={() => shiftMonth(-1)} aria-label="Vorheriger Monat">‹</button>
          <span>{MONTHS[selectedMonth - 1]} {selectedYear}</span>
          <button type="button" onClick={() => shiftMonth(1)} aria-label="Nächster Monat">›</button>
        </div>
      </div>

      {/* Hero row: Differenz + Brutto (selected month) */}
      <div className="dash-hero">
        <div className="dash-hero-card">
          <span className="label" style={{ color: diffColor }}>Stundensaldo (inkl. Notdienst)</span>
          <span className="value" style={{ color: diffColor }}>
            {stats.diffMin >= 0 ? "+" : ""}{minsToTime(stats.diffMin)}
          </span>
          <span className="sub">
            {minsToTime(stats.workedMin + stats.ndMin)} von {minsToTime(stats.targetMin)} geleistet
          </span>
        </div>
        <div className="dash-hero-card">
          <span className="label" style={{ color: "var(--accent2)" }}>Brutto-Lohn (geschätzt)</span>
          {hasWage ? (<>
            <span className="value" style={{ color: "var(--accent2)" }}>{eur(stats.brutto, moneyHidden)}</span>
            <span className="sub">{Number(salarySettings?.hourly_rate ?? 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/Std · {settings.monthly_target_hours.toLocaleString("de-DE")}h Soll</span>
          </>) : (<>
            <span className="value" style={{ color: "var(--muted)" }}>—</span>
            <Link href="/salary" className="sub" style={{ color: "var(--accent2)" }}>Stundenlohn eintragen →</Link>
          </>)}
        </div>
      </div>

      {/* KPI grid (selected month) */}
      <div className="dash-kpi-grid">
        <div className="dash-kpi">
          <span className="kpi-icon"><Icon name="clock" /></span>
          <span className="kpi-label">Geleistet</span>
          <span className="kpi-value" style={{ color: "var(--blue)" }}>{minsToTime(stats.workedMin)}</span>
          <span className="kpi-sub">ohne Notdienst</span>
        </div>
        <div className="dash-kpi">
          <span className="kpi-icon"><Icon name="siren" /></span>
          <span className="kpi-label">Notdienst</span>
          <span className="kpi-value" style={{ color: "var(--orange)" }}>{stats.ndCount}×</span>
          <span className="kpi-sub">{stats.ndPaid} bezahlt, {stats.ndCount - stats.ndPaid} offen</span>
        </div>
        <div className="dash-kpi">
          <span className="kpi-icon"><Icon name="sun" /></span>
          <span className="kpi-label">Urlaub übrig</span>
          <span className="kpi-value" style={{ color: "var(--blue)" }}>{urlaubKonto}</span>
          <span className="kpi-sub">von {urlaubAnspruch} Tagen</span>
        </div>
        <div className="dash-kpi">
          <span className="kpi-icon"><Icon name="flag" /></span>
          <span className="kpi-label">Nächster Feiertag</span>
          <span className="kpi-value" style={{ color: "var(--yellow)", fontSize: 16, lineHeight: 1.2 }}>
            {nextHoliday ? nextHoliday.name : "—"}
          </span>
          <span className="kpi-sub">
            {nextHoliday ? `in ${nextHoliday.daysAway} Tag${nextHoliday.daysAway === 1 ? "" : "en"}` : "—"}
          </span>
        </div>
      </div>

      {/* Yearly summary card */}
      <div className="dash-panel">
        <div className="dash-panel-title">
          Jahresübersicht {selectedYear}
        </div>
        <div className="dash-year-grid">
          <div className="dash-year-stat">
            <span className="kpi-label">Geleistet (gesamt)</span>
            <span className="kpi-value" style={{ color: "var(--green)" }}>
              {minsToTime(yearly.workedMin + yearly.ndMin)}
            </span>
            <span className="kpi-sub">{yearly.arbeitstage} Arbeitstage</span>
          </div>
          <div className="dash-year-stat">
            <span className="kpi-label">Brutto-Lohn Jahr</span>
            <span className="kpi-value" style={{ color: hasWage ? "var(--accent2)" : "var(--muted)" }}>{hasWage ? eur(yearly.bruttoTotal, moneyHidden) : "—"}</span>
            <span className="kpi-sub">{hasWage ? `Ø ${eur(yearly.bruttoTotal / 12, moneyHidden)} / Monat` : "kein Stundenlohn eingetragen"}</span>
          </div>
          <div className="dash-year-stat">
            <span className="kpi-label">Urlaub genommen</span>
            <span className="kpi-value" style={{ color: "var(--blue)" }}>
              {urlaubUsed} / {urlaubAnspruch}
            </span>
            <span className="kpi-sub">{urlaubKonto} Tage frei</span>
          </div>
          <div className="dash-year-stat">
            <span className="kpi-label">Notdienst Jahr</span>
            <span className="kpi-value" style={{ color: "var(--orange)" }}>{yearly.ndCount}×</span>
            <span className="kpi-sub">{minsToTime(yearly.ndMin)} Std</span>
          </div>
        </div>
      </div>

      {/* 12-month trend chart */}
      {hasWage && <div className="dash-panel">
        <div className="dash-panel-title">Monatliche Brutto-Entwicklung {selectedYear}</div>
        <div className="dash-bars dash-bars-12">
          {monthlyBreakdown.map((m) => {
            const isSelected = m.month === selectedMonth;
            return (
              <button
                key={m.month}
                type="button"
                onClick={() => setSelectedMonth(m.month)}
                className={`dash-bar-btn ${isSelected ? "selected" : ""}`}
                title={`${MONTHS[m.month - 1]}: ${minsToTime(m.workedMin + m.ndMin)} · ${eur(m.brutto, moneyHidden)}`}
              >
                <div
                  className="dash-bar"
                  style={{ height: `${Math.max(4, (m.brutto / yearlyMaxBrutto) * 100)}%` }}
                />
              </button>
            );
          })}
        </div>
        <div className="dash-bar-labels">
          {monthlyBreakdown.map(m => (
            <div
              key={m.month}
              className="dash-bar-label"
              style={m.month === selectedMonth ? { color: "var(--accent2)" } : undefined}
            >
              {/* ≤ 360px: nur Anfangsbuchstabe (wie Urlaub-Seite) — "Dez" war auf 320px abgeschnitten */}
              <span className="dash-bar-label-long">{m.label}</span>
              <span className="dash-bar-label-short" aria-hidden="true">{m.label.slice(0, 1)}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 14, fontSize: 12, color: "var(--muted)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "2px 12px" }}>
          <span>Klick auf einen Monat zum Wechseln</span>
          <span>Gesamt {eur(yearly.bruttoTotal, moneyHidden)}</span>
        </div>
      </div>}

      {/* Body: 7-day chart + quick actions */}
      <div className="dash-body">
        <div className="dash-panel">
          <div className="dash-panel-title">Letzte 7 Tage</div>
          <div className="dash-bars">
            {days7.map((d) => (
              <div
                key={d.dateStr}
                className={`dash-bar ${d.isWeekend ? "weekend" : ""}`}
                style={{ height: `${Math.max(4, (d.minutes / maxMin) * 100)}%` }}
                title={`${d.label} · ${minsToTime(d.minutes)}`}
              />
            ))}
          </div>
          <div className="dash-bar-labels">
            {days7.map(d => (
              <div key={d.dateStr} className="dash-bar-label">{d.label}</div>
            ))}
          </div>
          <div style={{ marginTop: 14, fontSize: 12, color: "var(--muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Ø {minsToTime(Math.round(days7.reduce((s, d) => s + d.minutes, 0) / 7))} / Tag</span>
            <span>Gesamt {minsToTime(days7.reduce((s, d) => s + d.minutes, 0))}</span>
          </div>
        </div>

        <div className="dash-panel">
          <div className="dash-panel-title">Schnellzugriff</div>
          <div className="dash-actions">
            <Link href="/tracker" className="dash-action">
              <span className="dash-action-icon"><Icon name="clock" /></span>
              <span>Heute erfassen</span>
              <span className="dash-action-arrow">→</span>
            </Link>
            <Link href="/salary" className="dash-action">
              <span className="dash-action-icon"><Icon name="euro" /></span>
              <span>Lohn & Steuer</span>
              <span className="dash-action-arrow">→</span>
            </Link>
            <Link href="/vacation" className="dash-action">
              <span className="dash-action-icon"><Icon name="sun" /></span>
              <span>Urlaub beantragen</span>
              <span className="dash-action-arrow">→</span>
            </Link>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <InviteColleaguesCard />
      </div>
    </div>
  );
}
