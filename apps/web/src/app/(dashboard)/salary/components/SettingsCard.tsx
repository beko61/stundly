"use client";

import { useState } from "react";
import type { SalarySettings } from "@workly/shared";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { MINDESTLOHN_CURRENT, formatMindestlohn } from "@/lib/mindestlohn";

const MONTHS = [
  "Januar","Februar","März","April","Mai","Juni",
  "Juli","August","September","Oktober","November","Dezember",
];

const INPUT_ROWS: { key: keyof SalarySettings; label: string; tipTitle: string; tipBody: string }[] = [
  {
    key: "hourly_rate", label: "Stundenlohn (€)",
    tipTitle: "Stundenlohn",
    tipBody: "Dein Brutto-Stundenlohn. Grundlage für alle Berechnungen — Grundgehalt, Überstunden und Bonusbeträge.\n\nStandard für Handwerk: 15 €/h.\nGesetzlicher Mindestlohn 2026: 13,90 €/h.",
  },
  {
    key: "monthly_target_hours", label: "Sollstunden/Monat",
    tipTitle: "Sollstunden / Monat",
    tipBody: "Deine vertragliche Monatsarbeitszeit.\n\nVerwendung:\n• Lohnberechnung (Festgehalt = Sollstunden × Stundenlohn)\n• Tracker-Differenz (Über-/Unterstunden)\n\nTypisch 160-174h für Vollzeit.",
  },
  {
    key: "overtime_rate_multiplier", label: "Überstunden ×",
    tipTitle: "Überstunden-Multiplikator",
    tipBody: "Aufschlag für Stunden über deiner Sollzeit.\n\n• 1,00 = kein Extra (Überstunden wie normale Stunden)\n• 1,25 = 25 % Aufschlag (üblich)\n• 1,50 = 50 % Aufschlag (Wochenende/Nacht)",
  },
  {
    key: "night_shift_bonus", label: "Nachtzuschlag €/h",
    tipTitle: "Nachtzuschlag",
    tipBody: "Zusätzlicher Bonus pro Stunde für als 'Nachtschicht' markierte Einträge.\n\nWird auf den Stundenlohn aufgeschlagen, NICHT mit dem Überstundensatz multipliziert.",
  },
  {
    key: "notdienst_bonus", label: "Notdienst €/Tag",
    tipTitle: "Notdienst-Bonus",
    tipBody: "Pauschal pro Einsatz (unabhängig von der Dauer).\n\nAuszahlungs-Zeitpunkt:\nNotdienst aus Vormonat wird im aktuellen Monat ausgezahlt. Beispiel: Januar-Notdienst → Februar-Brutto.",
  },
  {
    key: "urlaub_anspruch", label: "Urlaubsanspruch / Jahr",
    tipTitle: "Urlaubsanspruch",
    tipBody: "Deine jährlichen Urlaubstage laut Vertrag.\n\n• 24 Tage = BUrlG-Minimum (6-Tage-Woche)\n• 20 Tage = BUrlG-Minimum (5-Tage-Woche)\n• 30 Tage = übliche Regelung im Handwerk\n\nWird im Tracker für 'Urlaub übrig' verwendet.",
  },
];

type Props = {
  settings:        SalarySettings;
  onChange:        (updater: (s: SalarySettings) => SalarySettings) => void;
  loading:         boolean;
  /** Einstellungen des Jahres geladen — vorher keine Standardwerte (15 €/h) anzeigen */
  ready?:          boolean;
  settingsSaved:   boolean;
  month:           number;
  entriesCount:    number;
  totalGross:      number;
  netto:           number;
  fmtEur:          (n: number) => string;
  whatIfNettoDelta: number;
  /** Basic-Tarif: nur Brutto, keine Netto-Angaben (Lohn im Detail = Plus) */
  simple?:         boolean;
  /** Von der Firma im Vertrag festgelegte Felder — nur Anzeige (Migration 033) */
  locked?:         Partial<Record<"monthly_target_hours" | "urlaub_anspruch" | "employment_start_date" | "notdienst_bonus", boolean>>;
  /** Überstunden-Übertrag: angezeigtes Jahr + automatischer Vorschlag (Saldo des Vorjahres, Stunden) */
  overtimeCarry?:  { year: number; autoHours: number };
};

const lockedStyle = { opacity: 0.75, cursor: "not-allowed" } as const;

function LockNote() {
  return <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>Von deiner Firma festgelegt</div>;
}

export function SettingsCard({
  settings, onChange, loading, ready = true, settingsSaved, month,
  entriesCount, totalGross, netto, fmtEur, whatIfNettoDelta, locked = {}, simple = false, overtimeCarry,
}: Props) {
  // Überstunden-Übertrag während des Tippens: "-" allein ist noch keine Zahl. Früher wurde daraus sofort 0,
  // das Minus verschwand und aus "-25" wurden 25 Plusstunden.
  const [carryDraft, setCarryDraft] = useState<string | null>(null);

  return (
    <>
      {/* ── Settings ── */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span className="label">Einstellungen</span>
          {settingsSaved && <span style={{ fontSize: 12, color: "var(--green)", fontWeight: 600 }}>✓ Gespeichert</span>}
        </div>

        {/* Monats-Vorschau — Settings değişince anında güncellenir. Immer sichtbar (auch beim Laden),
            sonst schob sie beim Erscheinen alle Felder ~54px nach unten (CLS, Denetim 16.12 #18). */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          gap: 10, marginBottom: 14,
          padding: "10px 14px",
          background: "color-mix(in srgb, var(--accent2) 8%, transparent)",
          border: "1px solid color-mix(in srgb, var(--accent2) 25%, transparent)",
          borderRadius: 10,
          fontFamily: "var(--font-sans),sans-serif",
          fontSize: 12,
        }}>
          <span style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--font-sans),sans-serif", fontWeight: 600 }}>
            {MONTHS[month-1]} bisher
          </span>
          {loading ? (
            <span style={{ color: "var(--muted)" }}>…</span>
          ) : entriesCount === 0 ? (
            <span style={{ color: "var(--muted)" }}>Noch keine Einträge</span>
          ) : (<>
            <span style={{ color: "var(--green)" }}>{fmtEur(totalGross)} <span style={{ fontSize: 12, color: "var(--muted)" }}>Brutto</span></span>
            {!simple && <>
              <span style={{ color: "var(--muted)" }}>→</span>
              <span style={{ color: "var(--accent2)" }}>{fmtEur(netto)} <span style={{ fontSize: 12, color: "var(--muted)" }}>Netto</span></span>
            </>}
          </>)}
        </div>
        <div className="settings-grid-3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {INPUT_ROWS.map(({ key, label, tipTitle, tipBody }) => {
            const isHourly = key === "hourly_rate";
            const rate = settings.hourly_rate ?? 0;
            const belowMindestlohn = isHourly && rate > 0 && rate < MINDESTLOHN_CURRENT;
            const isLocked = (key === "monthly_target_hours" || key === "urlaub_anspruch" || key === "notdienst_bonus") && !!locked[key];
            return (
              <div key={key}>
                <label htmlFor={`salary-${key}`} className="label" style={{ display: "inline-flex", alignItems: "center" }}>
                  {label}
                  <InfoTooltip title={tipTitle}>{tipBody}</InfoTooltip>
                </label>
                <input id={`salary-${key}`}
                  className="input" type="number" step="0.01"
                  value={ready ? settings[key] as number : ""}
                  readOnly={isLocked || !ready}
                  aria-readonly={isLocked || undefined}
                  onChange={(e) => { if (!isLocked) onChange(s => ({ ...s, [key]: parseFloat(e.target.value) || 0 })); }}
                  style={isLocked ? lockedStyle : isHourly && belowMindestlohn ? { borderColor: "var(--red)" } : undefined}
                />
                {isLocked && <LockNote />}
                {ready && key === "overtime_rate_multiplier" && Number(settings[key]) < 1 && (
                  <div role="alert" style={{ fontSize: 12, marginTop: 4, lineHeight: 1.5, color: "var(--red)" }}>
                    Mindestens 1,00. Für 25 % Aufschlag 1,25 eintragen. Bis dahin rechnen wir ohne Aufschlag.
                  </div>
                )}
                {isHourly && (
                  <div style={{ fontSize: 12, marginTop: 4, lineHeight: 1.5 }}>
                    <div style={{ color: belowMindestlohn ? "var(--red)" : "var(--muted)" }}>
                      {belowMindestlohn ? (
                        <>Unter dem gesetzlichen Mindestlohn ({formatMindestlohn()}/h) — bitte prüfen.</>
                      ) : (
                        <>Gesetzlicher Mindestlohn {new Date().getFullYear()}: <strong style={{ color: "var(--text)" }}>{formatMindestlohn()}/h</strong></>
                      )}
                    </div>
                    {!simple && entriesCount > 0 && whatIfNettoDelta > 0 && (
                      <div style={{ color: "var(--green)", marginTop: 2 }}>
                        <strong>+1 €/h</strong> ≈ +{fmtEur(whatIfNettoDelta)} / Monat Netto
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Beschäftigung & Urlaub (BUrlG) ── */}
      <div className="card">
        <div className="label" style={{ marginBottom: 12 }}>Beschäftigung & Urlaub</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
          <div>
            <label htmlFor="salary-start" className="label" style={{ display: "inline-flex", alignItems: "center" }}>
              Beschäftigt seit
              <InfoTooltip title="§5 BUrlG Zwölftelung">
                Datum, an dem dein Arbeitsverhältnis begonnen hat.{"\n\n"}
                Wenn im laufenden Jahr, wird der Urlaubsanspruch anteilig
                gekürzt (1/12 pro fehlendem Kalendermonat).{"\n\n"}
                Nach 6 Monaten Wartezeit (§4 BUrlG) besteht der volle Anspruch.
              </InfoTooltip>
            </label>
            <input id="salary-start"
              className="input" type="date"
              value={settings.employment_start_date ?? ""}
              readOnly={!!locked.employment_start_date}
              aria-readonly={locked.employment_start_date || undefined}
              onChange={(e) => { if (!locked.employment_start_date) onChange(s => ({ ...s, employment_start_date: e.target.value || null })); }}
              style={locked.employment_start_date ? lockedStyle : undefined}
            />
            {locked.employment_start_date && <LockNote />}
          </div>
          <div>
            <label htmlFor="salary-end" className="label" style={{ display: "inline-flex", alignItems: "center" }}>
              Beschäftigt bis (optional)
              <InfoTooltip title="Beschäftigungsende">
                Datum, an dem dein Arbeitsverhältnis endet (letzter Arbeitstag).
                Nur ausfüllen wenn befristet oder Kündigung ausgesprochen.
                Leer = weiterhin aktiv.
              </InfoTooltip>
            </label>
            <input id="salary-end"
              className="input" type="date"
              value={settings.employment_end_date ?? ""}
              onChange={(e) => onChange(s => ({ ...s, employment_end_date: e.target.value || null }))}
            />
          </div>
          <div>
            <label htmlFor="salary-urlaub-carry" className="label" style={{ display: "inline-flex", alignItems: "center" }}>
              Übertrag Vorjahr (Tage)
              <InfoTooltip title="§7 III BUrlG Übertrag">
                Übertragene Urlaubstage aus dem Vorjahr, die noch nicht
                genommen wurden.{"\n\n"}
                Diese Tage verfallen am 31.03. des laufenden Jahres, wenn
                sie bis dahin nicht genommen wurden (§7 III S. 2 BUrlG).{"\n\n"}
                Übertragung ist nur bei dringenden betrieblichen oder
                persönlichen Gründen zulässig — Abstimmung mit AG.
              </InfoTooltip>
            </label>
            <input id="salary-urlaub-carry"
              className="input" type="number" step="0.5" min={0} max={60}
              value={settings.urlaub_carry_over ?? 0}
              onChange={(e) => onChange(s => ({ ...s, urlaub_carry_over: parseFloat(e.target.value) || 0 }))}
            />
          </div>
          {/* Überstunden-Übertrag (Migration 044) — leer = automatisch aus dem Vorjahr, korrigierbar */}
          {overtimeCarry && (
            <div>
              <label className="label" htmlFor="ot-carry" style={{ display: "inline-flex", alignItems: "center" }}>
                Überstunden aus {overtimeCarry.year - 1} (Std.)
                <InfoTooltip title="Überstunden-Übertrag">
                  Dein Überstunden-Saldo vom Ende des Vorjahres wird automatisch ins
                  neue Jahr übernommen.{"\n\n"}
                  Hat deine Firma einen Teil ausgezahlt oder gilt eine andere Regel
                  (Arbeitszeitkonto, Vertrag), trag hier den richtigen Wert ein.
                  Minusstunden mit „-“.
                </InfoTooltip>
              </label>
              <input
                id="ot-carry" className="input" type="number" step="0.25"
                value={carryDraft ?? settings.ueberstunden_uebertrag ?? overtimeCarry.autoHours}
                placeholder={String(settings.ueberstunden_uebertrag ?? overtimeCarry.autoHours)}
                // Automatischer Wert oder 0: leer beginnen — hinter der 0 getippt wäre "0-25" keine Zahl
                onFocus={() => { if (!settings.ueberstunden_uebertrag) setCarryDraft(""); }}
                onChange={(e) => {
                  setCarryDraft(e.target.value);
                  const v = parseFloat(e.target.value.replace(",", "."));
                  onChange(s => ({ ...s, ueberstunden_uebertrag: Number.isFinite(v) ? v : null })); // leer = automatisch
                }}
                onBlur={() => setCarryDraft(null)}
              />
              {settings.ueberstunden_uebertrag == null ? (
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>automatisch aus {overtimeCarry.year - 1}</div>
              ) : (
                <button type="button" onClick={() => { setCarryDraft(null); onChange(s => ({ ...s, ueberstunden_uebertrag: null })); }}
                  style={{ marginTop: 4, padding: 0, background: "none", border: "none", color: "var(--accent2)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  ↺ automatisch ({overtimeCarry.autoHours.toLocaleString("de-DE")} Std.)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
