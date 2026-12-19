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
  getStandardTimes,
  STANDARD_TIMES_LS_KEY,
  type StandardTimes,
} from "@/lib/utils/standardTimes";
import { saveStandardTimes } from "@/lib/utils/standardTimesSync";

/**
 * Settings → "Jahres-Befüllung" kartı.
 * Yıl seç → "Jahr komplett befüllen" — Mo-Fr boş günler standart saatlerle dolar.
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
  useEffect(() => {
    setStd(getStandardTimes());
    const onStorage = (e: StorageEvent) => {
      if (e.key === STANDARD_TIMES_LS_KEY) setStd(getStandardTimes());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  function updateStd<K extends keyof StandardTimes>(key: K, value: StandardTimes[K]) {
    const next = { ...std, [key]: value };
    setStd(next);
    void saveStandardTimes(next); // Gerät + Profil (geräteübergreifend, Migration 040)
    setStdSaved(true);
    setTimeout(() => setStdSaved(false), 1200);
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

  // Boş Mo-Fr Werktage sayısı (Feiertag + mevcut entry hariç)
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
  const fullyFilled = remaining === 0;
  // Firmen-Mitarbeiter: keine Pauschal-Befüllung — die Firma braucht echte Zeiten
  const isCompanyEmployee = !!useCompanyMembership().data?.isCompanyEmployee;

  /** Tüm yılın boş Mo-Fr günlerini standart saatlerle doldur. */
  async function handleYearFill() {
    if (fullyFilled || yearFilling) return;
    const confirmed = window.confirm(
      `${year}: alle leeren Mo-Fr-Werktage werden ausgefüllt — Mo–Do ${std.monThuStart}–${std.monThuEnd} (${std.monThuPause}min Pause), Fr ${std.friStart}–${std.friEnd} (${std.friPause}min Pause). Bestehende Einträge bleiben unverändert. Fortfahren?`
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
          Trägt alle leeren Mo–Fr-Werktage (ohne Feiertage) im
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
        </p>

        {/* Mo-Do block */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, color: "var(--accent2)", fontWeight: 600, marginBottom: 6 }}>Montag – Donnerstag</div>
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
          <div style={{ fontSize: 12, color: "var(--accent2)", fontWeight: 600, marginBottom: 6 }}>Freitag</div>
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
      </div>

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
        disabled={loadingYear || yearFilling || fullyFilled}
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
          cursor: (loadingYear || yearFilling || fullyFilled) ? "not-allowed" : "pointer",
          marginBottom: 10,
        }}
      >
        {loadingYear
          ? "Prüfe Werktage..."
          : yearFilling
            ? "Wird ausgefüllt..."
            : fullyFilled
              ? `✓ ${year} ist komplett befüllt`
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
