"use client";

import type React from "react";
import { useTrackerStore } from "@/store/trackerStore";
import { calendarYears } from "@/lib/utils/years";

const MONTHS = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const YEARS  = calendarYears();

export function MonthNav() {
  const { year, month, setMonth } = useTrackerStore();
  const now = new Date();
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;

  function prev() {
    if (month === 1) setMonth(year - 1, 12);
    else setMonth(year, month - 1);
  }

  function next() {
    if (month === 12) setMonth(year + 1, 1);
    else setMonth(year, month + 1);
  }

  function goToday() {
    const t = new Date();
    setMonth(t.getFullYear(), t.getMonth() + 1);
    setTimeout(() => {
      const el = document.getElementById("today-entry");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 300);
  }

  // Gleiche Optik wie die Pfeil-Buttons (vorher knallig gefüllt → wirkte wie Haupt-Aktion)
  const yearSelectStyle: React.CSSProperties = {
    background:        "var(--surface2)",
    border:            "1px solid var(--border)",
    color:             "var(--text)",
    padding:           "8px 26px 8px 12px",
    borderRadius:      10,
    minHeight:         44,
    cursor:            "pointer",
    fontFamily:        "var(--font-sans),sans-serif",
    fontSize:          14,
    fontWeight:        500,
    appearance:        "none",
    WebkitAppearance:  "none",
    MozAppearance:     "none",
    backgroundImage:   "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23888' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E\")",
    backgroundRepeat:  "no-repeat",
    backgroundPosition:"right 8px center",
    backgroundSize:    "10px",
  };

  return (
    <div className="page-header page-header-contained page-header-sticky">
      <div style={{
        display:        "flex",
        justifyContent: "space-between",
        alignItems:     "center",
        gap:            12,
        flexWrap:       "wrap",
      }}>
        <h1>Zeiterfassung</h1>

        {/* Steht neben dem Titel, damit nichts springt, wenn der Knopf im aktuellen Monat fehlt */}
        {!isCurrentMonth && (
          <button type="button" onClick={goToday} className="btn btn-secondary" style={{ padding: "6px 14px", minHeight: 44, marginLeft: "auto" }}>
            Heute
          </button>
        )}

        {/* Jahr + Monat in einer Zeile, rechtsbündig */}
        <div className="monthnav-controls" style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "flex-end" }}>
          <select
            value={year}
            onChange={(e) => setMonth(Number(e.target.value), month)}
            aria-label="Jahr auswählen"
            style={yearSelectStyle}
          >
            {YEARS.map((y) => (
              <option key={y} value={y} style={{ background: "var(--surface)", color: "var(--text)" }}>{y}</option>
            ))}
          </select>

          <div className="month-switch">
            {/* 44px Tippfläche: Rahmen des Felds (1px) sonst abgezogen → 42px (Audit 16.12.2026) */}
            <button type="button" onClick={prev} aria-label="Vorheriger Monat" style={{ height: 44, margin: "-1px 0" }}>‹</button>
            <span>{MONTHS[month - 1]}</span>
            <button type="button" onClick={next} aria-label="Nächster Monat" style={{ height: 44, margin: "-1px 0" }}>›</button>
          </div>
        </div>
      </div>
    </div>
  );
}
