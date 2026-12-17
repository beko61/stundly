import { describe, it, expect } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { countsAsEmployee, loadMonthMembers, memberDuring } from "../membership";
import { auditDetails, auditMeta, dateDE } from "../auditLabels";

/** Kettenbarer Supabase-Mock: `await` liefert resolve(table, ops) */
type Op = { op: string; args: unknown[] };
function fakeAdmin(resolve: (table: string, ops: Op[]) => { data?: unknown; error?: unknown }) {
  return {
    from(table: string) {
      const ops: Op[] = [];
      const chain: Record<string, unknown> = {};
      for (const name of ["select", "eq", "in", "is", "not", "gt", "gte", "lte", "order"]) {
        chain[name] = (...args: unknown[]) => { ops.push({ op: name, args }); return chain; };
      }
      chain.then = (ok: (v: unknown) => unknown) => Promise.resolve(resolve(table, ops)).then(ok);
      return chain;
    },
  } as unknown as SupabaseClient;
}

const NOV = ["2026-11-01", "2026-11-30"] as const;
const OKT = ["2026-10-01", "2026-10-31"] as const;
const DEZ = ["2026-12-01", "2026-12-31"] as const;

describe("memberDuring", () => {
  it("Beitritt ist die Untergrenze (auch wenn visible_from leer ist)", () => {
    const r = [{ from: null, to: null, joined: "2026-12-10" }];
    expect(memberDuring(r, ...NOV)).toBe(false);
    expect(memberDuring(r, ...DEZ)).toBe(true);
  });
  it("Löschung beendet die Zugehörigkeit wie ein Austritt — Monate davor bleiben", () => {
    const r = [{ from: null, to: null, joined: "2026-01-05" }];
    expect(memberDuring(r, ...NOV, "2026-12-16")).toBe(true);
    expect(memberDuring(r, ...DEZ, "2026-12-16")).toBe(true);
    expect(memberDuring(r, "2027-01-01", "2027-01-31", "2026-12-16")).toBe(false);
  });
  it("ohne joined (Altbestand) gilt visible_from", () => {
    expect(memberDuring([{ from: null, to: null }], ...OKT)).toBe(true);
    expect(memberDuring([{ from: "2026-11-15", to: null }], ...OKT)).toBe(false);
  });
});

describe("loadMonthMembers", () => {
  // Max: aktiv seit Januar · Lena: gelöscht am 16.12. · Emil: entfernt am 20.11. · Neu: beigetreten am 10.12.
  // Imke: beigetreten 10.12., aber Foto-Import für November (visible_from leer)
  const admin = fakeAdmin((table, ops) => {
    if (table === "profiles") return { data: [
      { user_id: "max", is_active: true, deleted_at: null },
      { user_id: "lena", is_active: false, deleted_at: "2026-12-16T09:00:00Z" },
      { user_id: "neu", is_active: true, deleted_at: null },
      { user_id: "imke", is_active: true, deleted_at: null },
    ] };
    if (table === "company_memberships") {
      const isFormerList = ops.some((o) => o.op === "not");
      const isOpenList = ops.some((o) => o.op === "is");
      if (isFormerList) return { data: [{ user_id: "emil", left_at: "2026-11-20", left_reason: "removed" }] };
      if (isOpenList) return { data: [{ user_id: "max" }, { user_id: "lena" }, { user_id: "neu" }, { user_id: "imke" }] };
      return { data: [
        { user_id: "max",  visible_from: null, left_at: null, joined_at: "2026-01-05" },
        { user_id: "lena", visible_from: null, left_at: null, joined_at: "2026-01-05" },
        { user_id: "emil", visible_from: null, left_at: "2026-11-20", joined_at: "2026-01-05" },
        { user_id: "neu",  visible_from: null, left_at: null, joined_at: "2026-12-10" },
        { user_id: "imke", visible_from: null, left_at: null, joined_at: "2026-12-10" },
      ] };
    }
    if (table === "time_entries") return { data: [{ user_id: "imke", date: "2026-11-03" }] };
    return { data: [] };
  });

  it("November: gelöschte und entfernte bleiben, Neuer erst ab Beitritt, Import-Vorgeschichte sichtbar", async () => {
    const { members } = await loadMonthMembers(admin, "co", ...NOV);
    const byId = new Map(members.map((m) => [m.user_id, m]));
    expect([...byId.keys()].sort()).toEqual(["emil", "imke", "lena", "max"]);
    expect(byId.get("lena")).toMatchObject({ deletedOn: "2026-12-16", former: false, active: false });
    expect(byId.get("emil")).toMatchObject({ former: true });
  });

  it("Januar 2027: nach Löschung bzw. Austritt nicht mehr gelistet", async () => {
    const { members } = await loadMonthMembers(admin, "co", "2027-01-01", "2027-01-31");
    expect(members.map((m) => m.user_id).sort()).toEqual(["imke", "max", "neu"]);
  });
});

describe("loadMonthMembers: Chef (company_admin)", () => {
  // Chef ohne eigene Einträge → nicht gelistet; Chefin mit Notdienst (Woche endet im Dezember) → gelistet
  const admin = fakeAdmin((table, ops) => {
    if (table === "profiles") return { data: [
      { user_id: "max",   is_active: true, deleted_at: null, role: "employee" },
      { user_id: "chef",  is_active: true, deleted_at: null, role: "company_admin" },
      { user_id: "chefin", is_active: true, deleted_at: null, role: "company_admin" },
    ] };
    if (table === "company_memberships") {
      if (ops.some((o) => o.op === "not") || ops.some((o) => o.op === "is")) return { data: [] };
      return { data: ["max", "chef", "chefin"].map((u) => ({ user_id: u, visible_from: null, left_at: null, joined_at: "2026-01-05" })) };
    }
    if (table === "time_entries") return { data: [] };
    // 30.11. (Montag) — Woche endet 06.12. → zählt im Dezember
    if (table === "notdienst_entries") return { data: [{ user_id: "chefin", date: "2026-11-30" }] };
    return { data: [] };
  });

  it("Chef ohne eigene Einträge ist kein Mitarbeiter mit Soll; mit Einträgen erscheint er normal", async () => {
    const { members } = await loadMonthMembers(admin, "co", ...DEZ);
    expect(members.map((m) => m.user_id).sort()).toEqual(["chefin", "max"]);
  });

  it("Notdienst zählt nach Wochen-Sonntag — im November hat die Chefin keine Einträge", async () => {
    const { members } = await loadMonthMembers(admin, "co", ...NOV);
    expect(members.map((m) => m.user_id)).toEqual(["max"]);
  });

  it("Januar: Notdienst des Vormonats (Pauschale wird im Januar gezahlt) zählt als eigener Eintrag", async () => {
    const { members } = await loadMonthMembers(admin, "co", "2027-01-01", "2027-01-31");
    expect(members.map((m) => m.user_id).sort()).toEqual(["chefin", "max"]);
  });

  it("countsAsEmployee: nur der Chef braucht eigene Einträge", () => {
    expect(countsAsEmployee("employee", false)).toBe(true);
    expect(countsAsEmployee("company_admin", false)).toBe(false);
    expect(countsAsEmployee("company_admin", true)).toBe(true);
  });
});

describe("Audit-Log-Texte", () => {
  it("deutsche Bezeichnungen statt Schlüssel", () => {
    expect(auditMeta("employee.removed").label).toBe("Mitarbeiter aus dem Team entfernt");
    expect(auditMeta("notdienst.marked_transferred").label).toBe("Notdienst als überwiesen markiert");
    expect(auditMeta("invitation.created").label).toBe("Einladungslink erstellt");
    expect(auditMeta("employee.contract_updated").label).toBe("Vertragsdaten geändert");
    expect(auditMeta("irgendwas.neu").label).toBe("Sonstige Änderung");
  });
  it("Datum deutsch", () => {
    expect(dateDE("2027-03-02")).toBe("02.03.2027");
    expect(auditDetails("vacation.approved", { start_date: "2027-03-02", end_date: "2027-03-05" })).toEqual(["02.03.2027 – 05.03.2027"]);
    expect(auditDetails("notdienst.marked_transferred", { user_id: "x", date: "2026-11-08" })).toEqual(["08.11.2026"]);
  });
  it("Vertrag: vorher → nachher, sonst neue Werte", () => {
    expect(auditDetails("employee.contract_updated", {
      weekly_hours: 40, vacation_days: 30, start_date: null,
      before: { weekly_hours: 38.5, vacation_days: 30, start_date: null },
    })).toEqual(["Wochenstunden 38,5 h → 40 h"]);
    expect(auditDetails("employee.contract_updated", { weekly_hours: 40, vacation_days: null, start_date: "2027-03-01" }))
      .toEqual(["Wochenstunden 40 h, Beginn 01.03.2027"]);
  });
});
