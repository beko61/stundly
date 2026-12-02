"use client";

import { Icon } from "@/components/ui/Icon";
import { YearPicker } from "@/components/ui/YearPicker";

const MONTHS = [
  "Januar","Februar","März","April","Mai","Juni",
  "Juli","August","September","Oktober","November","Dezember",
];

type Props = {
  year: number;
  month: number;
  moneyHidden: boolean;
  onYearChange: (y: number) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onTogglePrivacy: () => void;
};

export function SalaryHeader({
  year, month, moneyHidden,
  onYearChange, onPrevMonth, onNextMonth, onTogglePrivacy,
}: Props) {
  return (
    <div className="page-header">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 8, flexWrap: "wrap" }}>
        {/* „Gehalt“ wie der Tab unten — „Gehaltsübersicht“ (≈ 284 px) + + Jahr passte auf dem Handy nicht in eine Zeile */}
        <h1 style={{ fontSize: 22, fontWeight: 600 }}>Gehalt</h1>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            type="button"
            onClick={onTogglePrivacy}
            title={moneyHidden ? "Beträge anzeigen" : "Beträge verbergen"}
            aria-label={moneyHidden ? "Beträge anzeigen" : "Beträge verbergen"}
            style={{
              background: moneyHidden ? "color-mix(in srgb, var(--blue) 14%, transparent)" : "var(--surface2)",
              border: `1px solid ${moneyHidden ? "color-mix(in srgb, var(--blue) 35%, transparent)" : "var(--border)"}`,
              color: moneyHidden ? "var(--blue)" : "var(--muted)",
              width: 36, height: 30, borderRadius: 6, cursor: "pointer",
              fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <Icon name={moneyHidden ? "lock" : "eye"} />
          </button>
          <YearPicker value={year} onChange={onYearChange} />
        </div>
      </div>
      <div className="month-switch">
        <button type="button" onClick={onPrevMonth} aria-label="Vorheriger Monat">‹</button>
        <span aria-live="polite">{MONTHS[month - 1]}</span>
        <button type="button" onClick={onNextMonth} aria-label="Nächster Monat">›</button>
      </div>
    </div>
  );
}
