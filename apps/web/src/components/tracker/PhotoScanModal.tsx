"use client";

import { Icon } from "@/components/ui/Icon";
import { useState, useRef, useEffect } from "react";
import type { TimeEntry } from "@workly/shared";
import { useModalA11y } from "@/hooks/useModalA11y";
import { shrinkImage } from "@/lib/scan/shrinkImage";
import { validateWorkTimes } from "@/lib/validation/timeEntry";
import { maybeNotdienst, scanDay } from "@/lib/scan/dayCodes";
import { SCANS_PER_MONTH } from "@/lib/plan/entitlements";

// DSGVO Art. 6 (1) a, Art. 9 (2) a — Einwilligung für OCR-Verarbeitung durch Anthropic (USA).
// v1 Schema: `{ granted: true, timestamp: ISO }`. Erneute Änderung → v2 key.
const OCR_CONSENT_STORAGE_KEY = "stundly_ocr_consent_v3" /* v3: Krankheitstage (Gesundheitsdaten) werden gelesen → neu fragen */;

interface OcrConsent { granted: boolean; timestamp: string; }

function loadConsent(): OcrConsent | null {
  try {
    const raw = localStorage.getItem(OCR_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OcrConsent;
  } catch { return null; }
}
function saveConsent(): OcrConsent {
  const c: OcrConsent = { granted: true, timestamp: new Date().toISOString() };
  try { localStorage.setItem(OCR_CONSENT_STORAGE_KEY, JSON.stringify(c)); } catch {}
  return c;
}
function revokeConsent() {
  try { localStorage.removeItem(OCR_CONSENT_STORAGE_KEY); } catch {}
}

interface ScanEntry {
  datum:           string;
  beginn:          string;
  ende:            string;
  pause_minuten:   number;
  typ?:            string; // Kürzel, siehe lib/scan/dayCodes
  notiz?:          string;
}

interface ScanResult {
  eintraege: ScanEntry[];
  hinweis:   string;
}

interface Props {
  onCreate: (entry: Omit<TimeEntry, "id" | "user_id" | "created_at" | "updated_at" | "synced_at">) => Promise<{ error: string | null } | undefined>;
  onClose:  () => void;
  /** Tage mit vorhandenem Eintrag (angezeigter Monat) — Übernehmen überschreibt sie, daher Rückfrage. */
  existingDates?: ReadonlySet<string>;
}

export function PhotoScanModal({ onCreate, onClose, existingDates }: Props) {
  const modalRef = useModalA11y<HTMLDivElement>({ onClose });
  const [preview,    setPreview]    = useState<string | null>(null);
  const [imageData,  setImageData]  = useState<string | null>(null);
  const [mediaType,  setMediaType]  = useState("image/jpeg");
  const [loading,    setLoading]    = useState(false);
  const [result,     setResult]     = useState<ScanResult | null>(null);
  const [rawText,    setRawText]    = useState<string>("");
  const [applying,   setApplying]   = useState(false);
  const [applied,    setApplied]    = useState<number>(0);
  const [error,      setError]      = useState<string | null>(null);
  const [consent,    setConsent]    = useState<OcrConsent | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  /** Notdienst-Frage mit „Nein, als Arbeitszeit“ beantwortet */
  const [ndAlsArbeit, setNdAlsArbeit] = useState(false);
  const cameraRef  = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setConsent(loadConsent()); }, []);
  // Seite dahinter nicht mitscrollen, solange das Fenster offen ist (Audit 16.12.2026)
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setResult(null);
    setNdAlsArbeit(false);
    setRawText("");
    setError(null);
    try {
      const { data, type } = await shrinkImage(file);
      setMediaType(type);
      setImageData(data);
      setPreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bild konnte nicht gelesen werden.");
    }
  }

  async function handleScan() {
    if (!imageData) return;
    // §DSGVO Art. 6 (1) a: Ohne Einwilligung keine OCR-Verarbeitung an Anthropic (USA).
    if (!consent?.granted) {
      setError("Bitte erst der OCR-Verarbeitung zustimmen.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData, mediaType, consentAt: consent?.timestamp }),
      });

      // Kein JSON (z. B. Server-Limit/Timeout) → echte Meldung statt "Netzwerkfehler"
      const data = await res.json().catch(() => ({
        error: res.status === 413 ? "Bild zu groß." : `Scan fehlgeschlagen (Fehler ${res.status}).`,
      })) as { result?: string; parsed?: ScanResult | null; error?: string };

      if (!res.ok || data.error) {
        setError(data.error ?? "Scan fehlgeschlagen.");
        setLoading(false);
        return;
      }

      setRawText(data.result ?? "");
      if (data.parsed && typeof data.parsed === "object") {
        setResult(data.parsed as ScanResult);
      }
    } catch (err) {
      setError("Netzwerkfehler beim Scannen.");
      console.error(err);
    }

    setLoading(false);
  }

  // Mögliche Notdienste: erst fragen, sonst zählen sie neben "Notdienst" doppelt
  const ndTage = (result?.eintraege ?? []).filter((e) => maybeNotdienst(e.typ, e.datum));
  const ndOffen = ndTage.length > 0 && !ndAlsArbeit && applied === 0;

  async function handleApply() {
    if (ndOffen || !result?.eintraege?.length) return;
    const overlap = result.eintraege.filter((e) => e.datum && existingDates?.has(e.datum));
    if (overlap.length > 0 && !confirm(
      `An ${overlap.length} Tag${overlap.length === 1 ? "" : "en"} gibt es schon Einträge ` +
      `(${overlap.map((e) => e.datum).join(", ")}). Mit dem Scan überschreiben?`,
    )) return;
    setApplying(true);

    let count = 0;
    let skipped = 0;
    let failed = 0;
    for (const e of result.eintraege) {
      const day = scanDay(e.typ);
      const works = day.day_type === "arbeiten";
      if (!e.datum || e.datum === "unbekannt"
        || (works && validateWorkTimes(e.beginn, e.ende, e.pause_minuten ?? 0))) { skipped++; continue; }
      const r = await onCreate({
        date:           e.datum,
        day_type:       day.day_type,
        start_time:     works ? e.beginn : null,
        end_time:       works ? e.ende : null,
        break_minutes:  works ? e.pause_minuten ?? 0 : 0,
        is_night_shift: false,
        note:           [day.zusatz, e.notiz].filter(Boolean).join(" · ") || null,
        tags:           day.tags,
      });
      if (!r?.error) count++; else failed++;
    }

    if (skipped || failed) {
      alert(`${count} Einträge übernommen` +
        (skipped ? `, ${skipped} übersprungen (Datum/Zeiten unvollständig oder ungültig)` : "") +
        (failed ? `, ${failed} fehlgeschlagen` : "") + ".");
    }
    setApplied(count);
    setApplying(false);
    if (count > 0) setTimeout(onClose, 1500);
  }

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-scan-modal-title"
        tabIndex={-1}
        style={{ maxHeight: "90dvh", overflowY: "auto" }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h2 id="photo-scan-modal-title" style={{ fontSize: 18, fontWeight: 600 }}>Foto scannen</h2>
            <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>KI liest Stundenzettel automatisch ein</p>
          </div>
          <button className="btn btn-ghost" onClick={onClose} aria-label="Schließen" style={{ padding: "6px 10px" }}>✕</button>
        </div>

        {/* Photo preview */}
        {preview && (
          <div style={{ marginBottom: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Vorschau"
              style={{ width: "100%", borderRadius: 10, border: "1px solid var(--border)", maxHeight: 220, objectFit: "cover" }} />
          </div>
        )}

        {/* Pick photo buttons */}
        {!loading && !result && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
            <div
              onClick={() => cameraRef.current?.click()}
              style={{
                border: "2px dashed var(--border)", borderRadius: 10, padding: "20px 10px",
                textAlign: "center", cursor: "pointer",
              }}
            >
              <div style={{ fontSize: 28, marginBottom: 6 }}><Icon name="camera" /></div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>Kamera</div>
              <input ref={cameraRef} type="file" accept="image/*" capture="environment"
                style={{ display: "none" }} onChange={handleFile} />
            </div>
            <div
              onClick={() => galleryRef.current?.click()}
              style={{
                border: "2px dashed var(--border)", borderRadius: 10, padding: "20px 10px",
                textAlign: "center", cursor: "pointer",
              }}
            >
              <div style={{ fontSize: 28, marginBottom: 6 }}><Icon name="image" /></div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>Galerie</div>
              <input ref={galleryRef} type="file" accept="image/*"
                style={{ display: "none" }} onChange={handleFile} />
            </div>
          </div>
        )}

        {/* DSGVO Art. 6 — OCR-Einwilligung (vor erstem Scan) */}
        {imageData && !loading && !result && !consent?.granted && (
          <div
            style={{
              background: "color-mix(in srgb, var(--accent2) 8%, var(--surface))",
              border: "1px solid color-mix(in srgb, var(--accent2) 30%, transparent)",
              borderRadius: 10,
              padding: "12px 14px",
              marginBottom: 12,
              fontSize: 12,
              lineHeight: 1.55,
            }}
          >
            <div style={{ fontWeight: 600, color: "var(--text)", marginBottom: 8, fontSize: 14 }}>
              Einwilligung: Foto an Anthropic (USA) senden
            </div>
            <div style={{ color: "var(--muted)", marginBottom: 10 }}>
              Für die OCR-Erkennung wird dein Foto an <strong style={{ color: "var(--text)" }}>Anthropic PBC (Claude API, USA)</strong> übertragen.
              Anthropic verarbeitet das Bild ausschließlich zur Textextraktion,
              löscht es in der Regel innerhalb von 30 Tagen und nutzt es nicht zum Training.
              Auf dem Zettel können auch Krankheitstage stehen (Gesundheitsdaten). Sie werden mit erkannt und nach deiner Prüfung gespeichert.
              Rechtsgrundlage: <strong style={{ color: "var(--text)" }}>Art. 6 (1) a und Art. 9 (2) a DSGVO</strong> (Einwilligung).
              Die Übermittlung in die USA (Vertragspartner im EWR: Anthropic Ireland Limited) erfolgt auf Grundlage der EU-Standardvertragsklauseln (Durchführungsbeschluss (EU) 2021/914).
              Details in der <a href="/datenschutz" target="_blank" rel="noopener" style={{ color: "var(--accent2)", textDecoration: "underline" }}>Datenschutzerklärung</a>.
              Widerruf jederzeit möglich (unten in diesem Dialog nach Zustimmung).
            </div>
            <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer", marginBottom: 10 }}>
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                style={{ marginTop: 2, width: 16, height: 16, accentColor: "var(--accent)" }}
              />
              <span style={{ fontSize: 12, color: "var(--text)" }}>
                Ich willige ein, dass mein Foto, einschließlich darauf vermerkter Krankheitstage (Gesundheitsdaten), zur automatischen Texterkennung an Anthropic (USA) übertragen wird.
              </span>
            </label>
            <button
              onClick={() => { setConsent(saveConsent()); setError(null); }}
              disabled={!consentChecked}
              style={{
                width: "100%", padding: 12,
                background: consentChecked ? "var(--accent)" : "var(--surface2)",
                border: "none", borderRadius: 10,
                color: consentChecked ? "var(--on-accent)" : "var(--muted)",
                fontFamily: "var(--font-sans),sans-serif", fontSize: 14, fontWeight: 600,
                cursor: consentChecked ? "pointer" : "not-allowed",
              }}
            >
              Zustimmen und fortfahren
            </button>
          </div>
        )}

        {/* Scan button */}
        {imageData && !loading && !result && consent?.granted && (
          <button
            onClick={handleScan}
            style={{
              width: "100%", padding: 14, background: "var(--accent)", border: "none",
              borderRadius: 10, color: "var(--on-accent)", fontFamily: "var(--font-sans),sans-serif",
              fontSize: 16, fontWeight: 600, cursor: "pointer", marginBottom: 10,
            }}
          >
            KI scannen
          </button>
        )}
        {imageData && !loading && !result && consent?.granted && (
          <div style={{ fontSize: 12, color: "var(--muted)", textAlign: "center", marginBottom: 10, lineHeight: 1.5 }}>
            {SCANS_PER_MONTH.person} Scans pro Monat{" · "}
            OCR-Einwilligung erteilt am {new Date(consent.timestamp).toLocaleDateString("de-DE")}
            {" · "}
            <button
              onClick={() => { revokeConsent(); setConsent(null); setConsentChecked(false); }}
              style={{
                background: "none", border: "none", color: "var(--accent2)",
                textDecoration: "underline", cursor: "pointer", fontSize: 12, padding: 0,
              }}
            >
              widerrufen
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{ fontSize: 28, marginBottom: 8, display: "inline-block", animation: "spin 1s linear infinite" }}><Icon name="hourglass" /></div>
            <div style={{ fontSize: 14, color: "var(--muted)" }}>KI liest...</div>
          </div>
        )}

        {/* Error */}
        {error && (
          <p style={{
            color: "var(--red)", fontSize: 14,
            background: "color-mix(in srgb, var(--red) 10%, transparent)",
            padding: "10px 12px", borderRadius: 6, marginBottom: 10,
          }}>
            {error}
          </p>
        )}

        {/* Results */}
        {result && (
          <div>
            {result.hinweis && (
              <div style={{
                background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 10,
                padding: "10px 12px", marginBottom: 12, fontSize: 14, color: "var(--muted)",
              }}>
                {result.hinweis}
              </div>
            )}

            {result.eintraege.length > 0 ? (
              <>
                <div className="label" style={{ marginBottom: 8 }}>Erkannte Einträge ({result.eintraege.length})</div>
                {result.eintraege.map((e, i) => {
                  const day = scanDay(e.typ);
                  const works = day.day_type === "arbeiten";
                  return (
                  <div key={i} data-testid="scan-row" style={{
                    background: "var(--surface2)", border: "1px solid var(--green)",
                    borderRadius: 10, padding: "10px 12px", marginBottom: 8,
                    display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap",
                  }}>
                    <span style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 14, color: "var(--green)", fontWeight: 600 }}>
                      {e.datum !== "unbekannt" ? e.datum : "?"}
                    </span>
                    {works && (<>
                      <span style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 14 }}>
                        {e.beginn} – {e.ende}
                      </span>
                      <span style={{ fontSize: 12, color: "var(--muted)" }}>Pause: {e.pause_minuten} min</span>
                    </>)}
                    {(!works || day.zusatz) && <span style={{ fontSize: 14, fontWeight: 600 }}>{day.label}</span>}
                    {e.notiz && <span style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "pre-line" }}>{e.notiz}</span>}
                    {applied === 0 && (
                      <button className="btn btn-ghost" aria-label={`${e.datum} entfernen`} disabled={applying}
                        style={{ padding: "2px 8px", marginLeft: "auto" }}
                        onClick={() => setResult({ ...result, eintraege: result.eintraege.filter((_, j) => j !== i) })}>✕</button>
                    )}
                  </div>
                  );
                })}
                {ndOffen && (
                  <div data-testid="scan-nd-frage" style={{
                    border: "1px solid var(--orange)", borderRadius: 10, padding: "10px 12px", marginBottom: 10,
                    fontSize: 14, lineHeight: 1.5,
                  }}>
                    <div style={{ fontWeight: 600 }}>War das Notdienst?</div>
                    <div style={{ color: "var(--muted)", marginBottom: 10 }}>
                      {ndTage.map((e) => `${e.datum.slice(8, 10)}.${e.datum.slice(5, 7)}.`).join(", ")}: Notdienste trägst du
                      unter „Notdienst“ ein. Hier übernommen, würden die Stunden doppelt zählen.
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="btn btn-primary" style={{ minHeight: 44 }}
                        onClick={() => setResult({ ...result, eintraege: result.eintraege.filter((e) => !ndTage.includes(e)) })}>
                        Ja, weglassen
                      </button>
                      <button className="btn" style={{ minHeight: 44 }} onClick={() => setNdAlsArbeit(true)}>
                        Nein, als Arbeitszeit übernehmen
                      </button>
                    </div>
                  </div>
                )}

                {applied > 0 ? (
                  <div style={{ textAlign: "center", padding: "12px 0", color: "var(--green)", fontWeight: 600 }}>
                    {applied} Einträge übernommen!
                  </div>
                ) : (
                  <button
                    onClick={handleApply}
                    disabled={applying || ndOffen}
                    style={{
                      width: "100%", padding: 14, background: "var(--green)", border: "none",
                      borderRadius: 10, color: "var(--on-accent)", fontFamily: "var(--font-sans),sans-serif",
                      fontSize: 16, fontWeight: 600, cursor: ndOffen ? "not-allowed" : "pointer", opacity: ndOffen ? 0.5 : 1,
                    }}
                  >
                    {applying ? "Übernehme..." : "Einträge übernehmen"}
                  </button>
                )}
              </>
            ) : (
              <div style={{ textAlign: "center", padding: "16px 0", color: "var(--muted)" }}>
                Keine Arbeitszeiten erkannt. Bitte ein klareres Foto machen.
              </div>
            )}

            {/* Retry */}
            <button
              onClick={() => { setResult(null); setNdAlsArbeit(false); setRawText(""); setPreview(null); setImageData(null); }}
              style={{
                width: "100%", marginTop: 10, padding: 12, background: "transparent",
                border: "1px solid var(--border)", borderRadius: 10,
                color: "var(--muted)", fontFamily: "var(--font-sans),sans-serif", fontSize: 14, cursor: "pointer",
              }}
            >
              Neues Foto scannen
            </button>
          </div>
        )}

        {/* Raw text (debug) */}
        {rawText && !result?.eintraege?.length && (
          <div style={{
            background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 10,
            padding: "10px 12px", marginTop: 10, maxHeight: 160, overflowY: "auto",
          }}>
            <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 6 }}>KI-ANTWORT</div>
            <pre style={{ fontSize: 12, color: "var(--text)", whiteSpace: "pre-wrap", fontFamily: "var(--font-sans),sans-serif" }}>
              {rawText}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
