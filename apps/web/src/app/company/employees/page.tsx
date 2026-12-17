"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useModalA11y } from "@/hooks/useModalA11y";

interface EmployeeSummary {
  user_id:         string;
  full_name:       string | null;
  email:           string | null;
  role:            string;
  is_active:       boolean;
  last_seen_at:    string | null;
  deleted_at:      string | null;
  monthlyMinutes:  number;
  workDays:        number;
  vacationDays:    number;
  sickDays:        number;
  /** Abschluss des Vormonats (Migration 033) */
  prevMonthStatus?: "submitted" | "approved" | null;
  /** false = Chef ohne eigene Einträge im Vormonat → kein Abschluss-Status (team-summary) */
  countsPrevMonth?: boolean;
}

interface FormerEmployee {
  user_id:     string;
  full_name:   string | null;
  email:       string | null;
  left_at:     string;
  left_reason: string | null;
}

interface Invitation {
  id:         string;
  email:      string;
  role:       string;
  status:     string;
  expires_at: string;
  created_at: string;
  token:      string;
}

/** Einladungslink für ein bestehendes Konto (Öffnen → "Anmelden" → Beitritt) */
function joinLink(token: string): string {
  return `${window.location.origin}/join/${token}`;
}

function fmtMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export default function EmployeesPage() {
  const [employees, setEmployees]     = useState<EmployeeSummary[]>([]);
  const [deletedEmployees, setDeletedEmployees] = useState<EmployeeSummary[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);
  const [formerEmployees, setFormerEmployees] = useState<FormerEmployee[]>([]);
  const [showFormer, setShowFormer] = useState(false);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [companyId, setCompanyId]     = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole]   = useState<"employee" | "company_admin">("employee");
  const [inviteName, setInviteName]   = useState("");
  const [invitePwd, setInvitePwd]     = useState("");
  const [loading, setLoading]         = useState(true);
  const [inviting, setInviting]       = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const [success, setSuccess]         = useState<string | null>(null);
  const [created, setCreated]         = useState<{ email: string; password: string; name: string } | null>(null);
  // Bestehendes Konto per Link einladen
  const [linkEmail, setLinkEmail]     = useState("");
  const [linkBusy, setLinkBusy]       = useState(false);
  const [linkError, setLinkError]     = useState<string | null>(null);
  const [newLink, setNewLink]         = useState<{ email: string; url: string } | null>(null);
  const [copied, setCopied]           = useState<string | null>(null);
  const createdRef = useModalA11y<HTMLDivElement>({ onClose: () => setCreated(null), active: !!created });

  async function copyLink(url: string) {
    try { await navigator.clipboard.writeText(url); }
    catch { setLinkError("Kopieren nicht möglich — Link bitte markieren und manuell kopieren."); return; }
    setCopied(url);
    setTimeout(() => setCopied((c) => (c === url ? null : c)), 2000);
  }

  function genPassword(): string {
    // 12 char: A-Z + a-z + 0-9 + special — easy to type
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghjkmnpqrstuvwxyz";
    let pwd = "";
    const buf = new Uint32Array(12);
    crypto.getRandomValues(buf);
    for (const n of buf) pwd += chars[n % chars.length];
    // Passwort-Regel (lib/validation/password): mindestens eine Zahl
    if (!/[0-9]/.test(pwd)) pwd = pwd.slice(0, 11) + "23456789"[buf[0]! % 8];
    return pwd;
  }

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from("profiles").select("company_id").eq("user_id", user.id).single();

    if (!profile?.company_id) {
      setError("Deinem Konto ist keine Firma zugeordnet.");
      setLoading(false);
      return;
    }
    setCompanyId(profile.company_id);

    // Team summary — includeDeleted=true ile soft-deleted da gelir, frontend ayırır
    const [summaryRes, { data: invs }] = await Promise.all([
      fetch("/api/company/team-summary?includeDeleted=true"),
      supabase.from("invitations")
        .select("*")
        .eq("company_id", profile.company_id)
        .order("created_at", { ascending: false }),
    ]);

    if (summaryRes.ok) {
      const summary = await summaryRes.json();
      const all: EmployeeSummary[] = summary.employees ?? [];
      setEmployees(all.filter(e => !e.deleted_at));
      setDeletedEmployees(all.filter(e => e.deleted_at));
      setFormerEmployees(summary.former ?? []);
    } else {
      setError("Mitarbeiterliste konnte nicht geladen werden — bitte Seite neu laden.");
    }
    setInvitations(invs ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setInviting(true);
    setError(null);
    setSuccess(null);

    let res: Response;
    let json: { error?: string };
    try {
      res = await fetch("/api/company/employees/create", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          email:     inviteEmail,
          password:  invitePwd,
          full_name: inviteName,
          role:      inviteRole,
        }),
      });
      json = await res.json().catch(() => ({}));
    } catch {
      setError("Netzwerkfehler — Mitarbeiter konnte nicht erstellt werden.");
      setInviting(false);
      return;
    }

    if (!res.ok) {
      setError(res.status === 409
        ? "Diese E-Mail hat schon ein Stundly-Konto — lade sie unten per Einladungslink ein."
        : json.error ?? "Mitarbeiter konnte nicht erstellt werden");
      setInviting(false);
      return;
    }

    // Başarılı — şifreyi modal'da göster (admin mitarbeiter'a güvenli iletir)
    setCreated({ email: inviteEmail, password: invitePwd, name: inviteName });
    setInviteEmail("");
    setInviteName("");
    setInvitePwd("");
    setInviteRole("employee");
    load();
    setInviting(false);
  }

  async function handleInviteLink(e: React.FormEvent) {
    e.preventDefault();
    setLinkBusy(true);
    setLinkError(null);
    setNewLink(null);
    const res = await fetch("/api/company/invitations", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ email: linkEmail }),
    });
    const json = await res.json().catch(() => ({}));
    setLinkBusy(false);
    if (!res.ok) {
      setLinkError(json.error ?? "Einladung konnte nicht erstellt werden.");
      return;
    }
    setNewLink({ email: json.email, url: joinLink(json.token) });
    setLinkEmail("");
    load();
  }

  async function revokeInvitation(id: string) {
    const supabase = createClient();
    const { error: revErr } = await supabase.from("invitations").update({ status: "revoked" }).eq("id", id);
    if (revErr) { console.error("Einladung widerrufen:", revErr); setLinkError("Einladung konnte nicht widerrufen werden. Bitte erneut versuchen."); return; }
    load();
  }

  /** POST {userId} an eine Mitarbeiter-Route; Fehler (auch Netzwerk) landen in `error`. true = Erfolg. */
  async function postUser(path: string, userId: string, failMsg: string): Promise<boolean> {
    setError(null);
    try {
      const res = await fetch(path, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? failMsg);
        return false;
      }
      return true;
    } catch {
      setError("Netzwerkfehler — " + failMsg);
      return false;
    }
  }

  async function toggleEmployee(userId: string) {
    if (!(await postUser("/api/company/employees/toggle", userId, "Aktion fehlgeschlagen"))) return;
    // Liste sofort anpassen, danach mit dem Server abgleichen
    setEmployees((l) => l.map((e) => (e.user_id === userId ? { ...e, is_active: !e.is_active } : e)));
    void load();
  }

  async function deleteEmployee(userId: string, name: string) {
    if (!confirm(`„${name}" wirklich löschen?\n\n${name} kann sich nicht mehr anmelden. Die Zeitdaten bleiben erhalten und erscheinen weiter in Lohn und Berichten der Monate bis zur Löschung. Du kannst den Mitarbeiter später wiederherstellen.`)) {
      return;
    }
    if (!(await postUser("/api/company/employees/delete", userId, "Löschen fehlgeschlagen"))) return;
    const gone = employees.find((e) => e.user_id === userId);
    setEmployees((l) => l.filter((e) => e.user_id !== userId));
    if (gone) setDeletedEmployees((l) => [{ ...gone, is_active: false, deleted_at: new Date().toISOString() }, ...l]);
    void load();
  }

  async function removeEmployee(userId: string, name: string) {
    if (!confirm(
      `„${name}" aus dem Team entfernen?\n\n` +
      `• ${name} behält das Konto und die eigenen Daten und arbeitet als Einzelperson weiter.\n` +
      `• Du siehst die Daten aus der Zeit der Firmenzugehörigkeit weiterhin (Ehemalige, Berichte, Lohn).\n` +
      `• Offene Notdienst-Zahlungen vorher abschließen — danach ist nur noch Ansicht möglich.`,
    )) return;
    if (!(await postUser("/api/company/employees/remove", userId, "Entfernen fehlgeschlagen"))) return;
    setEmployees((l) => l.filter((e) => e.user_id !== userId));
    void load();
  }

  async function restoreEmployee(userId: string) {
    if (!(await postUser("/api/company/employees/restore", userId, "Wiederherstellen fehlgeschlagen"))) return;
    const back = deletedEmployees.find((e) => e.user_id === userId);
    setDeletedEmployees((l) => l.filter((e) => e.user_id !== userId));
    if (back) setEmployees((l) => [...l, { ...back, is_active: true, deleted_at: null }]);
    void load();
  }

  if (loading) return <div style={{ color: "var(--muted)", padding: 32 }}>Laden...</div>;

  const monthName = new Date().toLocaleDateString("de-DE", { month: "long" });
  const prevMonthName = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.toLocaleDateString("de-DE", { month: "short" }); })();

  return (
    <div>
      <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 6 }}>Mitarbeiter</h1>
      <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 32 }}>
        Team verwalten und Stunden im Blick behalten · {monthName}
      </p>

      {/* Direkt erstellen */}
      <div className="card" style={{ padding: "24px", marginBottom: 32 }}>
        <h2 style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>Mitarbeiter direkt erstellen</h2>
        <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 16 }}>
          Du legst ein vorläufiges Passwort fest. Beim ersten Login muss der Mitarbeiter es ändern.
        </p>
        <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              className="input" type="text" value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Vor- und Nachname"
              required
              style={{ flex: 2, minWidth: 180 }}
            />
            <select
              className="input"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as "employee" | "company_admin")}
              style={{ flex: 1, minWidth: 130 }}
            >
              <option value="employee">Mitarbeiter</option>
              <option value="company_admin">Admin</option>
            </select>
          </div>
          <input
            className="input" type="email" value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="mitarbeiter@firma.de"
            required
          />
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="input" type="text" value={invitePwd}
              onChange={(e) => setInvitePwd(e.target.value)}
              placeholder="Temporäres Passwort (min. 8 Zeichen, mit Zahl)"
              required
              minLength={8}
              style={{ flex: 1, fontFamily: "var(--font-sans),sans-serif" }}
            />
            <button
              type="button"
              onClick={() => setInvitePwd(genPassword())}
              className="btn"
              style={{ whiteSpace: "nowrap", fontSize: 12 }}
              title="Sicheres Passwort generieren"
            >
              ⟲ Generieren
            </button>
          </div>
          <button className="btn btn-primary" type="submit" disabled={inviting}>
            {inviting ? "Wird erstellt..." : "+ Mitarbeiter erstellen"}
          </button>
        </form>
        {error && <p style={{ color: "var(--red)", fontSize: 12, marginTop: 8 }}>{error}</p>}
        {success && <p style={{ color: "var(--green)", fontSize: 12, marginTop: 8 }}>{success}</p>}
      </div>

      {/* Bestehendes Konto per Link einladen */}
      <div className="card" style={{ padding: "24px", marginBottom: 32 }}>
        <h2 style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>Bestehendes Stundly-Konto einladen</h2>
        <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 16 }}>
          Für Personen, die schon ein Konto haben. Du bekommst einen Link zum Weitergeben (z. B. per WhatsApp).
          Die Person öffnet ihn, tippt „Anmelden“ und meldet sich mit genau dieser E-Mail an.
          Ist sie in einer anderen Firma, wechselt sie damit in deine. Der Link gilt 7 Tage, einmalig.
        </p>
        <form onSubmit={handleInviteLink} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            className="input" type="email" value={linkEmail}
            onChange={(e) => setLinkEmail(e.target.value)}
            placeholder="email@beispiel.de" aria-label="E-Mail des bestehenden Kontos"
            required style={{ flex: 1, minWidth: 200 }}
          />
          <button className="btn btn-primary" type="submit" disabled={linkBusy} style={{ whiteSpace: "nowrap" }}>
            {linkBusy ? "Bitte warten..." : "Einladungslink erstellen"}
          </button>
        </form>
        {linkError && <p style={{ color: "var(--red)", fontSize: 12, marginTop: 8 }}>{linkError}</p>}
        {newLink && (
          <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: "var(--surface2)", border: "1px solid var(--border)" }}>
            <div style={{ fontSize: 12, marginBottom: 6 }}>Link für <strong>{newLink.email}</strong>:</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <code data-testid="invite-link" style={{ flex: 1, minWidth: 0, fontSize: 12, overflowWrap: "anywhere" }}>{newLink.url}</code>
              <button type="button" className="btn" style={{ fontSize: 12, whiteSpace: "nowrap" }} onClick={() => copyLink(newLink.url)}>
                {copied === newLink.url ? "✓ Kopiert" : "Link kopieren"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Erfolgs-Modal: Passwort anzeigen + kopieren */}
      {created && (
        <div
          onClick={(e) => e.target === e.currentTarget && setCreated(null)}
          style={{
            position: "fixed", inset: 0, background: "rgba(27,33,39,0.6)", zIndex: 200,
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 20,
          }}
        >
          {/* aria-modal: blendet Cookie-Banner + schwebende Knöpfe aus (globals.css) */}
          <div ref={createdRef} role="dialog" aria-modal="true" aria-labelledby="created-title" style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: 10, padding: "24px 22px", maxWidth: 440, width: "100%",
            boxShadow: "0 12px 40px rgba(27,33,39,0.5)",
          }}>
            <div style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              width: 44, height: 44, borderRadius: "50%",
              background: "color-mix(in srgb, var(--green) 18%, transparent)",
              color: "var(--green)", fontSize: 22, fontWeight: 600, marginBottom: 14,
            }}>✓</div>
            <h2 id="created-title" style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>
              Mitarbeiter erstellt
            </h2>
            <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 18, lineHeight: 1.6 }}>
              Teile diese Zugangsdaten <strong style={{ color: "var(--text)" }}>sicher</strong> mit
              {" "}<strong style={{ color: "var(--text)" }}>{created.name}</strong>.
              Sie erscheinen nur jetzt — beim ersten Login wird ein neues Passwort gesetzt.
            </p>

            <div style={{
              background: "var(--surface2)", border: "1px solid var(--border)",
              borderRadius: 10, padding: "12px 14px", marginBottom: 8,
              display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8,
            }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>EMAIL</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {created.email}
                </div>
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(created.email)}
                className="btn" style={{ fontSize: 12, padding: "5px 10px", flexShrink: 0 }}
              >Kopieren</button>
            </div>
            <div style={{
              background: "var(--surface2)", border: "1px solid var(--border)",
              borderRadius: 10, padding: "12px 14px", marginBottom: 18,
              display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8,
            }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>Passwort</div>
                <div style={{ fontSize: 16, fontWeight: 600, marginTop: 2, fontFamily: "var(--font-sans),sans-serif", color: "var(--accent2)" }}>
                  {created.password}
                </div>
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(created.password)}
                className="btn" style={{ fontSize: 12, padding: "5px 10px", flexShrink: 0 }}
              >Kopieren</button>
            </div>

            <button
              onClick={() => {
                const text = `Stundly-Zugang für ${created.name}\nE-Mail: ${created.email}\nPasswort: ${created.password}\n\nBeim ersten Login musst du ein neues Passwort setzen.`;
                void navigator.clipboard.writeText(text)
                  .then(() => setSuccess("Zugangsdaten in Zwischenablage kopiert."))
                  .catch(() => setError("Kopieren nicht möglich — Zugangsdaten bitte manuell kopieren."));
              }}
              className="btn" style={{ width: "100%", fontSize: 12, marginBottom: 8 }}
            >
              Alles kopieren (für WhatsApp / SMS)
            </button>
            <button
              onClick={() => setCreated(null)}
              className="btn btn-primary" style={{ width: "100%" }}
            >
              Fertig
            </button>
          </div>
        </div>
      )}

      {/* Çalışanlar — tıklanabilir liste */}
      <div style={{ marginBottom: 32 }}>
        <h2 style={{ fontWeight: 600, fontSize: 16, marginBottom: 14 }}>
          Aktive Mitarbeiter ({employees.filter(e => e.is_active).length})
        </h2>
        {employees.length === 0 ? (
          <p style={{ color: "var(--muted)", fontSize: 14 }}>Noch keine Mitarbeiter.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {employees.map((emp) => (
              <div
                key={emp.user_id}
                className="card"
                style={{
                  padding: "14px 18px",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 12,
                  opacity: emp.is_active ? 1 : 0.6,
                }}
              >
                {/* Mobil: zu schmal für Name + 3 Buttons → Buttons rutschen in eine eigene Zeile */}
                <Link
                  href={`/company/employees/${emp.user_id}`}
                  style={{
                    flex: "1 1 280px",
                    textDecoration: "none",
                    color: "var(--text)",
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    minWidth: 0,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {emp.full_name ?? emp.email ?? "–"}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {emp.email} · {emp.role === "company_admin" ? "Admin" : "Mitarbeiter"}
                      {emp.last_seen_at && ` · Letzte Aktivität: ${new Date(emp.last_seen_at).toLocaleDateString("de-DE")}`}
                    </div>
                  </div>

                  {/* Bu ay saatler */}
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--accent2)" }}>
                      {fmtMinutes(emp.monthlyMinutes)}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>
                      {emp.workDays}T · {emp.vacationDays} Urlaub · {emp.sickDays} krank
                    </div>
                    {emp.countsPrevMonth !== false && (
                    <div style={{
                      fontSize: 12, fontWeight: 600, marginTop: 2,
                      color: emp.prevMonthStatus === "approved" ? "var(--green)" : emp.prevMonthStatus === "submitted" ? "var(--accent2)" : "var(--muted)",
                    }}>
                      {prevMonthName}: {emp.prevMonthStatus === "approved" ? "freigegeben" : emp.prevMonthStatus === "submitted" ? "eingereicht" : "offen"}
                    </div>
                    )}
                  </div>

                  <span style={{ fontSize: 18, color: "var(--muted)", flexShrink: 0 }}>›</span>
                </Link>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, flexShrink: 0, marginLeft: "auto" }}>
                  <button
                    onClick={() => toggleEmployee(emp.user_id)}
                    className="btn"
                    style={{
                      fontSize: 12, padding: "6px 12px",
                      background: emp.is_active
                        ? "color-mix(in srgb, var(--yellow) 12%, transparent)"
                        : "color-mix(in srgb, var(--green) 12%, transparent)",
                      color: emp.is_active ? "var(--yellow)" : "var(--green)",
                      border: `1px solid ${emp.is_active
                        ? "color-mix(in srgb, var(--yellow) 25%, transparent)"
                        : "color-mix(in srgb, var(--green) 25%, transparent)"}`,
                    }}
                    title={emp.is_active ? "Vorübergehend deaktivieren — Daten bleiben" : "Wieder aktivieren"}
                  >
                    {emp.is_active ? "Deaktivieren" : "Aktivieren"}
                  </button>
                  {emp.role === "employee" && (
                    <button
                      onClick={() => removeEmployee(emp.user_id, emp.full_name ?? emp.email ?? "Mitarbeiter")}
                      className="btn"
                      style={{
                        fontSize: 12, padding: "6px 12px",
                        background: "transparent",
                        color: "var(--orange)",
                        border: "1px solid color-mix(in srgb, var(--orange) 30%, transparent)",
                      }}
                      title="Austritt — Mitarbeiter behält sein Konto, du siehst die Daten aus seiner Zeit weiter"
                    >
                      Entfernen
                    </button>
                  )}
                  <button
                    onClick={() => deleteEmployee(emp.user_id, emp.full_name ?? emp.email ?? "Mitarbeiter")}
                    className="btn"
                    style={{
                      fontSize: 12, padding: "6px 12px",
                      background: "transparent",
                      color: "var(--red)",
                      border: "1px solid color-mix(in srgb, var(--red) 30%, transparent)",
                    }}
                    title="Löschen — Anmeldung gesperrt, Zeitdaten bleiben erhalten"
                  >
                    Löschen
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Ehemalige Mitarbeiter (Migration 042) */}
        {formerEmployees.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <button
              onClick={() => setShowFormer(v => !v)}
              aria-expanded={showFormer}
              style={{
                background: "transparent", border: "none",
                color: "var(--muted)", fontSize: 12, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 6, minHeight: 44,
                fontFamily: "var(--font-sans),sans-serif",
              }}
            >
              {showFormer ? "▾" : "▸"} Ehemalige Mitarbeiter ({formerEmployees.length})
            </button>
          </div>
        )}
        {showFormer && formerEmployees.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
            {formerEmployees.map((emp) => (
              <Link
                key={emp.user_id}
                href={`/company/employees/${emp.user_id}?year=${Number(emp.left_at.slice(0, 4))}&month=${Number(emp.left_at.slice(5, 7))}`}
                className="card"
                style={{
                  padding: "12px 16px", display: "flex", alignItems: "center", gap: 12,
                  textDecoration: "none", color: "inherit",
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {emp.full_name ?? emp.email ?? "–"}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                    {emp.left_reason === "left" ? "selbst ausgetreten" : "entfernt"} am{" "}
                    {new Date(`${emp.left_at}T12:00:00`).toLocaleDateString("de-DE")} · Daten aus der Zeit im Team ansehen
                  </div>
                </div>
                <span style={{ fontSize: 18, color: "var(--muted)", flexShrink: 0 }}>›</span>
              </Link>
            ))}
          </div>
        )}

        {/* Soft-deleted toggle */}
        {deletedEmployees.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <button
              onClick={() => setShowDeleted(v => !v)}
              style={{
                background: "transparent", border: "none",
                color: "var(--muted)", fontSize: 12, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 6,
                fontFamily: "var(--font-sans),sans-serif",
              }}
            >
              {showDeleted ? "▾" : "▸"} Gelöschte Mitarbeiter ({deletedEmployees.length})
            </button>
          </div>
        )}

        {/* Soft-deleted list */}
        {showDeleted && deletedEmployees.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
            {deletedEmployees.map((emp) => (
              <div
                key={emp.user_id}
                className="card"
                style={{
                  padding: "12px 16px",
                  display: "flex", alignItems: "center", gap: 12,
                  opacity: 0.55,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {emp.full_name ?? emp.email ?? "–"}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                    {emp.email} · gelöscht am {emp.deleted_at ? new Date(emp.deleted_at).toLocaleDateString("de-DE") : "—"}
                  </div>
                </div>
                <button
                  onClick={() => restoreEmployee(emp.user_id)}
                  className="btn"
                  style={{
                    fontSize: 12, padding: "6px 12px", flexShrink: 0,
                    background: "color-mix(in srgb, var(--green) 12%, transparent)",
                    color: "var(--green)",
                    border: "1px solid color-mix(in srgb, var(--green) 30%, transparent)",
                  }}
                >
                  Wiederherstellen
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bekleyen davetler */}
      {invitations.filter(i => i.status === "pending").length > 0 && (
        <div>
          <h2 style={{ fontWeight: 600, fontSize: 16, marginBottom: 14 }}>Offene Einladungen</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {invitations.filter(i => i.status === "pending").map((inv) => (
              <div key={inv.id} className="card" style={{ padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{inv.email}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                    Läuft ab: {new Date(inv.expires_at).toLocaleDateString("de-DE")}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                <button
                  onClick={() => copyLink(joinLink(inv.token))}
                  className="btn"
                  style={{ fontSize: 12, padding: "6px 12px" }}
                >
                  {copied === joinLink(inv.token) ? "✓ Kopiert" : "Link kopieren"}
                </button>
                <button
                  onClick={() => revokeInvitation(inv.id)}
                  className="btn"
                  style={{ fontSize: 12, padding: "6px 12px", background: "transparent", color: "var(--muted)", border: "1px solid var(--border)" }}
                >
                  Widerrufen
                </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
