"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { dbErrorText } from "@/lib/supabase/errorText";
import { getFeiertage } from "@/lib/utils/feiertage";
import type { TimeEntry } from "@workly/shared";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { AUTOFILL_TAG } from "@/lib/company/monthCheck";
import { useCompanyMembership } from "@/hooks/queries/useCompanyMembership";
import { planOwnYearFill, weekFromStandard } from "@/lib/utils/yearFill";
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
  const [reload, setReload] = useState(0);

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
  const [checkSoll, setCheckSoll] = useState(false); // Zeiten geändert → Hinweis auf die Sollstunden
  function updateStd<K extends keyof StandardTimes>(key: K, value: StandardTimes[K]) {
    applyStd({ ...std, [key]: value });
  }
  function applyStd(next: StandardTimes) {
    setStd(next);
    setCheckSoll(true);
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
  }, [year, reload]); // refresh after auto-fill / löschen

  // Leere Tage + automatisch gefüllte Tage, die nicht mehr zu den Standardzeiten passen
  function plan(entries: TimeEntry[]) {
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return planOwnYearFill({ year, feiertage: getFeiertage(year, bundesland), week: weekFromStandard(std), entries, today });
  }
  const open = loadingYear ? null : plan(yearEntries);
  const remaining = open && open.fresh.length;
  const outdated = open ? open.changed.length + open.off.length : 0;
  const friFree = isFreeDay(std.friStart, std.friEnd);
  const week = WEEK_ORDER.map(({ dow, label }) => ({ label, t: getDefaultForDow(dow, std) }));
  const allFree = week.every((d) => !d.t);
  const fullyFilled = remaining === 0 && outdated === 0 && !allFree;
  // Firmen-Mitarbeiter: keine Pauschal-Befüllung — die Firma braucht echte Zeiten
  const membership = useCompanyMembership().data;
  const isCompanyEmployee = !!membership?.isCompanyEmployee;
  // Löschen nur ohne Firma (die Route sperrt es ebenfalls)
  const autoFilled = membership?.hasCompany === false
    ? yearEntries.filter((e) => (e.tags ?? []).includes(AUTOFILL_TAG)).length : 0;
  const [removing, setRemoving] = useState(false);

  /** Karte, Monats- und Jahresansichten (Dashboard, Berichte, Gehalt) neu laden — auch nach einem Teilfehler,
   *  sonst zeigen sie bis zu 60 s / aus dem Offline-Cache den alten Stand. */
  function refreshEntries() {
    void qc.invalidateQueries({ queryKey: ["time_entries"] });
    void qc.invalidateQueries({ queryKey: ["time_entries_range"] });
    setReload((n) => n + 1);
  }

  /** Automatisch gefüllte Tage des Jahres löschen; selbst eingetragene oder geänderte bleiben. */
  async function handleRemove() {
    if (removing || !window.confirm(
      `${autoFilled} automatisch gefüllte Tage in ${year} löschen?\n\n` +
      (year <= now.getFullYear() ? "Auch vergangene Tage werden gelöscht. " : "") +
      "Selbst eingetragene oder geänderte Tage bleiben erhalten. Das lässt sich nicht rückgängig machen."
    )) return;
    setRemoving(true);
    setError(null);
    try {
      const res = await fetch(`/api/account/year-fill?year=${year}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({})) as { error?: string; removed?: number; kept?: number };
      if (!res.ok) { setError(json.error ?? "Löschen fehlgeschlagen. Bitte erneut versuchen."); return; }
      const removed = json.removed ?? 0;
      const kept = json.kept ?? 0;
      setYearFillResult(`${removed} Tage in ${year} gelöscht.${kept > 0 ? ` ${kept} Tage aus einer früheren Firma sind geschützt.` : ""}`);
      setTimeout(() => setYearFillResult(null), 4000);
    } catch {
      setError("Netzwerkfehler — bitte erneut versuchen.");
    } finally {
      setRemoving(false);
      refreshEntries();
    }
  }

  /** Tüm yılın boş çalışma günlerini standart saatlerle doldur. */
  async function handleYearFill() {
    if (allFree || (remaining === 0 && outdated === 0) || yearFilling) return;
    for (const { label, t } of week) {
      const invalid = t && validateWorkTimes(t.start, t.end, t.pause);
      if (invalid) { setError(`${label}: ${invalid}`); return; }
    }
    const work = week.filter((d) => d.t).map(({ label, t }) => `${label} ${t!.start}–${t!.end} (${t!.pause} Min. Pause)`);
    const free = week.filter((d) => !d.t).map((d) => d.label);
    const confirmed = window.confirm(
      `${year}: ${remaining ? "Alle leeren Arbeitstage ausfüllen" : "Gefüllte Tage anpassen"}?\n\n${work.join("\n")}${free.length ? `\nFrei: ${free.join(", ")}` : ""}\n\n` +
      (open?.changed.length ? `${open.changed.length} automatisch gefüllte Tage bekommen die neuen Zeiten.\n` : "") +
      (open?.off.length ? `${open.off.length} automatisch gefüllte Tage an freien Wochentagen werden gelöscht.\n` : "") +
      "Feiertage und selbst eingetragene Tage bleiben unverändert."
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
      // Frisch lesen: inzwischen selbst geänderte Tage nicht überschreiben
      const { data: current, error: readErr } = await supabase.from("time_entries").select("*")
        .eq("user_id", userId).gte("date", `${year}-01-01`).lte("date", `${year}-12-31`);
      if (readErr) throw new Error(dbErrorText(readErr, "Befüllen fehlgeschlagen — bitte erneut versuchen."));
      const { fresh, changed, off } = plan((current ?? []) as TimeEntry[]);

      // Neue Tage: ignoreDuplicates — ein gerade auf einem anderen Gerät eingetragener Tag gewinnt
      for (const [rows, ignoreDuplicates] of [[fresh, true], [changed, false]] as const) {
        if (!rows.length) continue;
        const { error: err } = await supabase
          .from("time_entries")
          .upsert(rows.map((r) => ({ ...r, user_id: userId })), { onConflict: "user_id,date", ignoreDuplicates });
        if (err) throw new Error(dbErrorText(err, "Befüllen fehlgeschlagen — bitte erneut versuchen."));
      }
      if (off.length) {
        const { error: err } = await supabase.from("time_entries").delete()
          .eq("user_id", userId).in("date", off).contains("tags", [AUTOFILL_TAG]);
        if (err) throw new Error(dbErrorText(err, "Befüllen fehlgeschlagen — bitte erneut versuchen."));
      }
      setYearFillResult([
        fresh.length || !(changed.length + off.length) ? `${fresh.length} Tage in ${year} ausgefüllt.` : "",
        changed.length ? `${changed.length} Tage angepasst.` : "",
        off.length ? `${off.length} freie Tage gelöscht.` : "",
      ].filter(Boolean).join(" "));
      setTimeout(() => setYearFillResult(null), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Befüllen");
    } finally {
      setYearFilling(false);
      refreshEntries();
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
          Selbst eingetragene Tage bleiben. Hast du die Zeiten geändert,
          passt der Knopf automatisch gefüllte Tage ab heute an.
          {"\n\n"}
          Sobald alle Werktage befüllt sind, wird der Knopf grün
          und deaktiviert. Ohne Firma kannst du die automatisch
          gefüllten Tage mit dem roten Knopf wieder löschen.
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
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8 }}>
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
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8 }}>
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
        {checkSoll && !isCompanyEmployee && (
          <p role="status" style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5, marginTop: 12 }}>
            Deine Woche hat {formatDur(weeklyNetMinutes(std))}, das sind {formatDur(monthlyTargetHoursFromStandard(std) * 60)} im Monat.
            Sind das deine Vertragsstunden, trage sie im{" "}
            <Link href="/salary" style={{ color: "var(--accent2)", fontWeight: 600 }}>Gehalt</Link> als Sollstunden ein.
            Nimmst du freie Tage über Überstunden oder Urlaub, lass die Sollstunden unverändert.
          </p>
        )}
      </div>
      {weekOpen && (
        <WeekTimesModal std={std} onClose={() => setWeekOpen(false)}
          onSave={(next) => { applyStd(next); setWeekOpen(false); }} />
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
        disabled={!membership || loadingYear || yearFilling || removing || allFree || fullyFilled}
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
          cursor: (!membership || loadingYear || yearFilling || allFree || fullyFilled) ? "not-allowed" : "pointer",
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
              : remaining === 0
              ? `${year} an neue Zeiten anpassen · ${outdated} Tage`
              : `${year} komplett befüllen${remaining !== null ? ` · ${remaining} Werktage offen` : ""}`}
      </button>
      )}
      {autoFilled > 0 && !loadingYear && (
        <button type="button" onClick={() => void handleRemove()} disabled={removing || yearFilling}
          style={{
            width: "100%", padding: 12, marginBottom: 10, background: "transparent", borderRadius: 10, cursor: "pointer",
            border: "1px solid color-mix(in srgb, var(--red) 40%, transparent)", color: "var(--red)",
            fontFamily: "var(--font-sans), sans-serif", fontSize: 14, fontWeight: 600,
          }}>
          {removing ? "Wird gelöscht..." : `Automatisch gefüllte Tage in ${year} löschen`}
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
