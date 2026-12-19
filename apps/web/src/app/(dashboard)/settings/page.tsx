"use client";

import { confirmSignOut } from "@/lib/offline/outbox";
import { Icon } from "@/components/ui/Icon";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { InviteColleaguesCard } from "@/components/ui/InviteColleaguesCard";
import { ChefEinladenCard } from "@/components/ui/ChefEinladenCard";
import { createClient } from "@/lib/supabase/client";
import { dbErrorText } from "@/lib/supabase/errorText";
import SignatureCanvas from "react-signature-canvas";
import { BUNDESLAENDER } from "@/lib/utils/feiertage";
import { filterNewNotdienst, parseInternetsizExport } from "@/lib/import/internetsizImport";
import { useQueryClient } from "@tanstack/react-query";
import type { ImportPayload } from "@/lib/import/internetsizImport";
import { AutoFillReports } from "@/components/settings/AutoFillReports";
import { AdminPanelLinks } from "@/components/ui/AdminPanelLinks";
import { STUNDLY_VERSION_LABEL } from "@/lib/version";
import { PrivacyAccountCard } from "@/components/settings/PrivacyAccountCard";
import { NavigationAppCard } from "@/components/settings/NavigationAppCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { resizeLogo } from "@/lib/image/resizeLogo";
import { loadMyBriefkopf, type Briefkopf } from "@/lib/company/briefkopf";
import { useCompanyMembership } from "@/hooks/queries/useCompanyMembership";
import { nameParts } from "@/lib/utils/personName";
import { InstallPrompt } from "@/components/ui/InstallPrompt";
import { useModalA11y } from "@/hooks/useModalA11y";

interface Profile {
  vorname:        string;
  nachname:       string;
  personal_nr:    string;
  eintrittsdatum: string;
  abteilung:      string;
  vorgesetzter:   string;
  email:          string;
  company_name:   string;
  firma_strasse:  string;
  firma_plz:      string;
  firma_ort:      string;
  firma_telefon:  string;
  logo_data:      string | null;
  bundesland:     string;
  signature_data: string | null;
  weekly_digest_enabled: boolean;
  monthly_report_enabled: boolean;
}

const EMPTY: Profile = {
  vorname: "", nachname: "", personal_nr: "", eintrittsdatum: "",
  abteilung: "", vorgesetzter: "", email: "",
  company_name: "",
  firma_strasse: "", firma_plz: "", firma_ort: "", firma_telefon: "",
  logo_data: null, bundesland: "NI",
  signature_data: null,
  weekly_digest_enabled: false,
  monthly_report_enabled: false,
};


export default function SettingsPage() {
  const [profile,    setProfile]    = useState<Profile>(EMPTY);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [saved,      setSaved]      = useState(false);
  const [saveError,  setSaveError]  = useState<string | null>(null);
  const [sigSaved,   setSigSaved]   = useState(false);
  const sigRef = useRef<SignatureCanvas>(null);
  // Firmen-Mitarbeiter: Briefkopf pflegt der Chef im Firmen-Panel (nur Anzeige hier)
  // undefined = noch nicht geladen → Skeleton bleibt, ebenso bis membership da ist (sonst springt die Seite, CLS)
  const [firmaBk, setFirmaBk] = useState<Briefkopf | null | undefined>(undefined);
  const membership = useCompanyMembership();
  const isChef = !!membership.data?.hasCompany && !membership.data.isCompanyEmployee;

  // ── Import (von alter App / internettesiz HTML) ──
  const [importPreview, setImportPreview] = useState<ImportPayload | null>(null);
  const [importError,   setImportError]   = useState<string | null>(null);
  const [importing,     setImporting]     = useState(false);
  const [importResult,  setImportResult]  = useState<string | null>(null);
  const importFileRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError(null);
    setImportPreview(null);
    setImportResult(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const raw = ev.target?.result;
      if (typeof raw !== "string") { setImportError("Datei konnte nicht gelesen werden."); return; }
      try {
        const payload = parseInternetsizExport(raw);
        setImportPreview(payload);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : String(err));
      }
    };
    reader.readAsText(file);
  }

  async function handleImportConfirm() {
    if (!importPreview) return;
    setImporting(true);
    setImportError(null);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw new Error("Nicht angemeldet.");
      const userId = session.user.id;

      // 1) time_entries — batch upsert (onConflict on user_id + date)
      let teInserted = 0;
      const teBatchSize = 200;
      const teRows = importPreview.timeEntries.map(e => ({ ...e, user_id: userId }));
      for (let i = 0; i < teRows.length; i += teBatchSize) {
        const batch = teRows.slice(i, i + teBatchSize);
        const { error } = await supabase
          .from("time_entries")
          .upsert(batch, { onConflict: "user_id,date" });
        if (error) throw new Error(dbErrorText(error, "Import fehlgeschlagen — bitte erneut versuchen."));
        teInserted += batch.length;
      }

      // 2) notdienst_entries — mehrere pro Tag erlaubt, aber schon vorhandene Einsätze überspringen
      //    (sonst verdoppelt ein zweiter Import derselben Datei alle Notdienste)
      let ndInserted = 0;
      let ndSkipped = 0;
      const ndBatchSize = 200;
      const ndDates = importPreview.notdienst.map(n => n.date).sort();
      let ndNew = importPreview.notdienst;
      if (ndDates.length > 0) {
        const { data: existing, error: exErr } = await supabase
          .from("notdienst_entries").select("date, start_time, end_time")
          .eq("user_id", userId).gte("date", ndDates[0]!).lte("date", ndDates[ndDates.length - 1]!);
        if (exErr) throw new Error(dbErrorText(exErr, "Import der Notdienste fehlgeschlagen — bitte erneut versuchen."));
        const f = filterNewNotdienst(importPreview.notdienst, existing ?? []);
        ndNew = f.rows;
        ndSkipped = f.skipped;
      }
      const ndRows = ndNew.map(n => ({ ...n, user_id: userId }));
      for (let i = 0; i < ndRows.length; i += ndBatchSize) {
        const batch = ndRows.slice(i, i + ndBatchSize);
        const { error } = await supabase.from("notdienst_entries").insert(batch);
        if (error) throw new Error(dbErrorText(error, "Import der Notdienste fehlgeschlagen — bitte erneut versuchen."));
        ndInserted += batch.length;
      }

      setImportResult(`Erfolgreich importiert: ${teInserted} Tage, ${ndInserted} Notdienst-Einträge`
        + (ndSkipped > 0 ? ` (${ndSkipped} schon vorhanden, übersprungen).` : "."));
      // Zeiterfassung/Dashboard sofort mit den neuen Daten (auch der gespeicherte Offline-Cache)
      void qc.invalidateQueries({ queryKey: ["time_entries"] });
      void qc.invalidateQueries({ queryKey: ["time_entries_range"] });
      void qc.invalidateQueries({ queryKey: ["notdienst_entries"] });
      setImportPreview(null);
      if (importFileRef.current) importFileRef.current.value = "";
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    } finally {
      setImporting(false);
    }
  }

  useEffect(() => { void load(); }, []);
  useEffect(() => { void loadMyBriefkopf(createClient()).then(setFirmaBk); }, []);

  // Erinnerungs-Mails (Migration 031) — eigene Abfrage: fehlt die Spalte noch,
  // bleibt der Schalter ausgeblendet und der Rest der Seite funktioniert normal.
  const [reminders, setReminders] = useState<boolean | null>(null);
  useEffect(() => {
    void (async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data, error } = await supabase
        .from("profiles").select("reminder_emails_enabled").eq("user_id", session.user.id).maybeSingle();
      if (!error) setReminders((data?.reminder_emails_enabled as boolean | null | undefined) ?? true);
    })();
  }, []);

  async function load() {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    const { data } = await supabase
      .from("profiles")
      .select("vorname,nachname,full_name,personal_nr,eintrittsdatum,abteilung,vorgesetzter,email,company_name,firma_strasse,firma_plz,firma_ort,firma_telefon,logo_data,bundesland,signature_data,weekly_digest_enabled,monthly_report_enabled")
      .eq("user_id", session.user.id)
      .single();
    if (data) {
      // Leere Namensfelder mit dem Namen aus der Registrierung vorbelegen (wird beim Speichern übernommen)
      const nm = nameParts(data);
      setProfile({
        vorname:        nm.vorname,
        nachname:       nm.nachname,
        personal_nr:    data.personal_nr    ?? "",
        eintrittsdatum: data.eintrittsdatum ?? "",
        abteilung:      data.abteilung      ?? "",
        vorgesetzter:   data.vorgesetzter   ?? "",
        email:          data.email          ?? session.user.email ?? "",
        company_name:   data.company_name   ?? "",
        firma_strasse:  data.firma_strasse  ?? "",
        firma_plz:      data.firma_plz      ?? "",
        firma_ort:      data.firma_ort      ?? "",
        firma_telefon:  data.firma_telefon  ?? "",
        logo_data:      data.logo_data      ?? null,
        bundesland:     data.bundesland     ?? "NI",
        signature_data: data.signature_data ?? null,
        weekly_digest_enabled:  Boolean(data.weekly_digest_enabled  ?? false),
        monthly_report_enabled: Boolean(data.monthly_report_enabled ?? false),
      });
      if (data.signature_data) setSigSaved(true);
    } else {
      setProfile(p => ({ ...p, email: session.user?.email ?? "" }));
    }
    setLoading(false);
  }

  function set(key: keyof Profile, val: string | null) {
    setProfile(p => ({ ...p, [key]: val }));
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { setSaving(false); setSaveError("Nicht angemeldet."); return; }

    // Briefkopf-Felder gehören bei Firmen-Mitarbeitern der Firma → nicht mitspeichern
    const { company_name, firma_strasse, firma_plz, firma_ort, firma_telefon, logo_data, ...rest } = profile;
    const own = firmaBk ? rest : { ...rest, company_name, firma_strasse, firma_plz, firma_ort, firma_telefon, logo_data };
    const { error } = await supabase
      .from("profiles")
      .upsert({ user_id: session.user.id, ...own }, { onConflict: "user_id" });
    let remErr: string | null = null;
    if (!error && reminders !== null) {
      const { error: re } = await supabase.from("profiles").update({ reminder_emails_enabled: reminders }).eq("user_id", session.user.id);
      if (re) remErr = dbErrorText(re, "bitte erneut versuchen");
    }

    setSaving(false);
    if (error) {
      setSaveError(dbErrorText(error, "Speichern fehlgeschlagen — bitte erneut versuchen."));
    } else if (remErr) {
      setSaveError("Profil gespeichert, aber die Erinnerungs-Einstellung nicht: " + remErr);
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  function handleSaveSignature() {
    if (!sigRef.current || sigRef.current.isEmpty()) return;
    const dataUrl = sigRef.current.getTrimmedCanvas().toDataURL("image/png");
    setProfile(p => ({ ...p, signature_data: dataUrl }));
    setSigSaved(true);
  }

  function handleClearSignature() {
    sigRef.current?.clear();
    setProfile(p => ({ ...p, signature_data: null }));
    setSigSaved(false);
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaveError(null);
    if (!file.type.startsWith("image/")) {
      setSaveError("Bitte eine Bilddatei (PNG / JPG / SVG) auswählen.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSaveError("Datei zu groß (max. 5 MB).");
      return;
    }

    try {
      const dataUrl = await resizeLogo(file, 400, 0.85);
      setProfile(p => ({ ...p, logo_data: dataUrl }));
    } catch (err) {
      setSaveError("Logo konnte nicht verarbeitet werden: " + (err instanceof Error ? err.message : String(err)));
    }
  }

  async function handleLogout() {
    if (!confirmSignOut()) return; // ungesendete Offline-Einträge: erst warnen
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  // ── Daten zurücksetzen (alle Zeiteinträge / Notdienst / Urlaub / Lohnaufzeichnungen) ──
  const [resetOpen, setResetOpen]     = useState(false);
  const [resetText, setResetText]     = useState("");
  const [resetBusy, setResetBusy]     = useState(false);
  const [resetError, setResetError]   = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<string | null>(null);
  // Esc, Fokus im Fenster, Scroll-Sperre; aria-modal blendet Cookie-Banner + Support-Knopf aus
  const resetRef = useModalA11y<HTMLDivElement>({
    onClose: () => { if (!resetBusy) setResetOpen(false); },
    active: resetOpen,
  });

  async function handleResetData() {
    setResetBusy(true);
    setResetError(null);
    try {
      const res = await fetch("/api/account/reset-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: resetText }),
      });
      const data = await res.json() as {
        success?: boolean;
        deleted?: Record<string, number>;
        total?: number;
        error?: string;
      };
      if (!res.ok || !data.success) {
        setResetError(data.error ?? "Unbekannter Fehler");
        setResetBusy(false);
        return;
      }
      setResetResult(
        `${data.total} Datensätze gelöscht (Zeiteinträge: ${data.deleted?.time_entries ?? 0}, ` +
        `Notdienst: ${data.deleted?.notdienst_entries ?? 0}, ` +
        `Urlaub: ${data.deleted?.vacation_requests ?? 0}, ` +
        `Lohnaufzeichnungen: ${data.deleted?.salary_records ?? 0}).`
      );
      setResetOpen(false);
      setResetText("");
      // 2 sn sonra sayfa yenilensin ki Tracker / Dashboard taze veriyle çalışsın
      setTimeout(() => window.location.reload(), 2500);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : "Fehler");
    } finally {
      setResetBusy(false);
    }
  }

  if (loading || firmaBk === undefined || membership.isPending) return (
    <div
      role="status"
      aria-label="Profil wird geladen"
      style={{ display: "flex", flexDirection: "column", gap: 12, padding: "24px 16px" }}
    >
      <Skeleton fullWidth height={140} radius={12} />
      <Skeleton fullWidth height={200} radius={12} />
      <Skeleton fullWidth height={160} radius={12} />
    </div>
  );

  const field = (label: string, key: keyof Profile, opts?: { placeholder?: string; type?: string }) => (
    <div>
      <label htmlFor={`profile-${String(key)}`} className="label">{label}</label>
      <input id={`profile-${String(key)}`}
        className="input"
        type={opts?.type ?? "text"}
        placeholder={opts?.placeholder}
        value={profile[key] as string ?? ""}
        onChange={e => set(key, e.target.value)}
      />
    </div>
  );

  return (
    <>
      <div className="page-header">

        <h1>Einstellungen</h1>
      </div>

      <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 16, paddingBottom: 40, maxWidth: 960, margin: "0 auto" }}>

        {/* Firmen-/Admin-Panel — mobil sonst nicht erreichbar (Sidebar ausgeblendet) */}
        <AdminPanelLinks />

        {/* App installieren — ersetzt das schwebende (nur Handy, nicht wenn schon installiert) */}
        <InstallPrompt />

        {/* ── Firmendaten ── */}
        <div className="card">
          <div className="label" style={{ marginBottom: 6, fontSize: 12 }}>
            Firmendaten
          </div>
          <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 14 }}>
            Diese Angaben erscheinen im Briefkopf deiner Urlaubsanträge und Monatsberichte (PDF).
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {firmaBk ? (
              <div style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 14px", borderRadius: 10, background: "var(--surface2)", border: "1px solid var(--border)" }}>
                {firmaBk.logo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={firmaBk.logo} alt="Firmenlogo" style={{ maxHeight: 44, maxWidth: 90, objectFit: "contain", background: "white", padding: 4, borderRadius: 6, flexShrink: 0 }} />
                )}
                <div style={{ fontSize: 14, lineHeight: 1.5, minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{firmaBk.name}</div>
                  {(firmaBk.strasse || firmaBk.plz || firmaBk.ort) && (
                    <div style={{ color: "var(--muted)" }}>{[firmaBk.strasse, [firmaBk.plz, firmaBk.ort].filter(Boolean).join(" ")].filter(Boolean).join(", ")}</div>
                  )}
                  {firmaBk.telefon && <div style={{ color: "var(--muted)" }}>{firmaBk.telefon}</div>}
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    {isChef
                      ? <>Gilt für das ganze Team. <a href="/company/firmendaten" style={{ color: "var(--accent2)", fontWeight: 600 }}>Im Firmen-Panel bearbeiten →</a></>
                      : "Wird von deiner Firma verwaltet."}
                  </div>
                  {membership.data?.isCompanyEmployee && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(
                          `Firma „${firmaBk.name}" verlassen?\n\n` +
                          "• Dein Konto und deine Daten bleiben — du arbeitest als Einzelperson weiter.\n" +
                          "• Die Firma sieht weiterhin deine Daten aus der Zeit der Zugehörigkeit (Aufbewahrungspflicht).\n" +
                          "• Rückgängig nur über eine neue Einladung der Firma.",
                        )) return;
                        const res = await fetch("/api/company/leave", { method: "POST" }).catch(() => null);
                        if (res?.ok) { window.location.href = "/dashboard"; return; }
                        const j = await res?.json().catch(() => ({})) as { error?: string } | undefined;
                        alert(j?.error ?? "Austritt fehlgeschlagen — bitte mit Internet erneut versuchen.");
                      }}
                      style={{
                        marginTop: 10, minHeight: 44, padding: "0 14px", borderRadius: 10, cursor: "pointer",
                        background: "transparent", color: "var(--orange)", fontSize: 12, fontWeight: 600,
                        border: "1px solid color-mix(in srgb, var(--orange) 35%, transparent)",
                        fontFamily: "var(--font-sans),sans-serif",
                      }}
                    >
                      Firma verlassen
                    </button>
                  )}
                </div>
              </div>
            ) : (<>
            {field("Firmenname", "company_name", { placeholder: "z.B. Mustermann Sanitär GmbH" })}

            {/* Adresse — 3 Felder in einer Zeile (Straße, PLZ, Ort) */}
            <div>
              <label className="label">Firmenadresse</label>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1.5fr", gap: 8 }}>
                <input
                  className="input"
                  placeholder="Musterstraße 1" aria-label="Firmenadresse: Straße"
                  value={profile.firma_strasse}
                  onChange={e => set("firma_strasse", e.target.value)}
                />
                <input
                  className="input"
                  placeholder="10115" aria-label="Firmenadresse: PLZ"
                  value={profile.firma_plz}
                  onChange={e => set("firma_plz", e.target.value)}
                />
                <input
                  className="input"
                  placeholder="Berlin" aria-label="Firmenadresse: Ort"
                  value={profile.firma_ort}
                  onChange={e => set("firma_ort", e.target.value)}
                />
              </div>
            </div>

            {field("Firma Telefon (optional)", "firma_telefon", { placeholder: "z.B. 030 12345678" })}
            </>)}

            {/* Bundesland selector */}
            <div>
              <label htmlFor="profile-bundesland" className="label">Bundesland (für Feiertage)</label>
              <select id="profile-bundesland"
                className="input"
                value={profile.bundesland}
                onChange={e => set("bundesland", e.target.value)}
                style={{ appearance: "none" }}
              >
                {Object.entries(BUNDESLAENDER).map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
            </div>

            {/* Logo upload (nur ohne Firma) */}
            {!firmaBk && <div>
              <label className="label">Firmenlogo</label>
              {profile.logo_data ? (
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={profile.logo_data}
                    alt="Firmenlogo"
                    style={{ maxHeight: 48, maxWidth: 120, objectFit: "contain", background: "white", padding: 4, borderRadius: 6, border: "1px solid var(--border)" }}
                  />
                  <button
                    type="button"
                    onClick={() => set("logo_data", null)}
                    style={{
                      padding: "6px 10px", borderRadius: 6, border: "1px solid var(--red)",
                      background: "transparent", color: "var(--red)",
                      fontFamily: "var(--font-sans),sans-serif", fontSize: 12, fontWeight: 600, cursor: "pointer",
                    }}
                  >
                    Entfernen
                  </button>
                </div>
              ) : (
                <label style={{
                  display: "flex", alignItems: "center", gap: 10,
                  border: "2px dashed var(--border)", borderRadius: 10,
                  padding: "12px 14px", cursor: "pointer",
                }}>
                  <span style={{ fontSize: 22 }}><Icon name="tag" /></span>
                  <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>Logo hochladen (PNG / JPG)</span>
                  <input type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display: "none" }} onChange={handleLogoUpload} />
                </label>
              )}
            </div>}
          </div>
        </div>

        {/* ── Mitarbeiter ── */}
        <div className="card">
          <div className="label" style={{ marginBottom: 12, fontSize: 12 }}>
            Mitarbeiterdaten
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="settings-grid-3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {field("Vorname",  "vorname",  { placeholder: "z.B. Max" })}
              {field("Nachname", "nachname", { placeholder: "z.B. Mustermann" })}
            </div>
            <div className="settings-grid-3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {field("Personal-Nr.", "personal_nr",    { placeholder: "z.B. 12345" })}
              {field("Eintrittsdatum", "eintrittsdatum", { placeholder: "TT.MM.JJJJ" })}
            </div>
            <div className="settings-grid-3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {field("Abteilung",    "abteilung",    { placeholder: "z.B. Installation" })}
              {field("Vorgesetzte/r","vorgesetzter", { placeholder: "z.B. Erika Mustermann" })}
            </div>
            {field("E-Mail", "email", { placeholder: "name@firma.de", type: "email" })}
          </div>
        </div>

        {/* ── Unterschrift (nur Zeichnen) ── */}
        <div className="card">
          <div className="label" style={{ marginBottom: 12, fontSize: 12 }}>
            Unterschrift
          </div>

          <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden", background: "white" }}>
            <SignatureCanvas
              ref={sigRef}
              canvasProps={{ width: 340, height: 120, style: { width: "100%", height: 120, cursor: "crosshair", touchAction: "none" } }}
              backgroundColor="white"
            />
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button onClick={handleClearSignature} style={{
              flex: 1, padding: "8px", borderRadius: 6, border: "1px solid var(--red)",
              background: "transparent", color: "var(--red)",
              fontFamily: "var(--font-sans),sans-serif", fontSize: 12, fontWeight: 600, cursor: "pointer",
            }}>Löschen</button>
            <button onClick={handleSaveSignature} style={{
              flex: 1, padding: "8px", borderRadius: 6, border: "1px solid var(--green)",
              background: "transparent", color: "var(--green)",
              fontFamily: "var(--font-sans),sans-serif", fontSize: 12, fontWeight: 600, cursor: "pointer",
            }}>Übernehmen</button>
          </div>

          {sigSaved && profile.signature_data && (
            <div style={{ marginTop: 10 }}>
              <div style={{ fontSize: 12, color: "var(--green)", fontWeight: 600, marginBottom: 4 }}>Unterschrift gespeichert</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.signature_data}
                alt="Unterschrift"
                style={{ maxWidth: 200, maxHeight: 80, border: "1px solid var(--border)", borderRadius: 6, background: "white", padding: 4 }}
              />
            </div>
          )}
        </div>

        <ChefEinladenCard />
        <InviteColleaguesCard />

        {/* E-Mail Nachrichten */}
        <div id="digest" className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>E-Mail Nachrichten</h2>
          <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 14 }}>
            Optionale E-Mails von Stundly. Kannst du jederzeit ändern.
          </p>

          <label
            style={{
              display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
              background: "var(--surface2)", borderRadius: 10, cursor: "pointer",
              border: `1px solid ${profile.weekly_digest_enabled ? "color-mix(in srgb, var(--accent2) 40%, transparent)" : "var(--border)"}`,
              marginBottom: 8,
            }}
          >
            <input
              type="checkbox"
              checked={profile.weekly_digest_enabled}
              onChange={(e) => setProfile((p) => ({ ...p, weekly_digest_enabled: e.target.checked }))}
              style={{ width: 18, height: 18, accentColor: "var(--accent)", flexShrink: 0 }}
              aria-label="Weekly digest opt-in"
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>
                Wochenüberblick
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2, lineHeight: 1.5 }}>
                Jeden Montag um 06:00 eine Zusammenfassung der letzten Woche —
                Arbeitszeit, Urlaub, Notdienst und wichtige Compliance-Hinweise
                (§3 ArbZG, §3 EntgFG). Kein Spam.
              </div>
            </div>
          </label>

          <label
            style={{
              display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
              background: "var(--surface2)", borderRadius: 10, cursor: "pointer",
              border: `1px solid ${profile.monthly_report_enabled ? "color-mix(in srgb, var(--accent2) 40%, transparent)" : "var(--border)"}`,
            }}
          >
            <input
              type="checkbox"
              checked={profile.monthly_report_enabled}
              onChange={(e) => setProfile((p) => ({ ...p, monthly_report_enabled: e.target.checked }))}
              style={{ width: 18, height: 18, accentColor: "var(--accent)", flexShrink: 0 }}
              aria-label="Monthly report opt-in"
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>
                Monatsbericht
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2, lineHeight: 1.5 }}>
                Am 1. jedes Monats um 06:00 die Zusammenfassung des Vormonats —
                mit Direkt-Link zum PDF-Export für deinen Steuerberater.
              </div>
            </div>
          </label>

          {reminders !== null && (
            <label
              style={{
                display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                background: "var(--surface2)", borderRadius: 10, cursor: "pointer",
                border: `1px solid ${reminders ? "color-mix(in srgb, var(--accent2) 40%, transparent)" : "var(--border)"}`,
                marginTop: 8,
              }}
            >
              <input
                type="checkbox"
                checked={reminders}
                onChange={(e) => setReminders(e.target.checked)}
                style={{ width: 18, height: 18, accentColor: "var(--accent)", flexShrink: 0 }}
                aria-label="Erinnerungen"
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>
                  Erinnerungen
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2, lineHeight: 1.5 }}>
                  Eine kurze Mail, wenn du länger als 14 Tage nichts eingetragen hast —
                  damit keine Überstunden oder Notdienste verloren gehen.
                </div>
              </div>
            </label>
          )}
        </div>

        {/* Save */}
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saving}
          style={{ width: "100%", padding: "14px" }}
        >
          {saved ? "Gespeichert!" : saving ? "Speichert…" : "Einstellungen speichern"}
        </button>
        {saveError && (
          <div style={{
            padding: "10px 14px",
            background: "color-mix(in srgb, var(--red) 12%, transparent)",
            border: "1px solid color-mix(in srgb, var(--red) 30%, transparent)",
            color: "var(--red)",
            borderRadius: 6,
            fontSize: 12,
            lineHeight: 1.6,
          }}>
            <strong>Speichern fehlgeschlagen:</strong> {saveError}
            {/column.*does not exist|firma_/.test(saveError) && (
              <>
                <br />
                <small style={{ color: "var(--muted)" }}>
                  Hinweis: Es fehlt die Datenbank-Migration <code>014_firma_adresse.sql</code> in Supabase.
                  Bitte den SQL-Inhalt im Supabase SQL-Editor ausführen.
                </small>
              </>
            )}
          </div>
        )}

        {/* ── Navigation (Notdienst-Adressen) ── */}
        <NavigationAppCard />

        {/* ── Monatsbefüllung & Berichte ── */}
        <AutoFillReports />

        {/* ── Import aus alter App ── */}
        <div className="card">
          <div className="label" style={{ marginBottom: 8 }}>Daten importieren</div>
          <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 12 }}>
            Übernimm deine Daten aus der alten Offline-App
            (<code style={{ background: "var(--surface2)", padding: "1px 5px", borderRadius: 3, fontSize: 12 }}>arbeitszeit_backup_*.json</code>).
            Tage werden zusammengeführt (existierende Tage bleiben erhalten und werden aktualisiert),
            Notdienst-Einträge werden hinzugefügt.
          </p>

          <label style={{
            display: "flex", alignItems: "center", gap: 10,
            border: "2px dashed var(--border)", borderRadius: 10,
            padding: "12px 14px", cursor: "pointer",
          }}>
            <span style={{ fontSize: 22 }}><Icon name="folder" /></span>
            <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>
              JSON-Datei wählen…
            </span>
            <input
              ref={importFileRef}
              type="file"
              accept="application/json,.json"
              style={{ display: "none" }}
              onChange={handleImportFile}
            />
          </label>

          {importError && (
            <div style={{
              marginTop: 12,
              background: "color-mix(in srgb, var(--red) 10%, transparent)",
              border: "1px solid color-mix(in srgb, var(--red) 30%, transparent)",
              color: "var(--red)",
              borderRadius: 6, padding: "10px 12px", fontSize: 12,
            }}>
              {importError}
            </div>
          )}

          {importResult && (
            <div style={{
              marginTop: 12,
              background: "color-mix(in srgb, var(--green) 10%, transparent)",
              border: "1px solid color-mix(in srgb, var(--green) 30%, transparent)",
              color: "var(--green)",
              borderRadius: 6, padding: "10px 12px", fontSize: 12,
            }}>
              {importResult}
            </div>
          )}

          {importPreview && (
            <div style={{
              marginTop: 14,
              background: "var(--surface2)",
              borderRadius: 10,
              padding: 14,
            }}>
              <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 10 }}>
                Vorschau
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
                <div style={{ textAlign: "center", background: "var(--surface)", borderRadius: 6, padding: "8px 6px" }}>
                  <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 2 }}>TAGE</div>
                  <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 18, fontWeight: 600, color: "var(--accent2)" }}>{importPreview.preview.totalDays}</div>
                </div>
                <div style={{ textAlign: "center", background: "var(--surface)", borderRadius: 6, padding: "8px 6px" }}>
                  <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, marginBottom: 2 }}>NOTDIENST</div>
                  <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 18, fontWeight: 600, color: "var(--orange)" }}>{importPreview.preview.totalNd}</div>
                </div>
              </div>

              <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10 }}>
                Zeitraum: <strong style={{ color: "var(--text)" }}>{importPreview.preview.earliestDate ?? "—"}</strong> bis <strong style={{ color: "var(--text)" }}>{importPreview.preview.latestDate ?? "—"}</strong>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4, marginBottom: 14 }}>
                {(Object.entries(importPreview.preview.byDayType) as [string, number][]).map(([t, count]) => (
                  count > 0 ? (
                    <div key={t} style={{ background: "var(--surface)", borderRadius: 6, padding: "5px 8px", fontSize: 12 }}>
                      <span style={{ color: "var(--muted)" }}>{t}: </span>
                      <strong style={{ color: "var(--text)" }}>{count}</strong>
                    </div>
                  ) : null
                ))}
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => { setImportPreview(null); if (importFileRef.current) importFileRef.current.value = ""; }}
                  style={{
                    flex: 1, padding: "10px 12px",
                    background: "transparent", border: "1px solid var(--border)",
                    borderRadius: 6, color: "var(--muted)",
                    fontFamily: "var(--font-sans),sans-serif", fontSize: 12, fontWeight: 600, cursor: "pointer",
                  }}
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={() => void handleImportConfirm()}
                  disabled={importing}
                  className="btn btn-primary"
                  style={{ flex: 2, padding: "10px 12px", fontSize: 12 }}
                >
                  {importing ? "Importiere..." : `✓ ${importPreview.preview.totalDays + importPreview.preview.totalNd} Einträge importieren`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Datenschutz & Konto (DSGVO Export / Löschung) ── */}
        <PrivacyAccountCard />

        {/* ── Abo kündigen (§ 312k BGB: Schaltfläche genau so beschriftet) ── */}
        <div className="card">
          <div className="label" style={{ marginBottom: 8 }}>Abo & Vertrag</div>
          <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 12 }}>
            Plus, Team oder Unternehmen kündigen. Für Basic und die kostenlose Testzeit musst du nichts kündigen.
          </p>
          <Link href="/kuendigen" className="btn" style={{
            display: "block", width: "100%", padding: "12px", textAlign: "center", textDecoration: "none",
            background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--text)",
            borderRadius: 10, fontSize: 14, fontWeight: 600,
          }}>
            Verträge hier kündigen
          </Link>
        </div>

        {/* ── Daten zurücksetzen ── */}
        <div className="card" style={{ borderColor: "color-mix(in srgb, var(--red) 30%, transparent)" }}>
          <div className="label" style={{ marginBottom: 8, color: "var(--red)" }}>Daten zurücksetzen</div>
          <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 12 }}>
            Löscht <strong style={{ color: "var(--text)" }}>alle</strong> deine Zeiteinträge,
            Notdienst-Einträge, Urlaubsanträge und Lohnaufzeichnungen. Profil, Lohn-Einstellungen
            und dein Konto bleiben erhalten.
            <br />
            <strong style={{ color: "var(--red)" }}>Diese Aktion kann nicht rückgängig gemacht werden.</strong>
          </p>
          {resetResult && (
            <div style={{
              marginBottom: 12, padding: "10px 12px",
              background: "color-mix(in srgb, var(--green) 12%, transparent)",
              border: "1px solid color-mix(in srgb, var(--green) 30%, transparent)",
              color: "var(--green)", borderRadius: 6, fontSize: 12,
            }}>
              {resetResult}
            </div>
          )}
          <button
            type="button"
            onClick={() => { setResetOpen(true); setResetError(null); setResetText(""); }}
            style={{
              width: "100%", padding: "12px",
              background: "transparent",
              border: "1px solid var(--red)",
              color: "var(--red)",
              borderRadius: 10,
              fontFamily: "var(--font-sans),sans-serif", fontSize: 14, fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Alle Daten zurücksetzen…
          </button>
        </div>

        {/* Modal: Bestätigung */}
        {resetOpen && (
          <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget && !resetBusy) setResetOpen(false); }}>
            <div ref={resetRef} className="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="reset-title" style={{ maxWidth: 480 }}>
              <div style={{ fontSize: 40, textAlign: "center", marginBottom: 12 }}><Icon name="alert" /></div>
              <h2 id="reset-title" style={{ fontSize: 18, fontWeight: 600, textAlign: "center", marginBottom: 12 }}>
                Wirklich alle Daten löschen?
              </h2>
              <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.7, marginBottom: 18, textAlign: "center" }}>
                Alle Zeiteinträge, Notdienst-Einträge, Urlaubsanträge und Lohnaufzeichnungen
                werden <strong style={{ color: "var(--red)" }}>unwiderruflich</strong> gelöscht.
                <br />
                Dein Profil, Lohn-Einstellungen und dein Konto bleiben bestehen.
              </p>
              <label htmlFor="reset-confirm" style={{ display: "block", fontSize: 12, color: "var(--text)", fontWeight: 600, marginBottom: 6 }}>
                Tippe <code style={{ background: "var(--surface2)", padding: "2px 8px", borderRadius: 6, color: "var(--red)" }}>LÖSCHEN</code> ein, um fortzufahren:
              </label>
              <input
                id="reset-confirm"
                className="input"
                value={resetText}
                onChange={(e) => setResetText(e.target.value)}
                placeholder="LÖSCHEN"
                autoComplete="off"
                spellCheck={false}
                style={{ marginBottom: 12 }}
              />
              {resetError && (
                <div style={{
                  marginBottom: 12, padding: "10px 12px",
                  background: "color-mix(in srgb, var(--red) 12%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--red) 30%, transparent)",
                  color: "var(--red)", borderRadius: 6, fontSize: 12,
                }}>
                  {resetError}
                </div>
              )}
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setResetOpen(false)}
                  disabled={resetBusy}
                  style={{
                    flex: 1, padding: "12px",
                    background: "transparent",
                    border: "1px solid var(--border)",
                    color: "var(--muted)",
                    borderRadius: 10,
                    fontFamily: "var(--font-sans),sans-serif", fontSize: 14, fontWeight: 600,
                    cursor: resetBusy ? "not-allowed" : "pointer",
                  }}
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={() => void handleResetData()}
                  disabled={resetBusy || resetText !== "LÖSCHEN"}
                  style={{
                    flex: 1, padding: "12px",
                    background: resetText === "LÖSCHEN" ? "var(--red)" : "color-mix(in srgb, var(--red) 30%, transparent)",
                    border: "1px solid var(--red)",
                    color: "var(--on-accent)",
                    borderRadius: 10,
                    fontFamily: "var(--font-sans),sans-serif", fontSize: 14, fontWeight: 600,
                    cursor: (resetBusy || resetText !== "LÖSCHEN") ? "not-allowed" : "pointer",
                    opacity: (resetBusy || resetText !== "LÖSCHEN") ? 0.6 : 1,
                  }}
                >
                  {resetBusy ? "Löscht..." : "Endgültig löschen"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Abmelden ── */}
        <button
          onClick={handleLogout}
          style={{
            width: "100%",
            padding: "14px",
            marginTop: 8,
            borderRadius: 10,
            border: "1px solid var(--red)",
            background: "transparent",
            color: "var(--red)",
            fontFamily: "var(--font-sans),sans-serif",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Abmelden
        </button>

        {/* Version footer */}
        <div style={{
          textAlign: "center",
          fontSize: 12,
          color: "var(--muted)",
          marginTop: 14,
          fontFamily: "var(--font-sans),sans-serif",
        }}>
          {STUNDLY_VERSION_LABEL}
        </div>

      </div>
    </>
  );
}
