"use client";

import { Icon } from "@/components/ui/Icon";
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
    minHeight:         36,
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

  // 36×36 (vorher 44 — wirkte zu groß; WCAG 2.5.8 AA verlangt ≥ 24 px)
  const arrowBtnStyle: React.CSSProperties = {
    background:     "var(--surface2)",
    border:         "1px solid var(--border)",
    color:          "var(--text)",
    width:          36,
    height:         36,
    borderRadius:   10,
    cursor:         "pointer",
    fontSize:       18,
    display:        "flex",
    alignItems:     "center",
    justifyContent: "center",
    flexShrink:     0,
    padding:        0,
  };

  return (
    <div className="page-header page-header-contained">
      <div style={{
        display:        "flex",
        justifyContent: "space-between",
        alignItems:     "center",
        gap:            12,
        flexWrap:       "wrap",
      }}>
        <h1>Zeiterfassung</h1>

        {/* Jahr + Monat in einer Zeile, rechtsbündig */}
        <div className="monthnav-controls" style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "flex-end" }}>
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

          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <button onClick={prev} aria-label="Vorheriger Monat" style={arrowBtnStyle}>‹</button>
            {/* Feste Breite: Monatsnamen sind 44–145 px breit → vorher sprangen die Pfeile beim Monatswechsel */}
            <span style={{
              fontSize:    15,
              fontWeight:  800,
              width:       140,
              flexShrink:  0,
              whiteSpace:  "nowrap",
              textAlign:   "center",
            }}>
              {MONTHS[month - 1]}
            </span>
            <button onClick={next} aria-label="Nächster Monat" style={arrowBtnStyle}>›</button>
            {/* Platz immer reserviert (nur unsichtbar im aktuellen Monat) — sonst rückte die Leiste beim Monatswechsel */}
            <button
              onClick={goToday}
              aria-label="Heute"
              title="Heute"
              aria-hidden={isCurrentMonth}
              tabIndex={isCurrentMonth ? -1 : 0}
              disabled={isCurrentMonth}
              style={{
                ...arrowBtnStyle,
                background:  "var(--surface2)",
                borderColor: "var(--accent)",
                color:       "var(--accent2)",
                visibility:  isCurrentMonth ? "hidden" : "visible",
              }}
            ><Icon name="pin" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
