"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { dbErrorText } from "@/lib/supabase/errorText";
import { getFeiertage } from "@/lib/utils/feiertage";
import type { TimeEntry } from "@workly/shared";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { useCompanyMembership } from "@/hooks/queries/useCompanyMembership";
import { planYearFill, weekFromStandard } from "@/lib/utils/yearFill";
import { calendarYears } from "@/lib/utils/years";
import {
  DEFAULT_STANDARD_TIMES,
  getDefaultForDow,
  getStandardTimes,
  isFreeDay,
  monthlyTargetHoursFromStandard,
  STANDARD_TIMES_LS_KEY,
  WEEK_ORDER,
  weeklyNetMinutes,
  type StandardTimes,
} from "@/lib/utils/standardTimes";
import { saveStandardTimes } from "@/lib/utils/standardTimesSync";
import { validateWorkTimes } from "@/lib/validation/timeEntry";
import { formatDur } from "@/lib/utils/formatDur";
import { WeekTimesModal } from "./WeekTimesModal";

/**
 * Settings → "Jahres-Befüllung" kartı.
 * Yıl seç → "Jahr komplett befüllen" — boş çalışma günleri standart saatlerle dolar.
 * Buton, yıl tamamen dolduysa pasifleşir; reset sonrası aktif olur.
 * (PDF Monatsbericht artık /reports sayfasında.)
 */
export function AutoFillReports() {
  const qc = useQueryClient();
  const now = new Date();
  const [year, setYear]     = useState(now.getFullYear());

  const [bundesland, setBundesland] = useState("NI");
  const [yearEntries, setYearEntries] = useState<TimeEntry[]>([]);
  const [loadingYear, setLoadingYear] = useState(true);

  const [yearFilling, setYearFilling] = useState(false);
  const [yearFillResult, setYearFillResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Standardzeiten — kullanıcı ayarlanabilir
  const [std, setStd] = useState<StandardTimes>(DEFAULT_STANDARD_TIMES);
  const [stdSaved, setStdSaved] = useState(false);
  const [stdError, setStdError] = useState(false);
  useEffect(() => {
    setStd(getStandardTimes());
    const onStorage = (e: StorageEvent) => {
      if (e.key === STANDARD_TIMES_LS_KEY) setStd(getStandardTimes());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const [weekOpen, setWeekOpen] = useState(false);
  const [weekSaved, setWeekSaved] = useState(false); // Hinweis auf die Sollstunden
  function updateStd<K extends keyof StandardTimes>(key: K, value: StandardTimes[K]) {
    applyStd({ ...std, [key]: value });
  }
  function applyStd(next: StandardTimes) {
    setStd(next);
    // Gerät + Profil (geräteübergreifend, Migration 040)
    void saveStandardTimes(next).then(({ error: err }) => {
      setStdError(!!err);
      if (err) return;
      setStdSaved(true);
      setTimeout(() => setStdSaved(false), 1200);
    });
  }

  // Profil + tüm yılın entries'ini yükle (Werktage hesabı + buton pasiflik kontrolü için)
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingYear(true);
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { if (!cancelled) setLoadingYear(false); return; }
      const [{ data: prof }, { data: yearTE }] = await Promise.all([
        supabase.from("profiles").select("bundesland").eq("user_id", session.user.id).maybeSingle(),
        supabase.from("time_entries").select("*")
          .eq("user_id", session.user.id)
          .gte("date", `${year}-01-01`)
          .lte("date", `${year}-12-31`),
      ]);
      if (cancelled) return;
      if (prof?.bundesland) setBundesland(prof.bundesland as string);
      setYearEntries((yearTE ?? []) as TimeEntry[]);
      setLoadingYear(false);
    }
    void load();
    return () => { cancelled = true; };
  }, [year, yearFillResult]); // refresh after auto-fill

  // Boş çalışma günü sayısı (Feiertag + mevcut entry hariç)
  function plan() {
    const existingDates = new Set(yearEntries.map(e => e.date));
    return planYearFill({
      year, feiertage: getFeiertage(year, bundesland), week: weekFromStandard(std), skip: (d) => existingDates.has(d),
    });
  }
  function computeRemainingWorkdays(): number {
    return plan().length;
  }

  const remaining = loadingYear ? null : computeRemainingWorkdays();
  const friFree = isFreeDay(std.friStart, std.friEnd);
  const week = WEEK_ORDER.map(({ dow, label }) => ({ label, t: getDefaultForDow(dow, std) }));
  const allFree = week.every((d) => !d.t);
  const fullyFilled = remaining === 0 && !allFree;
  // Firmen-Mitarbeiter: keine Pauschal-Befüllung — die Firma braucht echte Zeiten
  const isCompanyEmployee = !!useCompanyMembership().data?.isCompanyEmployee;

  /** Tüm yılın boş çalışma günlerini standart saatlerle doldur. */
  async function handleYearFill() {
    if (remaining === 0 || yearFilling) return;
    for (const { label, t } of week) {
      const invalid = t && validateWorkTimes(t.start, t.end, t.pause);
      if (invalid) { setError(`${label}: ${invalid}`); return; }
    }
    const work = week.filter((d) => d.t).map(({ label, t }) => `${label} ${t!.start}–${t!.end} (${t!.pause} Min. Pause)`);
    const free = week.filter((d) => !d.t).map((d) => d.label);
    const confirmed = window.confirm(
      `${year}: Alle leeren Arbeitstage ausfüllen?\n\n${work.join("\n")}${free.length ? `\nFrei: ${free.join(", ")}` : ""}\n\n` +
      "Feiertage und bestehende Einträge bleiben unverändert."
    );
    if (!confirmed) return;

    setYearFilling(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { setError("Nicht angemeldet."); setYearFilling(false); return; }
      const userId = session.user.id;
      // Markierung "autofill": Firma sieht, dass diese Tage automatisch befüllt wurden (lib/utils/yearFill)
      const toInsert = plan().map((r) => ({ ...r, user_id: userId }));

      // Batch insert (300'lük gruplar)
      let inserted = 0;
      for (let i = 0; i < toInsert.length; i += 300) {
        const batch = toInsert.slice(i, i + 300);
        const { error: err } = await supabase
          .from("time_entries")
          .upsert(batch, { onConflict: "user_id,date" });
        if (err) throw new Error(dbErrorText(err, "Befüllen fehlgeschlagen — bitte erneut versuchen."));
        inserted += batch.length;
      }
      // Monats- und Jahresansichten (Dashboard, Berichte, Gehalt) sonst bis zu 60 s / aus dem
      // gespeicherten Offline-Cache noch ohne die neuen Tage
      void qc.invalidateQueries({ queryKey: ["time_entries"] });
      void qc.invalidateQueries({ queryKey: ["time_entries_range"] });
      setYearFillResult(`${inserted} Tage in ${year} ausgefüllt.`);
      setTimeout(() => setYearFillResult(null), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Befüllen");
    } finally {
      setYearFilling(false);
    }
  }

  const yearOptions = calendarYears(now.getFullYear() - 2);

  return (
    <div className="card">
      <div className="label" style={{ marginBottom: 6, fontSize: 12, display: "inline-flex", alignItems: "center" }}>
        Jahres-Befüllung
        <InfoTooltip title="Was macht dieser Knopf?">
          Trägt alle leeren Arbeitstage (ohne Feiertage) im
          ausgewählten Jahr mit deinen Standardzeiten ein.
          Bestehende Einträge werden nicht überschrieben.
          {"\n\n"}
          Sobald alle Werktage befüllt sind, wird der Knopf grün
          und deaktiviert. Nach „Daten zurücksetzen“ oder einer
          Reset-Aktion wird er wieder aktiv.
          {"\n\n"}
          PDF-Monatsberichte findest du in der App unter
          <strong> Berichte</strong> (Sidebar).
        </InfoTooltip>
      </div>
      <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 14 }}>
        Fülle ein ganzes Jahr Werktage in einem Schritt mit deinen
        Standardzeiten. PDF-Reports findest du unter{" "}
        <Link href="/reports" style={{ color: "var(--accent2)", fontWeight: 600 }}>Berichte</Link>.
      </p>

      {/* Standardzeiten config */}
      <div style={{
        background: "var(--surface2)",
        borderRadius: 10,
        padding: "12px 14px",
        marginBottom: 14,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text)" }}>
            Standardzeiten
          </span>
          {stdSaved && <span style={{ fontSize: 12, color: "var(--green)", fontWeight: 600 }}>✓ Gespeichert</span>}
        </div>
        <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5, marginBottom: 12 }}>
          Diese Zeiten werden beim <strong>Auto-Befüllen</strong> und für neue <strong>Arbeiten</strong>-Einträge im Tracker verwendet.
          {!std.days && " Tag frei? Beginn und Ende auf 00:00 stellen."}
        </p>

        {std.days ? (
          <div style={{ display: "grid", gridTemplateColumns: "32px 1fr", rowGap: 6, fontSize: 14 }}>
            {week.map(({ label, t }) => (
              <div key={label} style={{ display: "contents" }}>
                <span style={{ fontWeight: 600 }}>{label}</span>
                <span style={{ color: t ? "var(--text)" : "var(--muted)" }}>
                  {t ? `${t.start}–${t.end} · ${t.pause} Min. Pause` : "frei"}
                </span>
              </div>
            ))}
          </div>
        ) : (<>
        {/* Mo-Do block */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, color: "var(--accent2)", fontWeight: 600, marginBottom: 6 }}>Montag – Donnerstag{isFreeDay(std.monThuStart, std.monThuEnd) ? " · frei" : ""}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
            <div>
              <label className="label" htmlFor="af-monthu-start" style={{ fontSize: 12 }}>Beginn</label>
              <input id="af-monthu-start" className="input" style={{ minWidth: 0 }} type="time" value={std.monThuStart}
                onChange={e => updateStd("monThuStart", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="af-monthu-end" style={{ fontSize: 12 }}>Ende</label>
              <input id="af-monthu-end" className="input" style={{ minWidth: 0 }} type="time" value={std.monThuEnd}
                onChange={e => updateStd("monThuEnd", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="af-monthu-pause" style={{ fontSize: 12 }}>Pause (min)</label>
              <input id="af-monthu-pause" className="input" style={{ minWidth: 0 }} type="number" min={0} max={240}
                value={std.monThuPause}
                onChange={e => updateStd("monThuPause", parseInt(e.target.value, 10) || 0)} />
            </div>
          </div>
        </div>

        {/* Fr block */}
        <div>
          <div style={{ fontSize: 12, color: "var(--accent2)", fontWeight: 600, marginBottom: 6 }}>Freitag{friFree ? " · frei" : ""}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
            <div>
              <label className="label" htmlFor="af-fri-start" style={{ fontSize: 12 }}>Beginn</label>
              <input id="af-fri-start" className="input" style={{ minWidth: 0 }} type="time" value={std.friStart}
                onChange={e => updateStd("friStart", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="af-fri-end" style={{ fontSize: 12 }}>Ende</label>
              <input id="af-fri-end" className="input" style={{ minWidth: 0 }} type="time" value={std.friEnd}
                onChange={e => updateStd("friEnd", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="af-fri-pause" style={{ fontSize: 12 }}>Pause (min)</label>
              <input id="af-fri-pause" className="input" style={{ minWidth: 0 }} type="number" min={0} max={240}
                value={std.friPause}
                onChange={e => updateStd("friPause", parseInt(e.target.value, 10) || 0)} />
            </div>
          </div>
        </div>
        </>)}

        <button type="button" className="btn" onClick={() => setWeekOpen(true)}
          style={{ width: "100%", marginTop: 14, background: "var(--surface)", border: "1px solid var(--border)" }}>
          {std.days ? "Zeiten ändern" : "Jeden Tag einzeln einstellen"}
        </button>
        {stdError && (
          <p role="alert" style={{ fontSize: 12, color: "var(--red)", lineHeight: 1.5, marginTop: 10 }}>
            Die Zeiten sind nur auf diesem Gerät gespeichert. Bitte mit Internet noch einmal speichern.
          </p>
        )}
        {weekSaved && !isCompanyEmployee && (
          <p role="status" style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5, marginTop: 10 }}>
            Deine Woche hat jetzt {formatDur(weeklyNetMinutes(std))}, das sind {formatDur(monthlyTargetHoursFromStandard(std) * 60)} im Monat.
            Prüfe deine Sollstunden unter{" "}
            <Link href="/salary" style={{ color: "var(--accent2)", fontWeight: 600 }}>Gehalt</Link>, damit deine Überstunden stimmen.
          </p>
        )}
      </div>
      {weekOpen && (
        <WeekTimesModal std={std} onClose={() => setWeekOpen(false)}
          onSave={(next) => { applyStd(next); setWeekOpen(false); setWeekSaved(true); }} />
      )}

      {/* Jahr selector */}
      <div style={{ marginBottom: 14 }}>
        <label className="label" htmlFor="af-year">Jahr</label>
        <select id="af-year" className="input" value={year} onChange={e => setYear(parseInt(e.target.value, 10))} style={{ appearance: "none" }}>
          {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* Year auto-fill — nicht für Firmen-Mitarbeiter */}
      {isCompanyEmployee ? (
        <div style={{
          padding: "12px 14px", borderRadius: 10, fontSize: 12, lineHeight: 1.5, color: "var(--muted)",
          background: "var(--surface2)", border: "1px solid var(--border)",
        }}>
          Die Jahres-Befüllung ist bei Firmenkonten ausgeschaltet — deine Firma braucht deine echten Zeiten.
          Die Standardzeiten oben werden weiter für neue Einträge im Tracker vorgeschlagen.
        </div>
      ) : (
      <button
        type="button"
        onClick={() => void handleYearFill()}
        disabled={loadingYear || yearFilling || remaining === 0}
        style={{
          width: "100%",
          padding: "13px",
          background: fullyFilled
            ? "color-mix(in srgb, var(--green) 12%, transparent)"
            : "color-mix(in srgb, var(--accent) 15%, transparent)",
          border: `1px solid ${fullyFilled ? "var(--green)" : "var(--accent)"}`,
          color: fullyFilled ? "var(--green)" : "var(--accent2)",
          borderRadius: 10,
          fontFamily: "var(--font-sans), sans-serif",
          fontSize: 14,
          fontWeight: 600,
          cursor: (loadingYear || yearFilling || remaining === 0) ? "not-allowed" : "pointer",
          marginBottom: 10,
        }}
      >
        {loadingYear
          ? "Prüfe Werktage..."
          : yearFilling
            ? "Wird ausgefüllt..."
            : fullyFilled
              ? `✓ ${year} ist komplett befüllt`
              : allFree
              ? "Keine Arbeitszeiten eingetragen"
              : `${year} komplett befüllen${remaining !== null ? ` · ${remaining} Werktage offen` : ""}`}
      </button>
      )}
      {yearFillResult && (
        <div style={{
          padding: "10px 12px",
          background: "color-mix(in srgb, var(--green) 12%, transparent)",
          border: "1px solid color-mix(in srgb, var(--green) 30%, transparent)",
          color: "var(--green)", borderRadius: 6, fontSize: 12,
        }}>
          {yearFillResult}
        </div>
      )}

      {error && (
        <div style={{
          marginTop: 10, padding: "10px 12px",
          background: "color-mix(in srgb, var(--red) 12%, transparent)",
          border: "1px solid color-mix(in srgb, var(--red) 30%, transparent)",
          color: "var(--red)", borderRadius: 6, fontSize: 12,
        }}>
          {error}
        </div>
      )}
    </div>
  );
}
