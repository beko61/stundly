"use client";

import { useMemo, useEffect, useState } from "react";
import type { TimeEntry } from "@workly/shared";
import { useTrackerStore } from "@/store/trackerStore";
import { MonthNav } from "@/components/tracker/MonthNav";
import { MonthlySummary } from "@/components/tracker/MonthlySummary";
import { NotdienstWeekly } from "@/components/tracker/NotdienstWeekly";
import { DayEntry } from "@/components/tracker/DayEntry";
import { PhotoScanModal } from "@/components/tracker/PhotoScanModal";
import { ZeitMenu } from "@/components/tracker/ZeitMenu";
import { WelcomeBanner } from "@/components/ui/WelcomeBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  useTimeEntriesQuery,
  useTimeEntriesRangeQuery,
  useCreateTimeEntry,
  useUpdateTimeEntry,
  useDeleteTimeEntry,
} from "@/hooks/queries/useTimeEntries";
import { useNotdienstEntriesQuery } from "@/hooks/queries/useNotdienstEntries";
import { useCompanyMembership } from "@/hooks/queries/useCompanyMembership";
import { useSalarySettingsQuery } from "@/hooks/queries/useSalarySettings";
import { getFeiertage } from "@/lib/utils/feiertage";
import { notdienstLoadRange, notdienstMonthOf } from "@/lib/utils/weekMonth";
import { monthKey, useEntryCorrections, useMonthClosings, useMyRota } from "@/hooks/queries/useCompanyWorkflow";
import { mondayOf, rotaDays } from "@/lib/company/notdienstZentrale";
import { CompanyMonthBar } from "@/components/tracker/CompanyMonthBar";
import type { NotdienstEntry } from "@/components/tracker/NotdienstModal";
import { createClient } from "@/lib/supabase/client";
import { byEntryOrder } from "@/lib/notdienst/order";
import { usePlan } from "@/hooks/usePlan";
import { PlusSheet } from "@/components/plan/PlusSheet";

const EMPTY_ND: NotdienstEntry[] = [];

export default function TrackerPage() {
  const { year, month } = useTrackerStore();
  const entriesQ = useTimeEntriesQuery(year, month);
  const { data: entries = [], refetch } = entriesQ;
  // Ladezustand: siehe queriesReady/pageReady unten (isPending statt isLoading: solange die Session
  // lädt, ist die Query deaktiviert (isLoading=false) — die Liste blitzte kurz auf, wurde dann vom
  // Skeleton ersetzt und neu aufgebaut; ein schon geöffnetes Notdienst-Fenster ging dabei verloren).
  // Notdienst des Monats (±1 Woche) — eine Query für alle Tageszeilen; gleicher Key wie
  // MonthlySummary/NotdienstWeekly → dedupliziert, kein Extra-Request.
  const ndRange = useMemo(() => notdienstLoadRange(year, month), [year, month]);
  const ndQ = useNotdienstEntriesQuery(ndRange.start, ndRange.end);
  const ndByDate = useMemo(() => {
    const m = new Map<string, NotdienstEntry[]>();
    for (const nd of (ndQ.data ?? []) as unknown as NotdienstEntry[]) {
      const list = m.get(nd.date) ?? [];
      list.push(nd);
      m.set(nd.date, list);
    }
    for (const list of m.values()) list.sort(byEntryOrder); // Eingabe-Reihenfolge, nicht Uhrzeit
    return m;
  }, [ndQ.data]);
  // isPending (nicht isLoading): in RQ v5 ist eine noch deaktivierte Query (Session lädt)
  // isLoading=false — der Scroll lief dann zu früh.
  const queriesReady = !entriesQ.isPending && !ndQ.isPending;
  // Firmen-Mitarbeiter: Notdienst-"Bezahlt" setzt die Firma, freigegebene Monate sind gesperrt (Migration 033)
  const membershipQ = useCompanyMembership();
  const paidByCompany = !!membershipQ.data?.isCompanyEmployee;
  const closingsQ = useMonthClosings(paidByCompany);
  const correctionsQ = useEntryCorrections(paidByCompany);
  // Gleiche Queries wie MonthlySummary (dedupliziert) — nur um zu wissen, wann alles da ist.
  const yearQ = useTimeEntriesRangeQuery(`${year}-01-01`, `${year}-12-31`);
  const salaryQ = useSalarySettingsQuery(year);
  const isApproved = (y: number, m: number) => closingsQ.data?.get(monthKey(y, m))?.status === "approved";
  const monthLocked = paidByCompany && isApproved(year, month);
  // Rufbereitschafts-Wochen dieses Monats → Tageszeilen markieren (oben im Hinweis allein wurde sie übersehen)
  const rotaRange = useMemo(() => {
    const mm = String(month).padStart(2, "0");
    const last = new Date(year, month, 0).getDate();
    return { from: mondayOf(`${year}-${mm}-01`), to: mondayOf(`${year}-${mm}-${last}`) };
  }, [year, month]);
  const rotaQ = useMyRota(paidByCompany, rotaRange.from, rotaRange.to);
  const dutyDays = useMemo(() => rotaDays(rotaQ.data ?? []), [rotaQ.data]);
  const correctedDates = useMemo(
    () => new Set((correctionsQ.data ?? []).map((c) => c.entry_date)),
    [correctionsQ.data],
  );
  const createMut = useCreateTimeEntry();
  const updateMut = useUpdateTimeEntry();
  const deleteMut = useDeleteTimeEntry();

  const [scanOpen,      setScanOpen]      = useState(false);
  const plan = usePlan();
  const [plusOcr, setPlusOcr] = useState(false);
  const [bundesland,    setBundesland]    = useState("NI");
  const [bundeslandReady, setBundeslandReady] = useState(false);
  const [clearingSample, setClearingSample] = useState(false);

  const sampleCount = useMemo(
    () => entries.filter((e) => (e.tags ?? []).includes("sample")).length,
    [entries],
  );

  // React Query mutasyonlarını DayEntry'nin beklediği shape'e adapt et
  async function create(entry: Omit<TimeEntry, "id" | "user_id" | "created_at" | "updated_at" | "synced_at">) {
    try { await createMut.mutateAsync(entry); return { error: null }; }
    catch (e) { return { error: e instanceof Error ? e.message : "unknown" }; }
  }
  async function update(id: string, patch: Partial<TimeEntry>) {
    try { await updateMut.mutateAsync({ id, patch }); return { error: null }; }
    catch (e) { return { error: e instanceof Error ? e.message : "unknown" }; }
  }
  async function remove(id: string, date: string) {
    try { await deleteMut.mutateAsync({ id, date }); }
    catch (e) { alert("Eintrag konnte nicht gelöscht werden: " + (e instanceof Error ? e.message : "Fehler")); }
  }

  async function handleClearSample() {
    if (!confirm("Alle Beispiel-Einträge löschen? Deine echten Einträge bleiben erhalten.")) return;
    setClearingSample(true);
    try {
      const res = await fetch("/api/onboarding/sample-data", { method: "DELETE" });
      if (res.ok) {
        await refetch();
      } else {
        alert("Beispieldaten konnten nicht gelöscht werden — bitte erneut versuchen.");
      }
    } catch {
      alert("Beispieldaten konnten nicht gelöscht werden — Netzwerkfehler.");
    } finally {
      setClearingSample(false);
    }
  }

  // Load bundesland from profile for correct public holidays
  useEffect(() => {
    async function loadBundesland() {
      // Offline-Start: zuletzt bekanntes Bundesland (Feiertage) sofort nutzen
      try {
        const cached = localStorage.getItem("stundly_bundesland");
        if (cached) setBundesland(cached);
      } catch { /* ignore */ }
      const supabase = (await import("@/lib/supabase/client")).createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data } = await supabase
        .from("profiles").select("bundesland").eq("user_id", session.user.id).single();
      if (data?.bundesland) {
        setBundesland(data.bundesland as string);
        try { localStorage.setItem("stundly_bundesland", data.bundesland as string); } catch { /* ignore */ }
      }
    }
    // Feiertage ändern Zeilen (Feiertag-Label, "+ Notdienst") → erst danach scrollen
    void loadBundesland().finally(() => setBundeslandReady(true));
  }, []);

  // React Query useTimeEntriesQuery, year/month değişince otomatik refetch eder.
  // Eski useEffect kaldırıldı — RQ handles this.

  const dataReady = queriesReady && bundeslandReady;

  // Audit 16.12.2026 (#18, CLS bis 0,57): Kennzahlen, Notdienst-Karte, Firmen-Leiste und Hinweis
  // erschienen nacheinander, schoben die Liste ~220px nach unten und zeigten erst falsche Werte
  // (−70h → −65h 30m). Jetzt: Platzhalter, bis alles geladen ist, dann alles in einem Schritt.
  // Offline pausierte Queries (fetchStatus "paused") blockieren nicht — sonst bliebe die Seite leer.
  const settled = (q: { isPending: boolean; fetchStatus?: string }) => !q.isPending || q.fetchStatus === "paused";
  const pageReady = queriesReady && settled(membershipQ) && settled(yearQ) && settled(salaryQ)
    && (!paidByCompany || (settled(closingsQ) && settled(correctionsQ)));

  const today    = new Date();
  // Lokales Datum — toISOString() ist UTC und lieferte in DE zwischen 0 und 2 Uhr "gestern".
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  // Aktif ay = bu ay ise, bugünün satırına scroll et — ERST wenn Einträge UND Notdienste da
  // sind. Vorher luden NotdienstWeekly + jede Tageszeile nach dem Scroll nach, der Inhalt
  // darüber wuchs und "heute" rutschte aus dem Bild.
  useEffect(() => {
    if (!dataReady || !pageReady) return;
    const isCurrentMonth = year === today.getFullYear() && month === today.getMonth() + 1;
    if (!isCurrentMonth) return;
    // Layout settle olduktan sonra scroll
    const timer = setTimeout(() => {
      const el = document.getElementById("today-entry");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
    return () => clearTimeout(timer);
  // intentionally only on readiness change + month/year change
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataReady, pageReady, year, month]);

  const feiertage = useMemo(() => getFeiertage(year, bundesland), [year, bundesland]);

  const days = useMemo(() => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const entryMap    = new Map(entries.map((e) => [e.date, e]));
    return Array.from({ length: daysInMonth }, (_, i) => {
      const day     = i + 1;
      const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const dow     = new Date(year, month - 1, day).getDay();
      return { dateStr, dow, entry: entryMap.get(dateStr) ?? null };
    });
  }, [entries, year, month]);

  // Befüllung & PDF jetzt in Settings → "Monatsbefüllung & Berichte".

  return (
    <>
      <MonthNav />
      {!pageReady && (
        <div className="summary-wrapper" aria-hidden="true">
          <Skeleton fullWidth height={160} radius={10} />
        </div>
      )}
      {/* Schon gemountet, aber erst sichtbar, wenn alles da ist: die Kinder ermitteln ihre
          Session/Queries selbst — sonst erschienen sie nach dem Platzhalter noch einmal versetzt. */}
      <div hidden={!pageReady}>
      <MonthlySummary feiertage={feiertage} />
      {paidByCompany && <CompanyMonthBar year={year} month={month} />}
      {sampleCount > 0 && (
        <div
          role="status"
          style={{
            margin: "0 16px 12px",
            padding: "10px 14px",
            background: "color-mix(in srgb, var(--accent2) 8%, var(--surface))",
            border: "1px dashed color-mix(in srgb, var(--accent2) 35%, transparent)",
            borderRadius: 10,
            display: "flex", alignItems: "center", justifyContent: "space-between",
            gap: 10, flexWrap: "wrap",
            fontSize: 12,
          }}
        >
          <span style={{ color: "var(--muted)", lineHeight: 1.5 }}>
            <strong style={{ color: "var(--accent2)" }}>Beispieldaten aktiv</strong>
            {" · "}{sampleCount} Eintr{sampleCount === 1 ? "ag" : "äge"} zur Ansicht
          </span>
          <button
            onClick={handleClearSample}
            disabled={clearingSample}
            style={{
              padding: "6px 12px", borderRadius: 6, cursor: clearingSample ? "wait" : "pointer",
              background: "transparent",
              border: "1px solid color-mix(in srgb, var(--accent2) 30%, transparent)",
              color: "var(--accent2)", fontSize: 12, fontWeight: 600,
              fontFamily: "var(--font-sans),sans-serif",
            }}
          >
            {clearingSample ? "Wird gelöscht…" : "Alle löschen"}
          </button>
        </div>
      )}
      <NotdienstWeekly />

      <WelcomeBanner
        storageKey="stundly_tracker_welcome"
        title="Willkommen bei Stundly!"
        text={"Tippe auf den heutigen Tag (hervorgehoben), prüfe die Zeiten und speichere — das ist dein erster Eintrag."
          // Jahres-Befüllung ist bei Firmenkonten ausgeschaltet (AutoFillReports)
          + (paidByCompany ? "" : " Tipp: Unter Profil → 'Jahres-Befüllung' füllst du das ganze Jahr mit einem Klick.")}
        cta="Los geht's"
      />
      </div>

      {/*
        Befüllen / PDF butonları artık Settings → "Monatsbefüllung & Berichte"
        kartında. Tracker sayfası sade ve uzun listeye odaklı tutuluyor.
      */}

      {/* key: Platzhalter und Liste sind getrennte Elemente — sonst zählt der Browser den Wechsel als Verschiebung */}
      <div key={pageReady ? "list" : "skeleton"} style={{ padding: "14px 16px 0", maxWidth: 960, margin: "0 auto" }}>
        {!pageReady ? (
          <div
            role="status"
            aria-label="Einträge werden geladen"
            style={{ display: "flex", flexDirection: "column", gap: 6, padding: "6px 0" }}
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} fullWidth height={56} radius={10} />
            ))}
          </div>
        ) : (
          days.map(({ dateStr, dow, entry }, i) => (
            <div id={dateStr === todayStr ? "today-entry" : undefined} key={dateStr}>
              <DayEntry
                date={dateStr}
                entry={entry}
                previousEntry={i > 0 ? (days[i - 1]?.entry ?? null) : null}
                isToday={dateStr === todayStr}
                dayOfWeek={dow}
                feiertag={feiertage[dateStr] || undefined}
                ndEntries={ndByDate.get(dateStr) ?? EMPTY_ND}
                paidByCompany={paidByCompany}
                locked={monthLocked}
                ndLocked={paidByCompany && (() => { const m = notdienstMonthOf(dateStr); return isApproved(m.year, m.month); })()}
                corrected={correctedDates.has(dateStr)}
                rufbereitschaft={dutyDays.has(dateStr)}
                onCreate={create}
                onUpdate={update}
                onDelete={async (id) => { await remove(id, dateStr); }}
              />
            </div>
          ))
        )}
      </div>

      <ZeitMenu
        scanLabel={plan.can("ocr") ? "Stundenzettel scannen" : "Stundenzettel scannen (Plus)"}
        onScan={() => plan.can("ocr") ? setScanOpen(true) : setPlusOcr(true)}
      />
      {plusOcr && <PlusSheet feature="ocr" onClose={() => setPlusOcr(false)} preview={plan.preview} />}

      {scanOpen && (
        <PhotoScanModal
          onCreate={create}
          existingDates={new Set(entries.map((e) => e.date))}
          onClose={() => { setScanOpen(false); void refetch(); }}
        />
      )}
    </>
  );
}
