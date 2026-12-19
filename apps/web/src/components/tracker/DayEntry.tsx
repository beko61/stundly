"use client";

import { Icon } from "@/components/ui/Icon";
import React, { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { TimeEntry, DayType } from "@workly/shared";
import { calculateWorkDuration, DAY_TYPES } from "@workly/shared";
import { formatDur, formatDayMonth } from "@/lib/utils/formatDur";
import { TimeEntryModal } from "./TimeEntryModal";
import { NotdienstModal, type NotdienstEntry } from "./NotdienstModal";
import { createClient } from "@/lib/supabase/client";
import { dbErrorText } from "@/lib/supabase/errorText";
import { cachedUserId, isNetworkError, isOffline } from "@/lib/offline/network";
import { hasPending } from "@/lib/offline/outbox";
import { offlineSaveNotdienst } from "@/lib/offline/notdienst";
import { notdienstOtherMonthHint } from "@/lib/utils/weekMonth";

const WEEKDAYS = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];

/**
 * Sollstunden für bezahlte Abwesenheit (Urlaub/Krank/Feiertag) in Minuten.
 * Mo-Fr immer 8h flat, Sa/So 0. (Arbeiten-Defaults sind separat — siehe lib/utils/standardTimes.)
 */
function getDayStdMins(dateStr: string): number {
  const dow = new Date(dateStr).getDay();
  if (dow === 0 || dow === 6) return 0;
  return 8 * 60;
}

/** Anzeige-Zeitstempel für Urlaub/Krank/Feiertag (in DB sind die echten Zeiten NULL). */
const STANDARD_TIMES = { start: "08:00", end: "17:00", pauseMin: 60 };

/** Status-Typen, die mit Sollstunden gerechnet werden (ohne echte Zeitstempel) */
const PAID_ABSENCE: DayType[] = [DAY_TYPES.URLAUB, DAY_TYPES.KRANK, DAY_TYPES.FEIERTAG];

const STATUS_COLOR: Record<DayType, string> = {
  arbeiten:"var(--green)", urlaub:"var(--blue)", krank:"var(--red)",
  notdienst:"var(--orange)", feiertag:"var(--yellow)", frei:"var(--muted)",
};
const STATUS_ICON: Record<DayType, string> = {
  arbeiten:"✓", urlaub:"sun", krank:"medical", notdienst:"siren", feiertag:"flag", frei:"—",
};

/** DB liefert Zeiten teils als "07:45:00" — Anzeige immer HH:MM. */
function hhmm(t: string | null | undefined): string {
  return t ? t.slice(0, 5) : "-";
}

/**
 * Notiz/Kunde unter den Zeit-Chips — max. 2 Zeilen, bläht die Tageszeile nicht auf.
 * Icon in eigener Spalte, damit Folgezeilen bündig unter dem Text stehen.
 */
function NoteLine({ icon, text }: { icon: string; text: string }) {
  return (
    <div style={{
      display:"flex", gap:6, marginTop:6, fontSize:12, lineHeight:1.4,
      color:"color-mix(in srgb, var(--text) 65%, transparent)",
    }}>
      <span aria-hidden="true" style={{ flexShrink:0 }}><Icon name={icon} /></span>
      <div style={{
        minWidth:0, whiteSpace:"pre-line", overflowWrap:"anywhere",
        display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden",
      }}>
        {text}
      </div>
    </div>
  );
}

interface Props {
  date:       string;
  entry?:     TimeEntry | null;
  /** Vortag-Eintrag für §5 ArbZG Ruhezeit-Check im Modal. */
  previousEntry?: TimeEntry | null;
  isToday?:   boolean;
  dayOfWeek:  number;
  feiertag?:  string | undefined; // holiday name if applicable
  /** Notdienst-Einträge dieses Tages — vom Tracker einmal pro Monat geladen (React Query). */
  ndEntries:  NotdienstEntry[];
  /** Firmen-Mitarbeiter: Bezahlt-Status setzt die Firma — hier nur Anzeige */
  paidByCompany?: boolean;
  /** Monat von der Firma freigegeben → Tageseintrag nur lesen */
  locked?: boolean;
  /** Notdienst-Monat (Wochen-Sonntag) freigegeben → Notdienste nur lesen */
  ndLocked?: boolean;
  /** Firma hat diesen Tag korrigiert */
  corrected?: boolean;
  /** Tag liegt in einer Rufbereitschafts-Woche des Mitarbeiters (Notdienst-Zentrale) */
  rufbereitschaft?: boolean;
  onCreate: (e: Omit<TimeEntry,"id"|"user_id"|"created_at"|"updated_at"|"synced_at">) => Promise<{error:string|null}|undefined>;
  onUpdate:   (id:string, patch:Partial<TimeEntry>) => Promise<{error:string|null}>;
  onDelete:   (id:string) => Promise<void>;
}

export function DayEntry({ date, entry, previousEntry, isToday, dayOfWeek, feiertag, ndEntries, paidByCompany = false, locked = false, ndLocked = false, corrected = false, rufbereitschaft = false, onCreate, onUpdate, onDelete }: Props) {
  const [modalOpen, setModalOpen]   = useState(false);
  const [ndModal, setNdModal]       = useState<"new" | NotdienstEntry | null>(null);
  const [ndBusy, setNdBusy]         = useState<string | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  // Nach dem Notdienst-Fenster zurück zu diesem Tag: auf dem iPhone verschiebt die Tastatur die
  // Seite, und neue Einträge oben (Wochenübersicht) schieben die Liste — sonst landet man woanders.
  function closeNd() {
    setNdModal(null);
    rowRef.current?.scrollIntoView({ block: "center" });
  }
  const qc = useQueryClient();
  // Früher lud jede Tageszeile ihre Notdienste selbst (~30 Requests, nach dem Scroll-zu-heute
  // → Zeilen wuchsen nachträglich und schoben "heute" aus dem Bild). Jetzt: Monats-Query im
  // Tracker, hier nur invalidieren.
  // Offline gespeichert (_pending): Cache ist schon aktuell — ein Refetch würde ihn überschreiben.
  const refreshNd = (saved?: unknown) => {
    if ((saved as { _pending?: boolean } | undefined)?._pending) return;
    void qc.invalidateQueries({ queryKey: ["notdienst_entries"] });
  };
  const isPendingRow = (row: unknown) => !!(row as { _pending?: boolean } | null)?._pending;

  const dayNum    = parseInt(date.split("-")[2] ?? "0", 10);
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  const workDuration = entry?.start_time && entry?.end_time
    ? calculateWorkDuration(entry.start_time, entry.end_time, entry.break_minutes)
    : null;

  // Saat değeri:
  //  - Arbeiten / echte Zeitstempel → tatsächlich gearbeitete Std
  //  - Urlaub / Krank / Feiertag (entry mit NULL Zeiten) → 8h Sollstunden (Mo-Fr)
  //  - Auto-Feiertag (entry yok, feiertag prop var, örn. Neujahr) → 8h Sollstunden
  //  - Andere → null
  const isPaidAbsence    = !!entry && PAID_ABSENCE.includes(entry.day_type);
  const isAutoHoliday    = !entry && !!feiertag;        // örn. 01.01 Neujahr DB'de yokken
  const showSollstunden  = isPaidAbsence || isAutoHoliday;

  const netHours = workDuration
    ? formatDur(workDuration.net_minutes)
    : showSollstunden
      ? formatDur(getDayStdMins(date))
      : null;
  const netColor = entry
    ? STATUS_COLOR[entry.day_type]
    : isAutoHoliday ? "var(--yellow)" : "var(--text)";

  const isFeiertag = !!feiertag && !entry;
  const borderStyle: React.CSSProperties = entry
    ? entry.day_type !== DAY_TYPES.ARBEITEN
      ? { borderColor: STATUS_COLOR[entry.day_type] }
      : isToday ? { borderColor: "var(--cta)" } : {}
    : isFeiertag
      ? { borderColor: "var(--yellow)" }
      : isToday ? { borderColor: "var(--cta)" } : {};

  return (
    <>
      <div ref={rowRef} className="day-entry" style={{
        // Leeres Wochenende: zurückgenommen über die Fläche, nicht über Deckkraft — Text bleibt ≥ 4,5:1 (Audit 16.12.2026)
        ...(isWeekend && !entry && ndEntries.length===0 && !rufbereitschaft ? { background: "var(--bg)" } : {}), ...borderStyle,
        // Rufbereitschafts-Woche: Streifen links bleibt, Zeile selbst nicht getönt (Nutzerwunsch 11.12.2026)
        ...(rufbereitschaft ? { boxShadow: "inset 4px 0 0 var(--orange)" } : {}),
      }}>
        {/* Main row */}
        {/* Mit Tastatur erreichbar (Enter/Leertaste); Fokus kehrt nach dem Fenster hierher zurück (useModalA11y) */}
        <div style={{ display:"flex", alignItems:"center", padding:"12px 14px", gap:12, cursor: locked ? "default" : "pointer",
            outlineOffset:-3 /* Fokusrahmen innen — .day-entry schneidet (overflow:hidden) außen ab */ }}
          title={locked ? "Monat von deiner Firma freigegeben — Änderungen nur durch die Firma" : undefined}
          role={locked ? undefined : "button"}
          tabIndex={locked ? undefined : 0}
          onClick={() => { if (!locked) setModalOpen(true); }}
          onKeyDown={e => {
            if (locked || e.target !== e.currentTarget) return; // Enter auf "×" nicht weiterreichen
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setModalOpen(true); }
          }}>
          {/* Tageszahl und Wochentag gleich groß (Nutzerwunsch 11.11.2026) */}
          <div style={{ fontFamily:"var(--font-sans),sans-serif", fontSize:16, fontWeight:600, lineHeight:"22px",
            color: isToday?"var(--accent2)":"var(--muted)", width:24, textAlign:"center", flexShrink:0, alignSelf:"flex-start",
            // Rufbereitschafts-Woche: nur die Tageszahl orange hinterlegt (Nutzerwunsch 11.12.2026, statt ganzer Zeile)
            ...(rufbereitschaft ? { background:"var(--orange)", color:"var(--on-accent)", borderRadius:6 } : {}) }}>
            {String(dayNum).padStart(2,"0")}
          </div>

          <div style={{ flex:1 }}>
            <div style={{ fontSize:16, lineHeight:"22px", color:"var(--muted)", fontWeight:600 }}>
              {WEEKDAYS[dayOfWeek]}
              {isToday && <span style={{ display:"inline-block", width:7, height:7, background:"var(--accent2)", borderRadius:"50%", marginLeft:6, verticalAlign:"middle" }} />}
              {rufbereitschaft && <span style={{ marginLeft:6, fontSize:12, color:"var(--orange)", fontWeight:600 }}>Rufbereitschaft</span>}
              {corrected && <span title="Von deiner Firma korrigiert" style={{ marginLeft:6, fontSize:12, color:"var(--yellow)", fontWeight:600 }}>korrigiert</span>}
              {locked && <span aria-label="Gesperrt" style={{ marginLeft:6, fontSize:12 }}><Icon name="lock" /></span>}
            </div>
            {entry ? (
              <div style={{ fontSize:14, fontWeight:600, color:STATUS_COLOR[entry.day_type], marginTop:1 }}>
                <Icon name={STATUS_ICON[entry.day_type] ?? ""} /> {entry.day_type.charAt(0).toUpperCase()+entry.day_type.slice(1)}
                {isPendingRow(entry) && (
                  <span title="Offline gespeichert — wird übertragen, sobald Internet da ist"
                    style={{ fontSize:12, fontWeight:600, color:"var(--muted)", marginLeft:6 }}>nicht übertragen</span>
                )}
              </div>
            ) : isFeiertag ? (
              <div style={{ marginTop:1 }}>
                <span style={{ fontSize:14, fontWeight:600, color:"var(--yellow)" }}>Feiertag</span>
                <span style={{ fontSize:12, color:"var(--yellow)", marginLeft:6 }}>{feiertag}</span>
                {isAutoHoliday && netHours && getDayStdMins(date) > 0 && (
                  <span style={{ fontSize:12, color:"var(--muted)", marginLeft:8 }}>
                    · Soll {netHours}
                  </span>
                )}
              </div>
            ) : (
              <div style={{ fontSize:12, color:"var(--muted)", marginTop:1 }}>
                {isWeekend ? "Wochenende" : locked ? "—" : "+ Eintrag hinzufügen"}
              </div>
            )}
          </div>

          <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0 }}>
            {netHours && (
              <span
                style={{ fontFamily:"var(--font-sans),sans-serif", fontSize:14, fontWeight:600, color: netColor }}
                title={isPaidAbsence ? "Sollstunden — zählt zur Differenz" : "Tatsächlich gearbeitet"}
              >
                {netHours}
              </span>
            )}
            {entry && !locked && (
              <button
                aria-label="Eintrag löschen"
                style={{
                  background:"none", border:"none", color:"var(--muted)",
                  fontSize:22, lineHeight:1, cursor:"pointer",
                  // 44×44 tap-target (WCAG)
                  minWidth:44, minHeight:44,
                  display:"inline-flex", alignItems:"center", justifyContent:"center",
                  borderRadius:6,
                }}
                onClick={async e => {
                  e.stopPropagation();
                  // Das × liegt direkt neben den Stunden — ohne Rückfrage zu leicht versehentlich getippt
                  if (!confirm(`Eintrag vom ${formatDayMonth(date)} löschen?`)) return;
                  await onDelete(entry.id);
                }}>×</button>
            )}
          </div>
        </div>

        {/* Time strip */}
        {entry?.start_time && entry?.end_time && (
          <div style={{ padding:"0 14px 10px" }}>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
              {[
                { label:"Start", val:hhmm(entry.start_time) },
                { label:"Pause", val:formatDur(entry.break_minutes) },
                { label:"Ende",  val:hhmm(entry.end_time) },
                { label:"Std",   val:netHours??"-" },
              ].map(({ label, val }) => (
                <div key={label} className="time-chip">
                  <span style={{ color:"var(--muted)", fontSize:12 }}>{label}</span>
                  <span style={{ fontWeight:500 }}>{val}</span>
                </div>
              ))}
              {entry.is_night_shift && (
                <div className="time-chip" style={{ borderColor:"var(--accent2)" }}>
                  <span style={{ color:"var(--accent2)", fontSize:12 }}>Nacht</span>
                </div>
              )}
            </div>
            {entry.note && <NoteLine icon="pencil" text={entry.note} />}
          </div>
        )}

        {/* Urlaub / Krank / Feiertag — voller Zeitstreifen wie Arbeiten (08:00–17:00, 1h Pause, 8h netto) */}
        {entry && !entry.start_time && entry.day_type !== DAY_TYPES.FREI && (
          <div style={{ padding:"0 14px 10px" }}>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
              {isPaidAbsence ? (
                <>
                  {[
                    { label:"Start", val: STANDARD_TIMES.start },
                    { label:"Pause", val: formatDur(STANDARD_TIMES.pauseMin) },
                    { label:"Ende",  val: STANDARD_TIMES.end },
                    { label:"Std",   val: netHours ?? formatDur(8 * 60) },
                  ].map(({ label, val }) => (
                    <div key={label} className="time-chip" style={{ borderColor: STATUS_COLOR[entry.day_type] }}>
                      <span style={{ color:"var(--muted)", fontSize:12 }}>{label}</span>
                      <span style={{ color: STATUS_COLOR[entry.day_type], fontSize:12, fontWeight:600 }}>{val}</span>
                    </div>
                  ))}
                </>
              ) : (
                <div className="time-chip" style={{ borderColor:STATUS_COLOR[entry.day_type] }}>
                  <span style={{ color:STATUS_COLOR[entry.day_type], fontSize:12, fontWeight:600 }}>
                    <Icon name={STATUS_ICON[entry.day_type] ?? ""} /> {entry.day_type.charAt(0).toUpperCase()+entry.day_type.slice(1)}
                  </span>
                </div>
              )}
            </div>
            {entry.note && <NoteLine icon="pencil" text={entry.note} />}
          </div>
        )}

        {/* Notdienst sub-entries */}
        {ndEntries.length > 0 && (
          <div style={{ padding:"0 14px 8px", borderTop:"1px solid var(--border)" }}>
            {/* Woche endet im Folgemonat → Notdienst zählt dort (Wochen-Sonntag-Regel) */}
            {notdienstOtherMonthHint(date) && (
              <div style={{ fontSize:12, color:"var(--orange)", padding:"6px 0 0" }}>
                {notdienstOtherMonthHint(date)}
              </div>
            )}
            {ndEntries.map((nd, idx) => {
              const ndDur = formatDur(calculateWorkDuration(nd.start_time, nd.end_time, 0).net_minutes);
              return (
                <div key={nd.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 0",
                  borderBottom: idx<ndEntries.length-1?"1px solid var(--surface2)":"none" }}
                  onClick={e => { e.stopPropagation(); if (!ndLocked) setNdModal(nd); }}>
                  <span style={{ fontSize:12, color:"var(--orange)", fontWeight:600, flexShrink:0 }}>
                    Nd {idx+1}{isPendingRow(nd) && <span title="Offline gespeichert — noch nicht übertragen"> <Icon name="upload" /></span>}
                  </span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
                      {[
                        { label:"Start", val:hhmm(nd.start_time) },
                        { label:"Ende",  val:hhmm(nd.end_time) },
                        { label:"Std",   val:ndDur },
                      ].map(({ label, val }) => (
                        <div key={label} className="time-chip" style={{ borderColor:"var(--orange)" }}>
                          <span style={{ color:"var(--muted)", fontSize:12 }}>{label}</span>
                          <span style={{ fontWeight:500, color:"var(--orange)" }}>{val}</span>
                        </div>
                      ))}
                    </div>
                    {nd.kunde && <NoteLine icon="clipboard" text={nd.kunde} />}
                    {nd.adresse && <NoteLine icon="pin" text={nd.adresse} />}
                  </div>
                  {/* Bericht geteilt (Migration 045) — klein, direkt neben dem Bezahlt-Symbol */}
                  {nd.bericht_gesendet_am && (
                    <span role="img" aria-label="Bericht gesendet" title="Bericht gesendet"
                      style={{ fontSize: 16, lineHeight: 1, flexShrink: 0, marginRight: -10 }}><Icon name="mail" /></span>
                  )}
                  {paidByCompany && nd.ueberwiesen_am && !nd.erledigt ? (
                    // Firma hat überwiesen → Mitarbeiter bestätigt den Eingang (auch im abgeschlossenen Monat)
                    <button
                      type="button"
                      disabled={ndBusy === nd.id}
                      onClick={async (ev) => {
                        ev.stopPropagation();
                        setNdBusy(nd.id);
                        const res = await fetch(`/api/notdienst/${nd.id}/erhalten`, {
                          method: "POST", headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ erhalten: true }),
                        }).catch(() => null);
                        setNdBusy(null);
                        if (res?.ok) refreshNd();
                        else alert("Bestätigung fehlgeschlagen — bitte mit Internet erneut versuchen.");
                      }}
                      aria-label="Zahlung erhalten bestätigen"
                      title="Deine Firma hat überwiesen — tippen, wenn das Geld da ist"
                      style={{
                        minHeight: 44, padding: "0 10px", borderRadius: 10, cursor: "pointer", flexShrink: 0,
                        background: "color-mix(in srgb, var(--blue) 14%, transparent)", color: "var(--blue)",
                        border: "1px solid color-mix(in srgb, var(--blue) 40%, transparent)",
                        fontSize: 12, fontWeight: 600, fontFamily: "var(--font-sans),sans-serif", whiteSpace: "nowrap",
                      }}
                    >
                      {ndBusy === nd.id ? "…" : "Erhalten?"}
                    </button>
                  ) : paidByCompany ? (
                    <span
                      role="img"
                      aria-label={nd.erledigt ? "Bezahlt — von dir bestätigt" : "Noch nicht überwiesen — markiert deine Firma"}
                      title={nd.erledigt ? "Bezahlt — von dir bestätigt" : "Noch nicht überwiesen — markiert deine Firma"}
                      style={{
                        fontSize: 16, lineHeight: 1, minWidth: 44, minHeight: 44,
                        display: "inline-flex", alignItems: "center", justifyContent: "center",
                      }}
                    >
                      <Icon name={nd.erledigt ? "check" : "hourglass"} />
                    </span>
                  ) : (
                  <button
                    type="button"
                    onClick={async (ev) => {
                      ev.stopPropagation();
                      const newValue = !nd.erledigt;
                      const offline = () => {
                        const uid = cachedUserId();
                        if (!uid) { alert("Ohne Internet gerade nicht möglich — bitte mit Netz erneut versuchen."); return; }
                        try { offlineSaveNotdienst(uid, nd.id, { date: nd.date, erledigt: newValue }); }
                        catch (e) { alert(e instanceof Error ? e.message : "Speichern fehlgeschlagen."); }
                      };
                      if (isOffline() || hasPending(`nd:${nd.id}`)) { offline(); return; }
                      const supabase = createClient();
                      const { data, error } = await supabase
                        .from("notdienst_entries")
                        .update({ erledigt: newValue })
                        .eq("id", nd.id)
                        .select()
                        .single();
                      if (error && isNetworkError(error)) offline();
                      else if (!error && data) refreshNd();
                      else alert("Statuswechsel fehlgeschlagen: " + (error ? dbErrorText(error, "bitte erneut versuchen") : "Eintrag nicht gefunden") + ".");
                    }}
                    aria-label={nd.erledigt ? "Als unbezahlt markieren" : "Als bezahlt markieren"}
                    title={nd.erledigt ? "Als unbezahlt markieren" : "Als bezahlt markieren"}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: nd.erledigt ? "var(--green)" : "var(--muted)",
                      fontSize: 16,
                      lineHeight: 1,
                      cursor: "pointer",
                      // 44×44 tap-target (WCAG)
                      minWidth: 44, minHeight: 44,
                      display: "inline-flex", alignItems: "center", justifyContent: "center",
                      borderRadius: 6,
                    }}
                  >
                    <Icon name={nd.erledigt ? "check" : "hourglass"} />
                  </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* + Notdienst hinzufügen — an jedem Tag, auch ohne Arbeitszeit-Eintrag (eigene Tabelle;
            Nutzerwunsch 19.11.2026: Freitag ohne Stunden → Notdienst muss trotzdem gehen) */}
        {ndEntries.length < 6 && !ndLocked && (
          <button onClick={e => { e.stopPropagation(); setNdModal("new"); }}
            style={{ width:"calc(100% - 28px)", margin:"0 14px 12px", padding:"7px", minHeight:44,
              background:"transparent", border:"1px dashed var(--orange)", borderRadius:6,
              color:"var(--orange)", fontSize:12, fontWeight:600, cursor:"pointer",
              fontFamily:"var(--font-sans),sans-serif" }}>
            + Notdienst hinzufügen
          </button>
        )}
      </div>

      {modalOpen && (
        <TimeEntryModal date={date} dayOfWeek={dayOfWeek} feiertag={feiertag || undefined} entry={entry}
          previousEntry={previousEntry ?? null}
          onCreate={onCreate} onUpdate={onUpdate} onClose={() => setModalOpen(false)} />
      )}

      {ndModal && (
        <NotdienstModal
          date={date}
          entry={ndModal === "new" ? null : ndModal}
          paidByCompany={paidByCompany}
          onSave={refreshNd}
          onDelete={refreshNd}
          onClose={closeNd}
        />
      )}
    </>
  );
}
