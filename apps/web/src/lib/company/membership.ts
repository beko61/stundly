import type { SupabaseClient } from "@supabase/supabase-js";
import { weekSundayOf } from "@/lib/utils/weekMonth";

/**
 * Firmenzugehörigkeit mit Zeitraum (Migration 042, Tabelle company_memberships).
 *
 * Die Firma sieht Daten eines (auch ehemaligen) Mitarbeiters nur aus dem Zeitraum
 * seiner Zugehörigkeit: [visible_from, left_at]. visible_from null = ohne Untergrenze.
 * Server-Routen laufen mit service_role (RLS greift nicht) → hier filtern.
 */

export interface MemberRange {
  from: string | null;
  to:   string | null;
  /** Beitrittsdatum (joined_at) — ab hier wird der Mitarbeiter in Monatslisten geführt */
  joined?: string | null;
}

export interface MemberAccess {
  ranges:  MemberRange[];
  /** Nicht mehr in der Firma (alle Mitgliedschaften beendet) */
  former:  boolean;
  /** Letztes Austrittsdatum (nur bei former) */
  leftAt:  string | null;
}

type Admin = SupabaseClient;

export function inRanges(date: string, ranges: MemberRange[]): boolean {
  return ranges.some((r) => (r.from === null || date >= r.from) && (r.to === null || date <= r.to));
}

/** Berührt ein Zeitraum (z. B. Monat) eine der Mitgliedschaften? */
export function overlaps(ranges: MemberRange[], first: string, last: string): boolean {
  return ranges.some((r) => (r.from === null || r.from <= last) && (r.to === null || r.to >= first));
}

/** (Nutzer, Datum) → für die Firma sichtbar? Ohne Mitgliedschaftsdaten (Migration fehlt) sichtbar. */
export function visibleFn(access: Map<string, MemberAccess>): (userId: string, date: string) => boolean {
  return (userId, date) => {
    const a = access.get(userId);
    return !a || inRanges(date, a.ranges);
  };
}

/** Zugriffsfenster für mehrere Nutzer einer Firma. Fehlt die Tabelle (Migration 042 noch nicht gelaufen),
 *  gelten aktuelle Mitglieder ohne Einschränkung (bisheriges Verhalten). */
export async function loadMemberAccess(admin: Admin, companyId: string, userIds: string[]): Promise<Map<string, MemberAccess>> {
  const out = new Map<string, MemberAccess>();
  if (userIds.length === 0) return out;

  const { data, error } = await admin
    .from("company_memberships")
    .select("user_id, visible_from, left_at, joined_at")
    .eq("company_id", companyId)
    .in("user_id", userIds);

  if (error) {
    const { data: cur } = await admin.from("profiles").select("user_id").eq("company_id", companyId).in("user_id", userIds);
    for (const p of (cur ?? []) as { user_id: string }[]) {
      out.set(p.user_id, { ranges: [{ from: null, to: null }], former: false, leftAt: null });
    }
    return out;
  }

  for (const row of (data ?? []) as { user_id: string; visible_from: string | null; left_at: string | null; joined_at?: string | null }[]) {
    const a = out.get(row.user_id) ?? { ranges: [], former: true, leftAt: null };
    a.ranges.push(row.joined_at ? { from: row.visible_from, to: row.left_at, joined: row.joined_at } : { from: row.visible_from, to: row.left_at });
    if (row.left_at === null) a.former = false;
    else if (!a.leftAt || row.left_at > a.leftAt) a.leftAt = row.left_at;
    out.set(row.user_id, a);
  }
  for (const a of out.values()) if (!a.former) a.leftAt = null;
  return out;
}

/**
 * Gehört der Mitarbeiter im Zeitraum [first, last] (z. B. Monat) zur Firma — für Monatslisten (Lohn, Berichte, DATEV)?
 * Untergrenze = Beitritt (joined_at; ohne Datum: visible_from), Obergrenze = Austritt bzw. Löschung (deletedOn).
 */
export function memberDuring(ranges: MemberRange[], first: string, last: string, deletedOn: string | null = null): boolean {
  return ranges.some((r) => {
    const lo = r.joined ?? r.from;
    const hi = deletedOn && (r.to === null || deletedOn < r.to) ? deletedOn : r.to;
    return (lo === null || lo <= last) && (hi === null || hi >= first);
  });
}

export interface MonthMember {
  user_id: string;
  /** ausgetreten / entfernt (Migration 042) */
  former:  boolean;
  /** Löschdatum (profiles.deleted_at, YYYY-MM-DD) — gelöscht, Zeitdaten bleiben */
  deletedOn: string | null;
  /** profiles.is_active (deaktiviert = false) */
  active:  boolean;
}

/**
 * Der Chef (company_admin) trägt meist keine Stunden ein — er wird nur als Mitarbeiter geführt
 * (Lohn, Monatsauswertung, DATEV, Dashboard, Freigabe-Zähler), wenn er im Zeitraum selbst Einträge hat.
 * In Monatslisten (loadMonthMembers) zählt auch ein Notdienst des Vormonats — dessen Pauschale wird
 * in diesem Monat ausgezahlt (wie im Gehalt).
 */
export function countsAsEmployee(role: string | null | undefined, hasOwnEntries: boolean): boolean {
  return role !== "company_admin" || hasOwnEntries;
}

/**
 * Wer hat im Zeitraum [first, last] eigene, für die Firma sichtbare Einträge? (Zeiten; Notdienst nach Wochen-Sonntag)
 * ndFirst: Notdienste zählen schon ab diesem Datum (Wochen-Sonntag), z. B. Vormonat für die Pauschale.
 */
export async function usersWithEntries(
  admin: Admin, userIds: string[], first: string, last: string, visible: (userId: string, date: string) => boolean,
  ndFirst: string = first,
): Promise<Set<string>> {
  const out = new Set<string>();
  if (userIds.length === 0) return out;
  // Notdienst zählt im Monat seines Wochen-Sonntags → Datum frühestens 6 Tage vor `ndFirst`
  const ndStart = new Date(`${ndFirst}T00:00:00`);
  ndStart.setDate(ndStart.getDate() - 6);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const [{ data: te }, { data: nd }] = await Promise.all([
    admin.from("time_entries").select("user_id, date").in("user_id", userIds).gte("date", first).lte("date", last),
    admin.from("notdienst_entries").select("user_id, date").in("user_id", userIds).gte("date", iso(ndStart)).lte("date", last),
  ]);
  for (const e of (te ?? []) as { user_id: string; date: string }[]) if (visible(e.user_id, e.date)) out.add(e.user_id);
  for (const n of (nd ?? []) as { user_id: string; date: string }[]) {
    const sun = iso(weekSundayOf(n.date));
    if (sun >= ndFirst && sun <= last && visible(n.user_id, n.date)) out.add(n.user_id);
  }
  return out;
}

/**
 * Alle, die im Monat [first, last] zur Firma gehörten — aktuelle, ausgetretene und gelöschte Mitarbeiter.
 * Gleiche Regel für Lohn-Vorbereitung, Monatsauswertung und DATEV:
 *  - vor dem Beitritt nicht gelistet (außer es gibt sichtbare Zeitdaten im Monat, z. B. Foto-Import der Vorgeschichte),
 *  - nach Austritt bzw. Löschung nicht mehr, in den Monaten davor weiter (Daten bleiben erhalten),
 *  - der Chef (company_admin) nur, wenn er im Monat selbst Einträge hat (countsAsEmployee).
 */
export async function loadMonthMembers(admin: Admin, companyId: string, first: string, last: string): Promise<{
  members: MonthMember[]; access: Map<string, MemberAccess>;
}> {
  const { data: profs } = await admin.from("profiles")
    .select("user_id, is_active, deleted_at, role").eq("company_id", companyId);
  const current = (profs ?? []) as { user_id: string; is_active: boolean | null; deleted_at: string | null; role?: string | null }[];
  const currentIds = new Set(current.map((p) => p.user_id));
  const roleOf = new Map(current.map((p) => [p.user_id, p.role ?? null]));
  const formerIds = (await listFormerMembers(admin, companyId)).map((f) => f.user_id).filter((u) => !currentIds.has(u));
  const access = await loadMemberAccess(admin, companyId, [...currentIds, ...formerIds]);

  const candidates: MonthMember[] = [
    ...current.map((p) => ({
      user_id: p.user_id, former: false, deletedOn: p.deleted_at ? p.deleted_at.slice(0, 10) : null, active: p.is_active !== false,
    })),
    ...formerIds.map((u) => ({ user_id: u, former: true, deletedOn: null, active: true })),
  ];

  const members: MonthMember[] = [];
  const beforeJoin: MonthMember[] = [];
  for (const c of candidates) {
    const a = access.get(c.user_id);
    if (!a) { if (!c.former) members.push(c); continue; }   // ohne Mitgliedschaftsdaten: bisheriges Verhalten
    if (memberDuring(a.ranges, first, last, c.deletedOn)) members.push(c);
    else if (memberDuring(a.ranges.map((r) => ({ from: r.from, to: r.to })), first, last, c.deletedOn)) beforeJoin.push(c);
  }

  // Monat vor dem Beitritt: nur mit eigenen sichtbaren Einträgen im Monat
  const visible = visibleFn(access);
  const withData = await usersWithEntries(admin, beforeJoin.map((c) => c.user_id), first, last, visible);
  // Chef: eigene Einträge im Monat oder Notdienst des Vormonats (Pauschale wird diesen Monat gezahlt)
  const isChef = (c: MonthMember) => !c.former && roleOf.get(c.user_id) === "company_admin";
  const prev = new Date(`${first}T00:00:00`);
  prev.setMonth(prev.getMonth() - 1);
  const prevFirst = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}-01`;
  const chefWorked = await usersWithEntries(admin, [...members, ...beforeJoin].filter(isChef).map((c) => c.user_id), first, last, visible, prevFirst);
  const out = [...members, ...beforeJoin.filter((c) => withData.has(c.user_id))]
    .filter((c) => !isChef(c) || countsAsEmployee("company_admin", chefWorked.has(c.user_id)));
  return { members: out, access };
}

export async function getMemberAccess(admin: Admin, companyId: string, userId: string): Promise<MemberAccess | null> {
  return (await loadMemberAccess(admin, companyId, [userId])).get(userId) ?? null;
}

/** Inhaber der Firma (companies.owner_id) — darf von anderen Admins nicht gesperrt/gelöscht werden. */
export async function isCompanyOwner(admin: Admin, companyId: string, userId: string): Promise<boolean> {
  const { data } = await admin.from("companies").select("owner_id").eq("id", companyId).maybeSingle();
  return (data as { owner_id: string | null } | null)?.owner_id === userId;
}

/** Ehemalige Mitarbeiter einer Firma (für Listen) — neueste zuerst. */
export async function listFormerMembers(admin: Admin, companyId: string): Promise<{ user_id: string; left_at: string; left_reason: string | null }[]> {
  const { data, error } = await admin
    .from("company_memberships")
    .select("user_id, left_at, left_reason")
    .eq("company_id", companyId)
    .not("left_at", "is", null)
    .order("left_at", { ascending: false });
  if (error) return [];
  const { data: open } = await admin
    .from("company_memberships").select("user_id").eq("company_id", companyId).is("left_at", null);
  const current = new Set(((open ?? []) as { user_id: string }[]).map((r) => r.user_id));
  const seen = new Set<string>();
  const out: { user_id: string; left_at: string; left_reason: string | null }[] = [];
  for (const r of (data ?? []) as { user_id: string; left_at: string; left_reason: string | null }[]) {
    if (current.has(r.user_id) || seen.has(r.user_id)) continue;
    seen.add(r.user_id);
    out.push(r);
  }
  return out;
}

/**
 * Mitarbeiter verlässt die Firma (selbst oder durch die Firma).
 * Konto und eigene Daten bleiben; der Trigger aus Migration 042 schließt die Mitgliedschaft.
 */
export async function endMembership(admin: Admin, opts: {
  userId: string; companyId: string; actorId: string; reason: "left" | "removed";
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { userId, companyId, actorId, reason } = opts;

  const { error } = await admin
    .from("profiles")
    .update({ company_id: null, role: "individual", contract_weekly_hours: null, contract_vacation_days: null, contract_start: null })
    .eq("user_id", userId)
    .eq("company_id", companyId);
  if (error) return { ok: false, error: error.message };

  // Austrittsgrund nachtragen (Trigger hat left_at gesetzt)
  await admin
    .from("company_memberships")
    .update({ left_reason: reason, left_by: actorId })
    .eq("user_id", userId).eq("company_id", companyId)
    .is("left_reason", null).not("left_at", "is", null);

  // Künftige Notdienst-Wochen freigeben
  const today = new Date().toISOString().slice(0, 10);
  await admin.from("notdienst_rota").delete().eq("company_id", companyId).eq("user_id", userId).gt("week_start", today);

  return { ok: true };
}
