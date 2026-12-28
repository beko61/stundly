"use client";

import { Icon } from "@/components/ui/Icon";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { isBetaActive, FREE_UNTIL_TEXT } from "@/lib/beta";
import { TRIAL_DAYS } from "@/lib/plan/entitlements";
import { createClient } from "@/lib/supabase/client";
import { dbErrorText } from "@/lib/supabase/errorText";
import {
  hasDemoEdits,
  getDemoEntriesForImport,
  clearDemoStorage,
  type DemoEntry,
} from "@/app/demo/state";

type ImportStatus = "checking" | "idle" | "prompt" | "importing" | "done" | "failed";
type SampleStatus = "idle" | "loading" | "done" | "failed";

function DoneContent() {
  const router = useRouter();
  const params = useSearchParams();
  const type = params.get("type") ?? "individual";
  const isCompany = type === "company";
  const welcomeSent = useRef(false);

  const [importStatus, setImportStatus] = useState<ImportStatus>("checking");
  const [demoEntries,  setDemoEntries]  = useState<DemoEntry[]>([]);
  const [importedCount, setImportedCount] = useState(0);
  const [importError,   setImportError]   = useState<string | null>(null);

  // Sample data (Beispieldaten) — sadece kişisel + demo import etmeyen için
  const [sampleStatus,  setSampleStatus]  = useState<SampleStatus>("idle");
  const [sampleCount,   setSampleCount]   = useState(0);
  const [sampleError,   setSampleError]   = useState<string | null>(null);

  // Welcome maili tetikle (RESEND_API_KEY varsa, yoksa sessiz başarısız)
  useEffect(() => {
    if (welcomeSent.current) return;
    welcomeSent.current = true;
    void fetch("/api/email/welcome", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: isCompany ? "company" : "individual" }),
    }).catch(() => { /* sessizce yut */ });
  }, [isCompany]);

  // Demo entry'leri kontrol et — kullanıcı editlemiş mi?
  useEffect(() => {
    if (!hasDemoEdits()) {
      setImportStatus("idle");
      return;
    }
    const entries = getDemoEntriesForImport();
    if (entries.length === 0) {
      setImportStatus("idle");
      return;
    }
    setDemoEntries(entries);
    setImportStatus("prompt");
  }, []);

  async function handleImport() {
    setImportStatus("importing");
    setImportError(null);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setImportError("Anmeldesitzung verloren. Bitte erneut anmelden.");
      setImportStatus("failed");
      return;
    }

    // DemoEntry → time_entries shape
    const rows = demoEntries.map((e) => ({
      user_id:       user.id,
      date:          e.date,
      day_type:      e.day_type,
      start_time:    e.start_time,
      end_time:      e.end_time,
      break_minutes: e.break_minutes,
      tags:          [], // eigene Einträge, nicht "autofill"
    }));

    const { error, data } = await supabase
      .from("time_entries")
      .upsert(rows, { onConflict: "user_id,date" })
      .select("id");

    if (error) {
      setImportError(dbErrorText(error, "bitte erneut versuchen"));
      setImportStatus("failed");
      return;
    }

    clearDemoStorage();
    setImportedCount(data?.length ?? rows.length);
    setImportStatus("done");
  }

  function handleDiscard() {
    clearDemoStorage();
    setImportStatus("idle");
  }

  async function handleLoadSample() {
    setSampleStatus("loading");
    setSampleError(null);
    try {
      const res = await fetch("/api/onboarding/sample-data", { method: "POST" });
      const data = await res.json() as { inserted_time_entries?: number; error?: string };
      if (!res.ok || data.error) {
        setSampleError(data.error ?? "Fehler beim Laden");
        setSampleStatus("failed");
        return;
      }
      setSampleCount(data.inserted_time_entries ?? 0);
      setSampleStatus("done");
    } catch (err) {
      setSampleError(err instanceof Error ? err.message : "Netzwerkfehler");
      setSampleStatus("failed");
    }
  }

  return (
    <div className="card" style={{ padding: "40px 24px", textAlign: "center" }}>
      {/* Adım göstergesi */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 36 }}>
        {[1, 2, 3].map((s) => (
          <div key={s} style={{
            height: 4, flex: 1, borderRadius: 2,
            background: "var(--accent2)",
          }} />
        ))}
      </div>

      <div style={{ fontSize: 40, marginBottom: 20 }}><Icon name="flag" /></div>

      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 10 }}>
        Alles bereit!
      </h1>
      <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.7, marginBottom: 12 }}>
        {isCompany
          ? "Dein Unternehmen wurde erfolgreich eingerichtet."
          : "Dein Konto ist fertig eingerichtet."}
      </p>

      <div style={{
        background: "color-mix(in srgb, var(--accent2) 10%, transparent)",
        border: "1px solid color-mix(in srgb, var(--accent2) 30%, transparent)",
        borderRadius: 10, padding: "14px 18px", marginBottom: 20,
        fontSize: 14, color: "var(--accent2)", fontWeight: 600,
      }}>
        {isBetaActive()
          ? `${FREE_UNTIL_TEXT}`
          : `Plus ${TRIAL_DAYS} Tage kostenlos – keine Kreditkarte erforderlich, endet automatisch`}
      </div>

      {/* Demo-Daten Import Prompt */}
      {importStatus === "prompt" && (
        <div style={{
          background: "color-mix(in srgb, var(--green) 12%, transparent)",
          border: "1px solid color-mix(in srgb, var(--green) 35%, transparent)",
          borderRadius: 10, padding: "18px 20px", marginBottom: 24,
          textAlign: "left",
        }}>
          <div style={{ fontSize: 22, marginBottom: 8 }}><Icon name="save" /></div>
          <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 6, color: "var(--text)" }}>
            Du hast {demoEntries.length} Einträge aus dem Demo — übernehmen?
          </p>
          <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 14 }}>
            Wir kopieren sie in dein neues Konto. Du kannst sie danach in der Zeiterfassung
            bearbeiten oder löschen.
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={handleDiscard}
              className="btn"
              style={{
                flex: 1,
                background: "transparent",
                border: "1px solid var(--border)",
                color: "var(--muted)",
                fontSize: 14,
                minHeight: 42,
              }}
            >
              Verwerfen
            </button>
            <button
              type="button"
              onClick={handleImport}
              className="btn btn-primary"
              style={{ flex: 2, fontSize: 14, minHeight: 42 }}
            >
              ✓ Übernehmen
            </button>
          </div>
        </div>
      )}

      {importStatus === "importing" && (
        <div style={{
          background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: 10, padding: "14px 18px", marginBottom: 24,
          fontSize: 14, color: "var(--muted)",
        }}>
          Importiere deine Demo-Daten…
        </div>
      )}

      {importStatus === "done" && (
        <div style={{
          background: "color-mix(in srgb, var(--green) 12%, transparent)",
          border: "1px solid color-mix(in srgb, var(--green) 35%, transparent)",
          borderRadius: 10, padding: "14px 18px", marginBottom: 24,
          fontSize: 14, color: "var(--green)", fontWeight: 600, textAlign: "left",
        }}>
          {importedCount} Einträge übernommen — du findest sie in der Zeiterfassung.
        </div>
      )}

      {importStatus === "failed" && (
        <div style={{
          background: "color-mix(in srgb, var(--red) 10%, transparent)",
          border: "1px solid color-mix(in srgb, var(--red) 30%, transparent)",
          borderRadius: 10, padding: "14px 18px", marginBottom: 24,
          fontSize: 14, color: "var(--red)", textAlign: "left",
        }}>
          Import fehlgeschlagen{importError ? `: ${importError}` : ""}.
          Du kannst die Einträge auch manuell in der Zeiterfassung anlegen.
        </div>
      )}

      {/* Sample data opt-in — nur wenn kein Demo-Import UND kişisel */}
      {!isCompany && importStatus === "idle" && sampleStatus === "idle" && (
        <div style={{
          background: "var(--surface)", border: "1px dashed var(--border)",
          borderRadius: 10, padding: "16px 18px", marginBottom: 20, textAlign: "left",
        }}>
          <div style={{ fontSize: 22, marginBottom: 6 }}><Icon name="chart" /></div>
          <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 6, color: "var(--text)" }}>
            Möchtest du Beispieldaten laden?
          </p>
          <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 14 }}>
            Wir legen ~20 Arbeitstage, 2 Urlaubstage, 1 Krankheitstag und 1 Notdienst-Wochenende
            für den aktuellen Monat an. Du kannst sie jederzeit mit einem Klick löschen.
          </p>
          <button
            type="button"
            onClick={handleLoadSample}
            className="btn"
            style={{
              background: "var(--surface2)", border: "1px solid var(--border)",
              color: "var(--text)", fontSize: 14, minHeight: 42, width: "100%",
            }}
          >
            Beispieldaten laden (30 Tage)
          </button>
        </div>
      )}

      {sampleStatus === "loading" && (
        <div style={{
          background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: 10, padding: "14px 18px", marginBottom: 20,
          fontSize: 14, color: "var(--muted)", textAlign: "left",
        }}>
          Beispieldaten werden geladen…
        </div>
      )}

      {sampleStatus === "done" && (
        <div style={{
          background: "color-mix(in srgb, var(--green) 12%, transparent)",
          border: "1px solid color-mix(in srgb, var(--green) 35%, transparent)",
          borderRadius: 10, padding: "14px 18px", marginBottom: 20,
          fontSize: 14, color: "var(--green)", fontWeight: 600, textAlign: "left",
        }}>
          {sampleCount} Beispiel-Einträge angelegt — löschbar mit einem Klick im Tracker.
        </div>
      )}

      {sampleStatus === "failed" && (
        <div style={{
          background: "color-mix(in srgb, var(--red) 10%, transparent)",
          border: "1px solid color-mix(in srgb, var(--red) 30%, transparent)",
          borderRadius: 10, padding: "14px 18px", marginBottom: 20,
          fontSize: 14, color: "var(--red)", textAlign: "left",
        }}>
          Beispieldaten konnten nicht geladen werden{sampleError ? `: ${sampleError}` : ""}.
        </div>
      )}

      {isCompany && (
        <div style={{
          background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: 10, padding: "16px 18px", marginBottom: 24,
          textAlign: "left",
        }}>
          <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 8, color: "var(--text)" }}>
            Nächster Schritt: dein erster Mitarbeiter
          </p>
          <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>
            Name und E-Mail eintragen, Zugangsdaten weitergeben — dann kann er seine Zeiten am Handy erfassen.
          </p>
        </div>
      )}

      <button
        className="btn btn-primary"
        // Privat direkt zur Zeiterfassung — erster Eintrag ohne Umweg über das Dashboard
        onClick={() => router.push(isCompany ? "/company/employees" : "/tracker")}
        disabled={importStatus === "importing"}
        style={{ width: "100%", fontSize: 16, padding: "14px" }}
      >
        {isCompany ? "Ersten Mitarbeiter hinzufügen" : "Jetzt starten"}
      </button>
      {isCompany && (
        <button
          type="button"
          className="btn"
          onClick={() => router.push("/company/dashboard")}
          style={{ width: "100%", marginTop: 10, background: "transparent", color: "var(--muted)", fontSize: 14 }}
        >
          Später — zur Übersicht
        </button>
      )}
    </div>
  );
}

export default function OnboardingDonePage() {
  return (
    <Suspense fallback={<div className="card" style={{ padding: 32, textAlign: "center" }}>Laden…</div>}>
      <DoneContent />
    </Suspense>
  );
}
