"use client";

import { Icon as UiIcon } from "@/components/ui/Icon";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import SignatureCanvas from "react-signature-canvas";
import type { VacationRequest, UrlaubArt, TimeEntry } from "@workly/shared";
import { URLAUB_ARTEN } from "@workly/shared";
import {
  calcOvertimeToDate,
  notdienstYearLoadRange,
  DEFAULT_TARGET_HOURS_PER_MONTH,
  type NdEntry,
} from "@/lib/utils/monthStats";
import { getFeiertage } from "@/lib/utils/feiertage";
import { STUNDLY_VERSION_LABEL } from "@/lib/version";
import { Skeleton } from "@/components/ui/Skeleton";
import { urlaubEntryFor, gehoertZuAntrag } from "@/lib/vacation/urlaubArt";
import { urlaubskontoFor } from "@/lib/vacation/urlaubskonto";
import { useCompanyMembership } from "@/hooks/queries/useCompanyMembership";
import {
  useVacationRequestsQuery,
  useCreateVacationRequest,
  useDeleteVacationRequest,
} from "@/hooks/queries/useVacationRequests";
import { useTimeEntriesRangeQuery } from "@/hooks/queries/useTimeEntries";
import { useNotdienstEntriesQuery } from "@/hooks/queries/useNotdienstEntries";
import { useSalarySettingsQuery } from "@/hooks/queries/useSalarySettings";
import { YearPicker } from "@/components/ui/YearPicker";
import { useOvertimeCarry } from "@/hooks/queries/useOvertimeCarry";
import { useQueryClient } from "@tanstack/react-query";
import { makePdfTextSafe } from "@/lib/pdf/pdfSafe";
import { applyBriefkopf, loadMyBriefkopf } from "@/lib/company/briefkopf";
import { downloadFile, shareOrDownload } from "@/lib/share/shareFile";
import { copyAddress } from "@/lib/navigation/navApps";
import { usePlan } from "@/hooks/usePlan";
import { PlusBadge, PlusSheet } from "@/components/plan/PlusSheet";
import { PdfPreview } from "@/components/plan/PdfPreview";
import { addVorschauWatermark } from "@/lib/pdf/watermark";
import type { Feature } from "@/lib/plan/entitlements";
import { nameParts } from "@/lib/utils/personName";
import { useModalA11y } from "@/hooks/useModalA11y";

// Direct time_entries upsert sonrası tüm time_entries query'lerini invalide et.
// (month + range key'leri ayrı prefix'lerde olduğu için predicate kullanıyoruz.)
function invalidateAllTimeEntries(qc: ReturnType<typeof useQueryClient>) {
  return qc.invalidateQueries({
    predicate: q => {
      const k = q.queryKey[0];
      return k === "time_entries" || k === "time_entries_range";
    },
  });
}

interface Profile {
  vorname: string; nachname: string; personal_nr: string;
  eintrittsdatum: string; abteilung: string; vorgesetzter: string;
  email: string; company_name: string | null; logo_data: string | null;
  signature_data: string | null; bundesland: string;
  firma_strasse:  string | null;
  firma_plz:      string | null;
  firma_ort:      string | null;
  firma_telefon:  string | null;
}

// ── Inline SVG Icons ────────────────────────────────────────────────────────
function Icon({ name, size = 14, color = "currentColor", strokeWidth = 2 }: {
  name: "plus" | "clock" | "calendar" | "user" | "check" | "chevron-right" | "x"
      | "flag" | "hourglass" | "edit" | "trash" | "send" | "moon" | "briefcase"
      | "umbrella" | "alert" | "info";
  size?: number; color?: string; strokeWidth?: number;
}) {
  const paths: Record<string, React.ReactNode> = {
    plus:        <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
    clock:       <><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></>,
    calendar:    <><rect x="3" y="5" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/></>,
    user:        <><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></>,
    check:       <polyline points="20 6 9 17 4 12"/>,
    "chevron-right": <polyline points="9 6 15 12 9 18"/>,
    x:           <><line x1="6" y1="6" x2="18" y2="18"/><line x1="6" y1="18" x2="18" y2="6"/></>,
    flag:        <><path d="M5 21v-18"/><path d="M5 4h13l-2.5 4.5L18 13H5"/></>,
    hourglass:   <><path d="M6 3h12"/><path d="M6 21h12"/><path d="M6 3v3a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/><path d="M6 21v-3a6 6 0 0 1 6-6 6 6 0 0 1 6 6v3"/></>,
    edit:        <><path d="M11 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/><polygon points="18 2 22 6 12 16 8 16 8 12"/></>,
    trash:       <><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></>,
    send:        <><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></>,
    moon:        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>,
    briefcase:   <><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></>,
    umbrella:    <><path d="M12 2v3"/><path d="M2 12a10 10 0 0 1 20 0"/><path d="M12 12v7a3 3 0 0 1-6 0"/></>,
    alert:       <><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="17" r="0.5" fill="currentColor"/></>,
    info:        <><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="8"/><line x1="12" y1="12" x2="12" y2="16"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      style={{ flexShrink: 0, display: "inline-block", verticalAlign: "middle" }}
    >{paths[name]}</svg>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────
function fmtDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}
function fmtDateShort(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.`;
}
function fmtRelative(iso: string | null | undefined): string {
  if (!iso) return "";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days === 0) return "heute";
  if (days === 1) return "gestern";
  if (days < 7) return `vor ${days} Tagen`;
  if (days < 30) return `vor ${Math.floor(days / 7)} Wochen`;
  if (days < 365) return `vor ${Math.floor(days / 30)} Monaten`;
  return fmtDate(iso);
}
function isoOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return isoOf(d);
}
function isWeekendISO(iso: string): boolean {
  const d = new Date(iso).getDay();
  return d === 0 || d === 6;
}
function calcWorkdays(start: string, end: string, holidays?: Record<string, string>): number {
  if (!start || !end) return 0;
  let count = 0;
  const cur = new Date(start);
  const endD = new Date(end);
  while (cur <= endD) {
    const d = cur.getDay();
    const iso = isoOf(cur);
    if (d !== 0 && d !== 6 && !(holidays && holidays[iso])) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}
function workdayDates(start: string, end: string): string[] {
  if (!start || !end) return [];
  const out: string[] = [];
  const cur = new Date(start);
  const endD = new Date(end);
  while (cur <= endD) {
    const d = cur.getDay();
    if (d !== 0 && d !== 6) out.push(isoOf(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}
function rangesOverlap(s1: string, e1: string, s2: string, e2: string): boolean {
  return s1 <= e2 && s2 <= e1;
}
function nextBruckentag(fromISO: string, holidays: Record<string, string>): string | null {
  let cur = fromISO;
  for (let i = 0; i < 365; i++) {
    cur = addDays(cur, 1);
    if (isWeekendISO(cur) || holidays[cur]) continue;
    const prev = addDays(cur, -1);
    const next = addDays(cur, 1);
    const prevBlocked = isWeekendISO(prev) || !!holidays[prev];
    const nextBlocked = isWeekendISO(next) || !!holidays[next];
    if (prevBlocked && nextBlocked) return cur;
  }
  return null;
}

const URLAUB_ART_COLORS: Record<UrlaubArt, string> = {
  "Erholungsurlaub":     "var(--accent2)",
  "Sonderurlaub":        "var(--orange)",
  "Bildungsurlaub":      "var(--blue)",
  "Unbezahlter Urlaub":  "var(--muted)",
  "Elternzeit":          "var(--green)",
  "Überstundenabbau":    "var(--blue)",
};
const URLAUB_ART_SHORT: Record<UrlaubArt, string> = {
  "Erholungsurlaub":     "ERHOLUNG",
  "Sonderurlaub":        "SONDER",
  "Bildungsurlaub":      "BILDUNG",
  "Unbezahlter Urlaub":  "UNBEZAHLT",
  "Elternzeit":          "ELTERN",
  "Überstundenabbau":    "ÜBERSTD.",
};

const STATUS_INFO: Record<VacationRequest["status"], { label: string; color: string; bg: string }> = {
  pending:  { label: "Wartet",    color: "var(--yellow)", bg: "rgba(251,191,36,0.15)" },
  approved: { label: "Genehmigt", color: "var(--green)",  bg: "rgba(52,211,153,0.15)" },
  rejected: { label: "Abgelehnt", color: "var(--red)",    bg: "rgba(248,113,113,0.15)" },
};

// ── Page ────────────────────────────────────────────────────────────────────
export default function VacationPage() {
  // React Query — vacation_requests list + mutations
  const qc = useQueryClient();
  const { data: requests = [], isLoading: reqsLoading } = useVacationRequestsQuery();
  const createReqMut = useCreateVacationRequest();
  const deleteReqMut = useDeleteVacationRequest();

  // Jahr wählbar (bis 2035) — Anspruch je Jahr aus den Lohn-Einstellungen (Nutzerwunsch 19.11.2026)
  const [year, setYear] = useState(new Date().getFullYear());
  const todayISO = new Date().toISOString().slice(0, 10);
  const yearStartISO = `${year}-01-01`;
  const yearEndISO   = `${year}-12-31`;

  // RQ hooks — year time_entries + year notdienst + salary_settings (dedup ile
  // dashboard + tracker ile paylaşımlı)
  const { data: salarySettings, isLoading: lSalary } = useSalarySettingsQuery(year);
  const { data: yearTimeData  = [], isLoading: lTime } = useTimeEntriesRangeQuery(yearStartISO, yearEndISO);
  const ndRange = notdienstYearLoadRange(year);
  const { data: yearNdData    = [], isLoading: lNd   } = useNotdienstEntriesQuery(ndRange.start, ndRange.end);

  const [profileLoading, setProfileLoading]  = useState(true);
  const loading = reqsLoading || lSalary || lTime || lNd || profileLoading;
  const [showForm,  setShowForm]  = useState(false);
  const [profile,   setProfile]   = useState<Profile | null>(null);

  const [startDate,  setStartDate]  = useState("");
  const [endDate,    setEndDate]    = useState("");
  const [urlaubArt,  setUrlaubArt]  = useState<UrlaubArt>("Erholungsurlaub");
  const [vertretung, setVertretung] = useState("");
  const [bemerkung,  setBemerkung]  = useState("");
  const [mailTo,     setMailTo]     = useState("");
  // Fertiges Antrags-PDF → Fenster "Per Mail senden" (Teilen-Menü hängt das PDF an, wie beim Notdienst)
  const [shareReady, setShareReady] = useState<{ file: File; subject: string; body: string; mailTo: string } | null>(null);
  const [toCopied,   setToCopied]   = useState(false);
  const plan = usePlan();
  const [plusFor, setPlusFor] = useState<Feature | null>(null);
  const [previewPdf, setPreviewPdf] = useState<Blob | null>(null);
  const [saving,     setSaving]     = useState(false);
  // Esc, Fokus im Fenster, Scroll-Sperre (ersetzt die frühere eigene Sperre); nur oberstes Fenster reagiert
  const panelRef = useModalA11y<HTMLDivElement>({ onClose: () => setShowForm(false), active: showForm });
  const shareRef = useModalA11y<HTMLDivElement>({ onClose: () => setShareReady(null), active: !!shareReady });

  const [sigData, setSigData] = useState<string | null>(null);
  const sigRef = useRef<SignatureCanvas>(null);

  const holidays = useMemo(
    () => getFeiertage(year, profile?.bundesland ?? "NI"),
    [year, profile?.bundesland]
  );

  // ── Computed from RQ data ──
  // vacTotal, yearUsedDays, overtimeMin, allUrlaubDates artık RQ verilerinden
  // türetiliyor (useMemo). Öncesinde useState + loadAux useEffect setliyordu.
  // Urlaubskonto: gleiche Rechnung wie Tracker, Dashboard und Gehalt (lib/vacation/urlaubskonto)
  const { data: membership } = useCompanyMembership();
  const urlaubskonto = useMemo(
    () => urlaubskontoFor({ settings: salarySettings, yearEntries: yearTimeData, year, contract: membership?.contract }),
    [salarySettings, yearTimeData, year, membership?.contract],
  );
  const VAC_TOTAL    = urlaubskonto.konto.totalEntitlement;
  const yearUsedDays = urlaubskonto.usedThisYear;

  // Überstunden-Übertrag aus dem Vorjahr (automatisch oder im Gehalt korrigiert)
  const otCarry = useOvertimeCarry(year, profile?.bundesland ?? "NI");
  const { overtimeMin, allUrlaubDates } = useMemo(() => {
    if (yearTimeData.length === 0) {
      return { overtimeMin: otCarry.carryMin, allUrlaubDates: new Set<string>() };
    }
    // Aynı hesap Berichte "Gesamt Überstunden" kartında — iki sayfa hep aynı rakamı gösterir.
    const { diffMin } = calcOvertimeToDate({
      entries:   yearTimeData as unknown as TimeEntry[],
      ndEntries: yearNdData as unknown as NdEntry[],
      feiertage: holidays,
      year,
      targetHoursPerMonth: salarySettings?.monthly_target_hours
        ? Number(salarySettings.monthly_target_hours)
        : DEFAULT_TARGET_HOURS_PER_MONTH,
      todayISO,
    });
    // Urlaubstage im Jahr (Monatsbalken)
    const s = new Set<string>();
    for (const e of yearTimeData) {
      if (e.day_type === "urlaub") s.add(e.date);
    }
    return { overtimeMin: diffMin + otCarry.carryMin, allUrlaubDates: s };
  }, [salarySettings, yearTimeData, yearNdData, holidays, year, todayISO, otCarry.carryMin]);

  // Profile — direct supabase (single fetch, no hook), auto-loads on mount
  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user) { setProfileLoading(false); return; }

    const [{ data: profRaw }, briefkopf] = await Promise.all([
      supabase.from("profiles")
        .select("vorname,nachname,full_name,personal_nr,eintrittsdatum,abteilung,vorgesetzter,email,company_name,logo_data,signature_data,bundesland,firma_strasse,firma_plz,firma_ort,firma_telefon")
        .eq("user_id", user.id).single(),
      loadMyBriefkopf(supabase),
    ]);
    // Firmen-Mitarbeiter: Briefkopf kommt von der Firma (Chef pflegt ihn)
    const prof = profRaw ? applyBriefkopf(profRaw, briefkopf) : profRaw;

    if (prof) {
      // Vor-/Nachname leer → aus full_name (PDF, Mail-Betreff, Gruß)
      setProfile({ ...(prof as Profile), ...nameParts(prof as { vorname?: string | null; nachname?: string | null; full_name?: string | null }) });
      if (prof.signature_data) setSigData(prof.signature_data);
      // Nur vorbelegen, wenn noch nichts eingetragen ist (Profil kann nach dem Tippen ankommen)
      if (prof.email) setMailTo((cur) => cur || prof.email);
    }
    setProfileLoading(false);
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void loadProfile(); }, []);

  // ── Computed ──────────────────────────────────────────────────────────────
  const remainingDays = urlaubskonto.konto.remaining;
  // Saldo wie in Berichte "Gesamt Überstunden" (auch negativ); abbaubare Tage nie unter 0
  const overtimeDays  = Math.max(0, Math.floor(overtimeMin / 60 / 8));
  const overtimeHours = (Math.round(overtimeMin / 60 * 10) / 10).toLocaleString("de-DE");
  const totalAvailable = remainingDays + overtimeDays;
  const usedPercent = VAC_TOTAL > 0 ? Math.round((yearUsedDays / VAC_TOTAL) * 100) : 0;
  const remainingPercent = 100 - usedPercent;

  const pendingCount = requests.filter(r => r.status === "pending").length;

  // Ay başına urlaub gün sayısı
  const monthCounts = useMemo(() => {
    const c = new Array(12).fill(0);
    for (const iso of allUrlaubDates) {
      const m = parseInt(iso.slice(5, 7), 10) - 1;
      if (m >= 0 && m < 12) c[m]++;
    }
    return c;
  }, [allUrlaubDates]);

  const maxMonthCount = Math.max(1, ...monthCounts);
  const currentMonth = new Date().getMonth();

  // Sonraki urlaub (bugünden sonra, pending veya approved)
  const nextVacation = useMemo(() => {
    const future = requests
      .filter(r => r.status !== "rejected" && r.start_date >= todayISO)
      .sort((a, b) => a.start_date.localeCompare(b.start_date));
    return future[0] ?? null;
  }, [requests, todayISO]);

  const daysUntilNext = nextVacation
    ? Math.ceil((new Date(nextVacation.start_date).getTime() - Date.now()) / 86400000)
    : null;

  // ── Validation ────────────────────────────────────────────────────────────
  interface Validation {
    kind: "ok" | "warn" | "error";
    rawWorkdays: number;
    netWorkdays: number;
    feiertageInRange: string[];
    overlaps: VacationRequest[];
    inPast: boolean;
    insufficient: boolean;
    totalAvailableForArt: number;
  }
  const validation = useMemo<Validation | null>(() => {
    if (!startDate || !endDate) return null;
    if (endDate < startDate) {
      return {
        kind: "error", rawWorkdays: 0, netWorkdays: 0,
        feiertageInRange: [], overlaps: [], inPast: false,
        insufficient: false, totalAvailableForArt: 0,
      };
    }
    const rawWorkdays = calcWorkdays(startDate, endDate);
    const netWorkdays = calcWorkdays(startDate, endDate, holidays);
    const feiertageInRange: string[] = [];
    const cur = new Date(startDate);
    const endD = new Date(endDate);
    while (cur <= endD) {
      const iso = isoOf(cur);
      if (holidays[iso] && !isWeekendISO(iso)) feiertageInRange.push(`${holidays[iso]} (${fmtDate(iso)})`);
      cur.setDate(cur.getDate() + 1);
    }
    const overlaps = requests.filter(r =>
      r.status !== "rejected" && rangesOverlap(startDate, endDate, r.start_date, r.end_date)
    );
    const inPast = startDate < todayISO;
    const totalAvailableForArt = urlaubArt === "Überstundenabbau" ? overtimeDays : remainingDays;
    const insufficient = !["Unbezahlter Urlaub", "Elternzeit", "Sonderurlaub"].includes(urlaubArt)
      && netWorkdays > totalAvailableForArt;
    const kind: Validation["kind"] = (overlaps.length > 0 || insufficient) ? "error"
                : (feiertageInRange.length > 0 || inPast) ? "warn"
                : "ok";
    return { kind, rawWorkdays, netWorkdays, feiertageInRange, overlaps, inPast, insufficient, totalAvailableForArt };
  }, [startDate, endDate, requests, holidays, urlaubArt, todayISO, remainingDays, overtimeDays]);

  const days = validation ? validation.netWorkdays : 0;

  // ── Quick presets ─────────────────────────────────────────────────────────
  function applyPreset(kind: "today" | "tomorrow" | "1w" | "2w" | "bruecke") {
    if (kind === "today") {
      setStartDate(todayISO); setEndDate(todayISO);
    } else if (kind === "tomorrow") {
      const t = addDays(todayISO, 1); setStartDate(t); setEndDate(t);
    } else if (kind === "1w") {
      const s = addDays(todayISO, 1); setStartDate(s); setEndDate(addDays(s, 6));
    } else if (kind === "2w") {
      const s = addDays(todayISO, 1); setStartDate(s); setEndDate(addDays(s, 13));
    } else if (kind === "bruecke") {
      const b = nextBruckentag(todayISO, holidays);
      if (b) { setStartDate(b); setEndDate(b); }
      else alert("Kein Brückentag in den nächsten 12 Monaten gefunden.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (validation?.kind === "error") {
      if (!confirm("Es gibt Warnungen. Trotzdem einreichen?")) return;
    }
    setSaving(true);
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { setSaving(false); return; }
    const userId = session.user.id;

    // Tageseinträge: nur Mo–Fr ohne Feiertage (Bundesland), Art → day_type + Tag
    const bl = profile?.bundesland ?? "NI";
    const ftRange: Record<string, string> = {};
    for (let y = Number(startDate.slice(0, 4)); y <= Number(endDate.slice(0, 4)); y++) {
      Object.assign(ftRange, getFeiertage(y, bl));
    }
    const dates = workdayDates(startDate, endDate).filter((d) => !ftRange[d]);

    // Schon eingetragene Arbeitszeiten nicht stillschweigend überschreiben
    if (dates.length > 0) {
      const { data: existing } = await supabase.from("time_entries")
        .select("date,day_type,start_time")
        .eq("user_id", userId).in("date", dates);
      const work = (existing ?? []).filter((x) => x.day_type === "arbeiten" && x.start_time);
      if (work.length > 0 && !confirm(
        `An ${work.length} Tag${work.length === 1 ? "" : "en"} sind schon Arbeitszeiten eingetragen ` +
        `(${work.map((x) => fmtDate(x.date)).join(", ")}). Mit dem Antrag überschreiben?`,
      )) { setSaving(false); return; }
    }

    // vacation_requests → React Query mutation (list cache otomatik invalide olur)
    try {
      await createReqMut.mutateAsync({
        start_date: startDate,
        end_date:   endDate,
        days_count: days,
        reason:     bemerkung || null,
        urlaub_art: urlaubArt,
        vertretung: vertretung || null,
        status:     "pending",
      });
    } catch (err) {
      console.error("[vacation] create failed:", err);
      setSaving(false);
      alert("Antrag konnte nicht gespeichert werden: " + (err instanceof Error ? err.message : "Fehler"));
      return;
    }

    // time_entries urlaub günleri (RQ hook range=month, burada year-wide yazıyoruz —
    // supabase direct upsert kaldı, RQ cache'i aux load ile refresh olur)
    if (dates.length > 0) {
      const { day_type, tags } = urlaubEntryFor(urlaubArt);
      const rows = dates.map(date => ({
        user_id: userId, date, day_type,
        start_time: null, end_time: null, break_minutes: 0,
        is_night_shift: false, note: bemerkung || null, tags,
      }));
      const { error: teErr } = await supabase.from("time_entries").upsert(rows, { onConflict: "user_id,date" });
      if (teErr) {
        console.error("[vacation] time_entries upsert failed:", teErr);
        alert("Der Antrag wurde gespeichert, aber die Urlaubstage konnten nicht im Tracker eingetragen werden: " + teErr.message);
      }
    }

    // "Antrag einreichen" için beklenen davranış: kaydet + PDF indir + mail
    // aç. mailTo boşsa sadece kayıt (mail göndermek istemeyen kullanıcı için
    // escape hatch: MAIL-EMPFÄNGER alanını boşalt).
    if (mailTo) {
      setShareReady(await generatePDF());
      setToCopied(false);
    }

    setSaving(false); setShowForm(false);
    setStartDate(""); setEndDate(""); setBemerkung(""); setVertretung("");
    void invalidateAllTimeEntries(qc); // time_entries değişti → derived state (allUrlaubDates, yearUsedDays) refresh
  }

  /**
   * Kaydedilmiş bir antrag için PDF'i yeniden üret → "Per Mail senden" penceresi.
   * "Ben mailimi gönderemedim, tekrar denemek istiyorum" senaryosu.
   */
  function handleResendPDF(r: VacationRequest) {
    setToCopied(false);
    void generatePDF({
      startDate:  r.start_date,
      endDate:    r.end_date,
      urlaubArt:  (r.urlaub_art as UrlaubArt) ?? "Erholungsurlaub",
      vertretung: r.vertretung ?? "",
      bemerkung:  r.reason ?? "",
      days:       r.days_count,
      mailTo,
      sigData,
    }).then(setShareReady);
  }

  /**
   * Handy: Teilen-Menü mit dem PDF als Anhang (Outlook übernimmt es automatisch, wie beim Notdienst).
   * iOS-Outlook nimmt den Betreff aus der ersten Textzeile → Betreff steht auch oben im Text.
   * Desktop (kein Teilen mit Dateien): wie bisher Mailprogramm öffnen + PDF herunterladen.
   * Synchron im Klick — navigator.share braucht die Nutzer-Geste.
   */
  function sendShareReady() {
    if (!shareReady) return;
    const { file, subject, body, mailTo: to } = shareReady;
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
      void shareOrDownload(file, { title: subject, text: `${subject}\n\n${body}` });
      return;
    }
    if (to) window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    downloadFile(file);
  }

  async function handleDelete(id: string) {
    if (!confirm("Antrag wirklich löschen?")) return;
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    const toDelete = requests.find(r => r.id === id);
    // vacation_requests → RQ mutation (list cache otomatik invalide)
    try { await deleteReqMut.mutateAsync({ id }); }
    catch (err) {
      console.error("[vacation] delete failed:", err);
      alert("Antrag konnte nicht gelöscht werden: " + (err instanceof Error ? err.message : "Fehler"));
      return;
    }
    if (toDelete && userId) {
      // Nur die Einträge dieses Antrags entfernen — keine erfundenen Arbeitszeiten eintragen
      // (früher: Standardzeiten, auch für zukünftige Tage).
      const art = (toDelete.urlaub_art as UrlaubArt) ?? "Erholungsurlaub";
      const { data: inRange } = await supabase.from("time_entries")
        .select("id,day_type,tags")
        .eq("user_id", userId)
        .gte("date", toDelete.start_date).lte("date", toDelete.end_date)
        .in("day_type", ["urlaub", "frei"]);
      const ids = (inRange ?? []).filter((x) => gehoertZuAntrag(x, art)).map((x) => x.id);
      if (ids.length > 0) {
        const { error: delErr } = await supabase.from("time_entries").delete().in("id", ids);
        if (delErr) alert("Der Antrag wurde gelöscht, aber die Urlaubstage im Tracker konnten nicht entfernt werden: " + delErr.message);
      }
    }
    void invalidateAllTimeEntries(qc); // time_entries değişti → derived state (allUrlaubDates, yearUsedDays) refresh
  }

  function handleSaveSignature() {
    if (!sigRef.current || sigRef.current.isEmpty()) return;
    const data = sigRef.current.getTrimmedCanvas().toDataURL("image/png");
    setSigData(data);
  }

  /**
   * PDF üretimi: dosya + mail konusu/metni döner (indirme/mail yok).
   * Gönderme: sendShareReady (telefon: paylaş menüsü, PDF ekli; masaüstü: mailto + indirme).
   * Vorschau: downloadFile. Tüm veriler input'tan — hem form hem kayıtlı antrag için tek fonksiyon.
   */
  async function generatePDF(input?: {
    startDate:   string;
    endDate:     string;
    urlaubArt:   UrlaubArt;
    vertretung:  string;
    bemerkung:   string;
    days:        number;
    mailTo:      string;
    sigData?:    string | null;
  }, vorschau = false) {
    // Parametre yoksa form state'inden oku (mevcut submit akışı)
    const src = input ?? {
      startDate, endDate, urlaubArt, vertretung, bemerkung, days, mailTo,
      sigData,
    };

    const p0 = profile;
    const subject = `Urlaubsantrag ${p0?.vorname ?? ""} ${p0?.nachname ?? ""} — ${fmtDate(src.startDate)} bis ${fmtDate(src.endDate)}`.replace(/\s+/g, " ");
    const body =
      `Sehr geehrte Damen und Herren,\n\n` +
      `hiermit beantrage ich Urlaub vom ${fmtDate(src.startDate)} bis ${fmtDate(src.endDate)} (${src.days} Arbeitstage).\n` +
      `Den unterschriebenen Urlaubsantrag finden Sie im Anhang als PDF.\n\n` +
      `Mit freundlichen Grüßen\n${p0?.vorname ?? ""} ${p0?.nachname ?? ""}`;

    const { default: jsPDF } = await import("jspdf");
    const doc = makePdfTextSafe(new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" }));
    const p = profile;

    // Sayfa boyutları — A4: 210×297mm, sol margin 18, sağ margin 192
    const W = 210, L = 18, R = 192, CW = R - L;
    let y = 15;

    // ── LOGO (merkezî, üstte, 16×16) ──────────────────────────────────────
    if (p?.logo_data) {
      try {
        doc.addImage(p.logo_data, "PNG", W / 2 - 8, y, 16, 16);
        y += 19;
      } catch {
        y += 2;
      }
    }

    // ── HEADER — firma adı + adres + separator ────────────────────────────
    doc.setFontSize(13); doc.setFont("helvetica", "bold"); doc.setTextColor(0);
    doc.text(p?.company_name || "Stundly", W / 2, y, { align: "center" });
    y += 4.5;

    // Adres satırı: "Straße - PLZ Ort | Tel." (mevcut olanları birleştir)
    const addressParts: string[] = [];
    if (p?.firma_strasse) addressParts.push(p.firma_strasse);
    if (p?.firma_plz || p?.firma_ort) {
      addressParts.push(`${p?.firma_plz ?? ""} ${p?.firma_ort ?? ""}`.trim());
    }
    const addrLine1 = addressParts.join(" - ");
    const addrLine2 = p?.firma_telefon ? `Tel. ${p.firma_telefon}` : "";
    const headerLine = [addrLine1, addrLine2].filter(Boolean).join(" | ");
    if (headerLine) {
      doc.setFontSize(7.5); doc.setFont("helvetica", "normal");
      doc.text(headerLine, W / 2, y, { align: "center" });
      y += 3;
    }
    doc.setDrawColor(80); doc.setLineWidth(0.5); doc.line(L, y, R, y); y += 7;

    // ── TITLE ─────────────────────────────────────────────────────────────
    doc.setFontSize(15); doc.setFont("helvetica", "bold");
    doc.text("URLAUBSANTRAG", W / 2, y, { align: "center" }); y += 9;

    // ── Helpers: gri section bar + label:value row ────────────────────────
    function sec(t: string) {
      doc.setFillColor(235, 235, 235); doc.rect(L, y - 3, CW, 5.5, "F");
      doc.setFontSize(8.5); doc.setFont("helvetica", "bold"); doc.setTextColor(50);
      doc.text(t, L + 3, y + 0.5); doc.setTextColor(0);
      y += 6;
    }
    function rw(lbl: string, val: string) {
      doc.setFontSize(8); doc.setFont("helvetica", "bold");
      doc.text(lbl, L + 2, y);
      doc.setFont("helvetica", "normal");
      doc.text(val || "", L + 40, y);
      doc.setDrawColor(220); doc.setLineWidth(0.1); doc.line(L, y + 1.5, R, y + 1.5);
      y += 4.5;
    }

    // ── MITARBEITER ───────────────────────────────────────────────────────
    sec("MITARBEITER");
    rw("Name:",           p?.nachname       ?? "");
    rw("Vorname:",        p?.vorname        ?? "");
    rw("Personal-Nr.:",   p?.personal_nr    ?? "");
    rw("Eintrittsdatum:", p?.eintrittsdatum ?? "");
    rw("Abteilung:",      p?.abteilung      ?? "");
    rw("Vorgesetzte/r:",  p?.vorgesetzter   ?? "");
    if (src.vertretung) rw("Vertretung:", src.vertretung);
    y += 2;

    // ── URLAUBSÜBERSICHT ──────────────────────────────────────────────────
    sec("URLAUBSUEBERSICHT");
    rw("Jahresurlaub:", `${VAC_TOTAL} Tage`);
    rw("Resturlaub:",   `${Math.max(0, remainingDays - src.days)} Tage`);
    y += 2;

    // ── URLAUBSZEITRAEUME — tablo ─────────────────────────────────────────
    sec("URLAUBSZEITRAEUME");

    // Koyu header row (Von | Bis | Anz. Tage | Urlaubsart)
    doc.setFillColor(55, 55, 55); doc.rect(L, y - 3, CW, 6, "F");
    doc.setFontSize(7); doc.setFont("helvetica", "bold"); doc.setTextColor(255);
    doc.text("Von",        L + 3,   y + 0.5);
    doc.text("Bis",        L + 38,  y + 0.5);
    doc.text("Anz. Tage",  L + 78,  y + 0.5);
    doc.text("Urlaubsart", L + 110, y + 0.5);
    doc.setTextColor(0);
    y += 6;

    // Data row
    doc.setFontSize(8); doc.setFont("helvetica", "normal");
    doc.text(fmtDate(src.startDate), L + 3,   y);
    doc.text(fmtDate(src.endDate),   L + 38,  y);
    doc.text(String(src.days),       L + 78,  y);
    doc.text(src.urlaubArt,          L + 110, y);
    doc.setDrawColor(180); doc.rect(L, y - 3, CW, 6);
    y += 6;

    // Gesamt row
    doc.setFont("helvetica", "bold");
    doc.text("Gesamt:", L + 62, y);
    doc.text(String(src.days), L + 78, y);
    doc.rect(L, y - 3, CW, 6);
    y += 8;

    // ── BEMERKUNGEN (varsa) ───────────────────────────────────────────────
    if (src.bemerkung) {
      sec("BEMERKUNGEN");
      doc.setFontSize(8); doc.setFont("helvetica", "normal");
      const bl = doc.splitTextToSize(src.bemerkung, CW - 6);
      doc.text(bl, L + 2, y);
      y += bl.length * 3.5 + 3;
    }

    // ── SIGNATURE — alt kısımda 2 sütun ──────────────────────────────────
    const heuteStr = new Date().toLocaleDateString("de-DE");
    let sigY = Math.max(y + 18, 240);
    if (sigY > 268) sigY = 268;
    doc.setDrawColor(80); doc.setLineWidth(0.3);

    // Sol: Arbeitnehmer (imza + tarih)
    const effectiveSig = src.sigData ?? p?.signature_data ?? null;
    if (effectiveSig) {
      try { doc.addImage(effectiveSig, "PNG", L + 5, sigY - 20, 50, 16); } catch { /* ignore */ }
    }
    doc.line(L, sigY, L + 72, sigY);
    doc.setFontSize(7); doc.setFont("helvetica", "normal");
    doc.text(`Arbeitnehmer/in  -  ${heuteStr}`, L + 36, sigY + 4, { align: "center" });

    // Sağ: Vorgesetzte/r (boş, arbeitgeber tarafından imzalanacak)
    doc.line(R - 72, sigY, R, sigY);
    doc.text("Vorgesetzte/r  -  Datum", R - 36, sigY + 4, { align: "center" });

    // Version footer
    doc.setFontSize(6); doc.setTextColor(150);
    doc.text(STUNDLY_VERSION_LABEL, W / 2, 290, { align: "center" });

    // ── Datei (Senden/Teilen übernimmt sendShareReady, Vorschau downloadFile) ──
    const fname = `${p?.nachname ?? "Urlaub"}_${src.startDate}_${src.endDate}`.replace(/\s/g, "_");
    if (vorschau) addVorschauWatermark(doc); // Basic: nur ansehen
    const file = new File([doc.output("blob")], `Urlaubsantrag_${fname}.pdf`, { type: "application/pdf" });
    return { file, subject, body, mailTo: src.mailTo };
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "20px 16px 60px" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 18 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--muted)", fontWeight: 600, fontFamily: "var(--font-sans),sans-serif" }}>
              Urlaub <YearPicker value={year} onChange={setYear} />
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 600, marginTop: 2, fontFamily: "var(--font-sans),sans-serif" }}>
              Deine freie Zeit
            </h1>
          </div>
          <button
            onClick={() => setShowForm(true)}
            style={{
              padding: "10px 18px", background: "var(--accent2)", color: "var(--on-accent)",
              border: "none", borderRadius: 6, fontWeight: 600, fontSize: 12,
              cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
              whiteSpace: "nowrap", flexShrink: 0, // brach auf dem Handy in 2 Zeilen
              fontFamily: "var(--font-sans),sans-serif",
            }}
          >
            <Icon name="plus" size={14} color="var(--on-accent)" strokeWidth={2.5} />
            Neuer Antrag
          </button>
        </div>

        {/* ── HERO CARD ─────────────────────────────────────────────────── */}
        <div style={{
          background: "color-mix(in srgb, var(--accent2) 18%, var(--surface))",
          border: "1px solid color-mix(in srgb, var(--accent2) 25%, transparent)",
          borderRadius: 10, padding: "22px 24px", marginBottom: 14,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 4 }}>
                Verfügbar
              </div>
              <div style={{ fontFamily: "var(--font-sans), sans-serif", fontSize: 40, fontWeight: 500, lineHeight: 1, color: "var(--text)" }}>
                {totalAvailable}
                <span style={{ fontSize: 22, color: "var(--muted)", marginLeft: 6 }}>Tage</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>
                {yearUsedDays} genommen
                {overtimeDays > 0 && (
                  <>
                    <span style={{ margin: "0 6px", opacity: 0.4 }}>·</span>
                    <span style={{ color: "var(--blue)" }}>+{overtimeDays} aus Überstunden</span>
                  </>
                )}
              </div>
            </div>
            <div style={{ position: "relative" }}>
              <svg width="84" height="84" viewBox="0 0 84 84">
                <circle cx="42" cy="42" r="36" fill="none"
                  stroke="var(--border)" strokeWidth="6" />
                <circle cx="42" cy="42" r="36" fill="none"
                  stroke="var(--accent2)" strokeWidth="6" strokeLinecap="round"
                  strokeDasharray={`${(remainingPercent / 100) * 2 * Math.PI * 36} ${2 * Math.PI * 36}`}
                  transform="rotate(-90 42 42)"
                />
                <text x="42" y="47" textAnchor="middle" fontSize="14" fill="var(--text)"
                  fontWeight="600" fontFamily="var(--font-sans), sans-serif">
                  {remainingPercent}%
                </text>
              </svg>
            </div>
          </div>

          {/* Progress pill bar */}
          <div style={{
            marginTop: 18, height: 6, background: "var(--border)",
            borderRadius: 999, overflow: "hidden", display: "flex",
          }}>
            <div style={{ width: `${usedPercent}%`, background: "var(--accent2)", borderRadius: 999 }} />
          </div>
          <div style={{
            display: "flex", justifyContent: "space-between", marginTop: 6,
            fontSize: 12, color: "var(--muted)", fontWeight: 600,
          }}>
            <span>{yearUsedDays} von {VAC_TOTAL}</span>
            <span>{VAC_TOTAL} Tage Jahresanspruch</span>
          </div>
        </div>

        {/* ── 12-MONTH BAR TIMELINE ────────────────────────────────────── */}
        <div style={{
          background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: 10, padding: "14px 16px", marginBottom: 14,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>
              Jahr {year}
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              {allUrlaubDates.size} Urlaubstage gesamt
            </div>
          </div>
          <div style={{ display: "flex", gap: 3, alignItems: "stretch", height: 56 }}>
            {monthCounts.map((c, m) => {
              const heightPct = c === 0 ? 0 : Math.max(8, (c / maxMonthCount) * 100);
              const isCurrent = m === currentMonth;
              return (
                <div key={m} style={{
                  flex: 1, position: "relative",
                  background: isCurrent ? "color-mix(in srgb, var(--accent2) 18%, transparent)" : "color-mix(in srgb, var(--text) 3%, transparent)",
                  border: isCurrent ? "1px solid var(--accent2)" : "1px solid transparent",
                  borderRadius: 6, display: "flex", flexDirection: "column", justifyContent: "flex-end",
                }} title={`${c} Urlaubstage`}>
                  {c > 0 && (
                    <div style={{
                      height: `${heightPct}%`,
                      background: "var(--blue)",
                      borderRadius: 6,
                      display: "flex", alignItems: "flex-start", justifyContent: "center",
                      paddingTop: heightPct > 30 ? 4 : 0,
                    }}>
                      {heightPct > 30 && (
                        <span style={{ fontSize: 12, color: "var(--on-accent)", fontWeight: 600, fontFamily: "var(--font-sans),sans-serif" }}>{c}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div style={{
            display: "flex", justifyContent: "space-between", marginTop: 6,
            fontSize: 12, color: "var(--muted)", fontWeight: 600,
          }}>
            {["J","F","M","A","M","J","J","A","S","O","N","D"].map((l, i) => (
              <span key={i} style={{ flex: 1, textAlign: "center", color: i === currentMonth ? "var(--accent2)" : "var(--muted)" }}>{l}</span>
            ))}
          </div>
        </div>

        {/* ── 3 KPI CARDS ─────────────────────────────────────────────── */}
        {/* minmax(0,1fr): Karten dürfen schrumpfen — auf 375px lief die dritte Karte sonst aus dem Bild */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginBottom: 18 }}>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 10px", minWidth: 0 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 3, fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 6 }}>
              <Icon name="clock" size={11} /> Überstunden
            </div>
            <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 22, fontWeight: 500, color: overtimeMin < 0 ? "var(--red)" : "var(--blue)" }}>
              {overtimeHours}h
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
              = {overtimeDays} Tag{overtimeDays === 1 ? "" : "e"}
            </div>
          </div>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 10px", minWidth: 0 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 3, fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 6 }}>
              <Icon name="hourglass" size={11} /> Warten
            </div>
            <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 22, fontWeight: 500, color: pendingCount > 0 ? "var(--yellow)" : "var(--muted)" }}>
              {pendingCount}
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
              {pendingCount === 1 ? "Antrag offen" : "Anträge offen"}
            </div>
          </div>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 10px", minWidth: 0 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 3, fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 6 }}>
              <Icon name="flag" size={11} /> Nächster
            </div>
            <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 22, fontWeight: 500, color: "var(--text)" }}>
              {nextVacation ? (daysUntilNext === 0 ? "heute" : `in ${daysUntilNext}T`) : "—"}
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
              {nextVacation ? fmtDateShort(nextVacation.start_date) : "Keiner geplant"}
            </div>
          </div>
        </div>

        {/* ── ANTRAG LIST ──────────────────────────────────────────────── */}
        <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 10, paddingLeft: 4 }}>
          Deine Anträge
        </div>

        {loading ? (
          <div
            role="status"
            aria-label="Urlaubsanträge werden geladen"
            style={{ display: "flex", flexDirection: "column", gap: 10, padding: "6px 0" }}
          >
            <Skeleton fullWidth height={72} radius={12} />
            <Skeleton fullWidth height={72} radius={12} />
            <Skeleton fullWidth height={72} radius={12} />
          </div>
        ) : requests.length === 0 ? (
          <div style={{
            background: "color-mix(in srgb, var(--accent2) 8%, var(--surface))",
            border: "1px dashed color-mix(in srgb, var(--accent2) 30%, transparent)",
            borderRadius: 10, padding: "32px 22px", textAlign: "center",
          }}>
            <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 56, height: 56, borderRadius: "50%", background: "color-mix(in srgb, var(--accent2) 15%, transparent)", marginBottom: 14 }}>
              <Icon name="umbrella" size={28} color="var(--accent2)" />
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>Noch keine Anträge</div>
            <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 18, maxWidth: 360, margin: "0 auto 18px" }}>
              Plane deinen ersten Urlaub. Stundly generiert das PDF und füllt die Tracker-Tage automatisch.
            </p>
            <button
              onClick={() => setShowForm(true)}
              style={{
                padding: "10px 20px", background: "var(--accent2)", color: "var(--on-accent)",
                border: "none", borderRadius: 6, fontWeight: 600, fontSize: 12, cursor: "pointer",
                fontFamily: "var(--font-sans),sans-serif",
              }}
            >+ Ersten Antrag</button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {requests.map(r => {
              const status = STATUS_INFO[r.status];
              const art = (r.urlaub_art as UrlaubArt) ?? "Erholungsurlaub";
              const startD = new Date(r.start_date);
              const monthLabel = startD.toLocaleString("de-DE", { month: "short" });
              const dayNum = String(startD.getDate()).padStart(2, "0");
              const sameMonth = r.start_date.slice(0, 7) === r.end_date.slice(0, 7);
              const rangeLabel = sameMonth
                ? `${startD.getDate()}. — ${new Date(r.end_date).getDate()}. ${startD.toLocaleString("de-DE", { month: "long" })}`
                : `${fmtDateShort(r.start_date)} — ${fmtDateShort(r.end_date)}`;
              const daysOpen = r.status === "pending" && r.created_at
                ? Math.floor((Date.now() - new Date(r.created_at).getTime()) / 86400000)
                : 0;

              return (
                <div key={r.id} style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: "14px 16px",
                  display: "flex", alignItems: "center", gap: 14,
                }}>
                  {/* Date block */}
                  <div style={{ flexShrink: 0, textAlign: "center", minWidth: 48 }}>
                    <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 22, fontWeight: 500, lineHeight: 1, color: "var(--text)" }}>
                      {dayNum}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginTop: 2 }}>
                      {monthLabel}
                    </div>
                  </div>
                  <div style={{ width: 1, background: "var(--border)", alignSelf: "stretch" }} />

                  {/* Middle */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>
                        {rangeLabel}
                      </div>
                      <span style={{
                        fontSize: 12, padding: "2px 8px", borderRadius: 999, fontWeight: 600,
                        background: `color-mix(in srgb, ${URLAUB_ART_COLORS[art]} 15%, transparent)`,
                        color: URLAUB_ART_COLORS[art],
                      }}>
                        {URLAUB_ART_SHORT[art]}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--muted)", display: "flex", gap: 14, flexWrap: "wrap" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <Icon name="calendar" size={11} /> {r.days_count} Tag{r.days_count === 1 ? "" : "e"}
                      </span>
                      {r.vertretung && (
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <Icon name="user" size={11} /> {r.vertretung}
                        </span>
                      )}
                      {r.reason && !r.vertretung && (
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 200 }}>
                          {r.reason}
                        </span>
                      )}
                    </div>
                    {r.status === "rejected" && r.rejection_reason && (
                      <div style={{ fontSize: 12, color: "var(--red)", marginTop: 4, overflowWrap: "anywhere" }}>
                        Begründung: {r.rejection_reason}
                      </div>
                    )}
                  </div>

                  {/* Right: status + actions */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                    <span style={{
                      fontSize: 12, padding: "4px 10px", borderRadius: 6, fontWeight: 600,
                      background: status.bg, color: status.color,
                      display: "flex", alignItems: "center", gap: 4,
                    }}>
                      {r.status === "approved" && <Icon name="check" size={10} strokeWidth={2.5} />}
                      {r.status === "pending" ? `Wartet ${daysOpen}T` : status.label}
                    </span>
                    <div style={{ display: "flex", gap: 2 }}>
                      <button
                        onClick={() => handleResendPDF(r)}
                        style={{
                          background: "color-mix(in srgb, var(--accent2) 12%, transparent)",
                          border: "1px solid color-mix(in srgb, var(--accent2) 30%, transparent)",
                          color: "var(--accent2)",
                          cursor: "pointer",
                          padding: "3px 8px",
                          borderRadius: 6,
                          display: "flex", alignItems: "center", gap: 4,
                          fontSize: 12, fontWeight: 600,
                          fontFamily: "var(--font-sans),sans-serif",
                        }}
                        title="PDF neu erstellen & Mail senden"
                      >
                        <Icon name="send" size={11} /> PDF+Mail
                      </button>
                      <button
                        onClick={() => handleDelete(r.id)}
                        style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", padding: 4, opacity: 0.6 }}
                        title="Löschen"
                      >
                        <Icon name="trash" size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── SLIDE-IN PANEL ─────────────────────────────────────────────── */}
      {showForm && (
        <>
          <div
            onClick={() => setShowForm(false)}
            style={{
              position: "fixed", inset: 0, background: "rgba(27,33,39,0.55)", zIndex: 200,
              animation: "fadeIn 180ms ease-out",
            }}
          />
          {/* aria-modal: blendet Cookie-Banner + schwebende Knöpfe aus (globals.css); zIndex über BottomNav (100) */}
          <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Urlaub planen" style={{
            position: "fixed", top: 0, right: 0, bottom: 0,
            width: "min(440px, 100vw)",
            background: "var(--bg)", borderLeft: "1px solid var(--border)",
            zIndex: 201, overflowY: "auto",
            animation: "slideInRight 240ms cubic-bezier(0.16, 1, 0.3, 1)",
            boxShadow: "-12px 0 40px rgba(27,33,39,0.4)",
          }}>
            <div style={{ padding: "calc(env(safe-area-inset-top) + 20px) 22px calc(env(safe-area-inset-bottom) + 60px)" }}>
              {/* Panel header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>Neuer Antrag</div>
                  <h2 style={{ fontSize: 22, fontWeight: 600, marginTop: 2 }}>Urlaub planen</h2>
                </div>
                <button
                  onClick={() => setShowForm(false)}
                  aria-label="Schließen"
                  style={{
                    width: 36, height: 36, borderRadius: "50%",
                    background: "var(--surface)", border: "1px solid var(--border)",
                    color: "var(--text)", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <Icon name="x" size={16} />
                </button>
              </div>

              {/* Mitarbeiter preview */}
              {profile && (profile.vorname || profile.nachname) && (
                <div style={{
                  background: "var(--surface)", border: "1px solid var(--border)",
                  borderRadius: 10, padding: "10px 14px", marginBottom: 18,
                  display: "flex", alignItems: "center", gap: 10,
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: "50%",
                    background: "color-mix(in srgb, var(--accent2) 20%, transparent)",
                    color: "var(--accent2)", fontWeight: 600, fontSize: 14,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    {(profile.vorname?.[0] ?? "") + (profile.nachname?.[0] ?? "")}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{profile.vorname} {profile.nachname}</div>
                    {profile.personal_nr && (
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>Nr. {profile.personal_nr}</div>
                    )}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

                {/* Quick presets */}
                <div>
                  <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 8 }}>
                    SCHNELLAUSWAHL
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {[
                      { k: "today" as const,    label: "Heute" },
                      { k: "tomorrow" as const, label: "Morgen" },
                      { k: "1w" as const,       label: "1 Woche" },
                      { k: "2w" as const,       label: "2 Wochen" },
                      { k: "bruecke" as const,  label: "Brückentag" },
                    ].map(p => (
                      <button
                        key={p.k} type="button" onClick={() => applyPreset(p.k)}
                        style={{
                          padding: "7px 13px", borderRadius: 6,
                          background: "var(--surface)", border: "1px solid var(--border)",
                          color: "var(--text)", fontSize: 12, fontWeight: 600, cursor: "pointer",
                          fontFamily: "var(--font-sans),sans-serif",
                        }}
                      >{p.label}</button>
                    ))}
                  </div>
                </div>

                {/* Dates */}
                {/* minmax(0,1fr) + minWidth 0: Datumsfelder dürfen schrumpfen — auf 320px war "BIS" abgeschnitten */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <label className="label" htmlFor="urlaub-von" style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>VON</label>
                    <input id="urlaub-von" className="input" type="date" value={startDate} style={{ minWidth: 0 }}
                      onChange={e => setStartDate(e.target.value)} required />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <label className="label" htmlFor="urlaub-bis" style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>BIS</label>
                    <input id="urlaub-bis" className="input" type="date" value={endDate} min={startDate} style={{ minWidth: 0 }}
                      onChange={e => setEndDate(e.target.value)} required />
                  </div>
                </div>

                {/* Validation banner */}
                {validation && (
                  <div style={{
                    background: validation.kind === "error" ? "color-mix(in srgb, var(--red) 10%, transparent)"
                              : validation.kind === "warn"  ? "color-mix(in srgb, var(--yellow) 10%, transparent)"
                              :                                "color-mix(in srgb, var(--green) 10%, transparent)",
                    border: `1px solid color-mix(in srgb, ${
                      validation.kind === "error" ? "var(--red)"
                      : validation.kind === "warn" ? "var(--yellow)"
                      : "var(--green)"
                    } 30%, transparent)`,
                    borderRadius: 10, padding: "10px 14px",
                    display: "flex", flexDirection: "column", gap: 4,
                  }}>
                    <div style={{
                      display: "flex", alignItems: "center", gap: 6,
                      fontSize: 14, fontWeight: 600,
                      color: validation.kind === "error" ? "var(--red)"
                           : validation.kind === "warn"  ? "var(--yellow)"
                           :                                "var(--green)",
                    }}>
                      {validation.kind === "ok"    && <Icon name="check" size={14} strokeWidth={2.5} />}
                      {validation.kind === "warn"  && <Icon name="alert" size={14} />}
                      {validation.kind === "error" && <Icon name="x"     size={14} strokeWidth={2.5} />}
                      {validation.netWorkdays} Arbeitstag{validation.netWorkdays === 1 ? "" : "e"}
                      {validation.kind === "warn" && validation.rawWorkdays > validation.netWorkdays && (
                        <span style={{ marginLeft: 4, fontWeight: 500 }}>
                          ({validation.rawWorkdays - validation.netWorkdays} Feiertag{validation.rawWorkdays - validation.netWorkdays === 1 ? "" : "e"} entfallen)
                        </span>
                      )}
                    </div>
                    {validation.feiertageInRange.length > 0 && (
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>
                        {validation.feiertageInRange.join(" · ")}
                      </div>
                    )}
                    {validation.inPast && (
                      <div style={{ fontSize: 12, color: "var(--yellow)", display: "flex", alignItems: "center", gap: 4 }}>
                        <Icon name="info" size={10} /> Startdatum in der Vergangenheit
                      </div>
                    )}
                    {validation.overlaps.length > 0 && (
                      <div style={{ fontSize: 12, color: "var(--red)" }}>
                        Überlappt mit Antrag vom {validation.overlaps.map(o => fmtDateShort(o.start_date)).join(", ")}
                      </div>
                    )}
                    {validation.insufficient && (
                      <div style={{ fontSize: 12, color: "var(--red)" }}>
                        Nur {validation.totalAvailableForArt} Tag{validation.totalAvailableForArt === 1 ? "" : "e"} verfügbar
                      </div>
                    )}
                  </div>
                )}

                {/* Urlaubsart pills */}
                <div>
                  <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 8 }}>
                    URLAUBSART
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    {URLAUB_ARTEN.map(a => {
                      const active = urlaubArt === a;
                      return (
                        <button
                          key={a} type="button" onClick={() => setUrlaubArt(a)}
                          style={{
                            padding: "9px 12px", borderRadius: 10,
                            background: active ? `color-mix(in srgb, ${URLAUB_ART_COLORS[a]} 18%, var(--surface))` : "var(--surface)",
                            border: `1px solid ${active ? URLAUB_ART_COLORS[a] : "var(--border)"}`,
                            color: active ? URLAUB_ART_COLORS[a] : "var(--text)",
                            fontSize: 12, fontWeight: 600, cursor: "pointer",
                            textAlign: "left", fontFamily: "var(--font-sans),sans-serif",
                          }}
                        >{a}</button>
                      );
                    })}
                  </div>
                </div>

                {/* Vertretung */}
                <div>
                  <label htmlFor="urlaub-vertretung" className="label" style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
                    VERTRETUNG (OPTIONAL)
                  </label>
                  <input id="urlaub-vertretung" className="input" type="text" value={vertretung}
                    onChange={e => setVertretung(e.target.value)}
                    placeholder="z. B. Max Mustermann" />
                </div>

                {/* Bemerkung */}
                <div>
                  <label htmlFor="urlaub-bemerkung" className="label" style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
                    BEMERKUNGEN (OPTIONAL)
                  </label>
                  <input id="urlaub-bemerkung" className="input" type="text" value={bemerkung}
                    onChange={e => setBemerkung(e.target.value)}
                    placeholder="..." />
                </div>

                {/* Mail */}
                <div>
                  <label htmlFor="urlaub-mail" className="label" style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "flex", alignItems: "center", gap: 4 }}>
                    <Icon name="send" size={10} /> MAIL-EMPFÄNGER
                  </label>
                  <input id="urlaub-mail" className="input" type="email" value={mailTo}
                    onChange={e => setMailTo(e.target.value)} />
                </div>

                {/* Signature */}
                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 8 }}>
                    UNTERSCHRIFT
                  </div>
                  <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden", background: "white" }}>
                    <SignatureCanvas
                      ref={sigRef}
                      canvasProps={{ width: 380, height: 100, style: { width: "100%", height: 100, cursor: "crosshair", touchAction: "none" } }}
                      backgroundColor="white"
                    />
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                    <button type="button" onClick={() => { sigRef.current?.clear(); setSigData(null); }} style={{
                      flex: 1, padding: 8, borderRadius: 6, border: "1px solid var(--border)",
                      background: "var(--surface)", color: "var(--muted)",
                      fontFamily: "var(--font-sans),sans-serif", fontSize: 12, fontWeight: 600, cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
                    }}><Icon name="trash" size={12} /> Löschen</button>
                    <button type="button" onClick={handleSaveSignature} style={{
                      flex: 1, padding: 8, borderRadius: 6, border: "1px solid var(--green)",
                      background: "color-mix(in srgb, var(--green) 12%, transparent)", color: "var(--green)",
                      fontFamily: "var(--font-sans),sans-serif", fontSize: 12, fontWeight: 600, cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
                    }}><Icon name="check" size={12} strokeWidth={2.5} /> Übernehmen</button>
                  </div>
                  {sigData && (
                    <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8 }}>
                      <Icon name="check" size={12} color="var(--green)" strokeWidth={2.5} />
                      <span style={{ fontSize: 12, color: "var(--green)", fontWeight: 600 }}>Unterschrift bereit</span>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={sigData} alt="Unterschrift" style={{ maxWidth: 80, maxHeight: 28, marginLeft: "auto", border: "1px solid var(--border)", borderRadius: 6, background: "white", padding: 2 }} />
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
                  <button
                    type="button" onClick={() => void (plan.can("download")
                      ? generatePDF().then((r) => downloadFile(r.file))
                      : generatePDF(undefined, true).then((r) => setPreviewPdf(r.file))
                    ).catch(() => alert("PDF konnte nicht erstellt werden. Prüfe deine Verbindung und versuche es erneut."))}
                    disabled={!startDate || !endDate}
                    style={{
                      width: "100%", padding: 12, background: "var(--surface)",
                      border: "1px solid var(--border)", borderRadius: 10, color: "var(--text)",
                      fontFamily: "var(--font-sans),sans-serif", fontSize: 14, fontWeight: 600, cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                    }}
                  >
                    <Icon name="send" size={14} /> Nur PDF-Vorschau (ohne Speichern)
                  </button>
                  <button
                    type="submit" disabled={saving || !startDate || !endDate}
                    style={{
                      width: "100%", padding: 14, background: "var(--accent2)",
                      border: "none", borderRadius: 10, color: "var(--on-accent)",
                      fontFamily: "var(--font-sans),sans-serif", fontSize: 14, fontWeight: 600, cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                    }}
                  >
                    {saving ? "Speichert…" : (
                      <><Icon name="check" size={16} color="var(--on-accent)" strokeWidth={2.5} />
                        Speichern {mailTo ? "+ PDF & Mail senden" : ""}</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <style jsx global>{`
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes slideInRight {
              from { transform: translateX(100%); opacity: 0; }
              to   { transform: translateX(0); opacity: 1; }
            }
          `}</style>
        </>
      )}

      {shareReady && (
        <div onClick={() => setShareReady(null)} style={{
          position: "fixed", inset: 0, zIndex: 1000, background: "rgba(27,33,39,0.6)",
          display: "flex", alignItems: "flex-end", justifyContent: "center", padding: 12,
        }}>
          <div
            ref={shareRef}
            role="dialog" aria-modal="true" aria-labelledby="urlaub-share-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%", maxWidth: 440, background: "var(--surface)", border: "1px solid var(--border)",
              borderRadius: 10, padding: "18px 16px calc(16px + env(safe-area-inset-bottom))",
              display: "flex", flexDirection: "column", gap: 10,
            }}
          >
            <div id="urlaub-share-title" style={{ fontSize: 16, fontWeight: 600 }}>Urlaubsantrag ist fertig</div>
            <p style={{ fontSize: 12, color: "var(--muted)", margin: 0, lineHeight: 1.5 }}>
              „Per Mail senden“ öffnet das Teilen-Menü — Outlook (oder eine andere Mail-App) wählen,
              das PDF ist schon angehängt.
            </p>
            {shareReady.mailTo && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
                <span style={{ color: "var(--muted)" }}>An:</span>
                <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontWeight: 600 }}>{shareReady.mailTo}</span>
                <button type="button" onClick={() => void copyAddress(shareReady.mailTo).then(setToCopied)}
                  aria-label="Empfänger kopieren" title="Empfänger kopieren"
                  style={{ background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 6, padding: "6px 9px", cursor: "pointer", fontSize: 14 }}>
                  <UiIcon name={toCopied ? "check" : "clipboard"} />
                </button>
              </div>
            )}
            <button type="button" onClick={() => plan.can("share") ? sendShareReady() : setPlusFor("share")} style={{
              width: "100%", padding: 14, background: "var(--accent2)", border: "none", borderRadius: 10, color: "var(--on-accent)",
              fontFamily: "var(--font-sans),sans-serif", fontSize: 14, fontWeight: 600, cursor: "pointer",
            }}>
              Per Mail senden{!plan.can("share") && <PlusBadge />}
            </button>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => plan.can("download") ? downloadFile(shareReady.file) : setPlusFor("download")} style={{
                flex: 1, padding: 10, background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 10,
                color: "var(--text)", fontSize: 14, fontWeight: 600, cursor: "pointer",
              }}>PDF speichern{!plan.can("download") && <PlusBadge />}</button>
              <button type="button" onClick={() => setShareReady(null)} style={{
                flex: 1, padding: 10, background: "transparent", border: "1px solid var(--border)", borderRadius: 10,
                color: "var(--muted)", fontSize: 14, fontWeight: 600, cursor: "pointer",
              }}>Schließen</button>
            </div>
          </div>
        </div>
      )}

      {plusFor && <PlusSheet feature={plusFor} onClose={() => setPlusFor(null)} preview={plan.preview} />}
      {previewPdf && <PdfPreview file={previewPdf} onClose={() => setPreviewPdf(null)} preview={plan.preview} />}
    </>
  );
}
