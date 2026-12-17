import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../route";
import { planeVertragsende, plusEinMonat, KuendigungSchema } from "@/lib/kuendigung";

const rows: Record<string, unknown> = {};
const inserts: Record<string, unknown>[] = [];
let insertError: { message: string } | null = null;

const mockRetrieve = vi.fn();
const mockUpdate = vi.fn();
const mockBestaetigung = vi.fn();
const mockIntern = vi.fn();

vi.mock("@/lib/rateLimit/check", () => ({
  checkRateLimit: vi.fn().mockResolvedValue({ allowed: true, count: 1, limit: 5, retryAfterSec: 0 }),
}));
vi.mock("@/lib/stripe/server", () => ({
  stripe: { subscriptions: { retrieve: (...a: unknown[]) => mockRetrieve(...a), update: (...a: unknown[]) => mockUpdate(...a) } },
}));
vi.mock("@/lib/email/kuendigung", () => ({
  sendKuendigungBestaetigung: (...a: unknown[]) => mockBestaetigung(...a),
  sendKuendigungIntern: (...a: unknown[]) => mockIntern(...a),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: (table: string) => {
      const b: Record<string, unknown> = {};
      for (const m of ["select", "ilike", "eq", "not", "in", "order", "limit"]) b[m] = () => b;
      b.maybeSingle = () => Promise.resolve({ data: rows[table] ?? null, error: null });
      b.insert = (r: Record<string, unknown>) => { inserts.push(r); return Promise.resolve({ error: insertError }); };
      return b;
    },
  }),
}));

const GUELTIG = {
  art: "ordentlich", name: "Max Muster", email: "Max@Example.de", vertrag: "individual",
  wirksamZum: "", bestaetigungEmail: "max@example.de",
};
const req = (body: unknown) => new NextRequest("http://l/api/kuendigung", {
  method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
});
const sec = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

beforeEach(() => {
  vi.clearAllMocks();
  for (const k of Object.keys(rows)) delete rows[k];
  inserts.length = 0;
  insertError = null;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://sb";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "srk";
  process.env.STRIPE_SECRET_KEY = "sk_test_x";
  mockBestaetigung.mockResolvedValue({ id: "m1" });
  mockIntern.mockResolvedValue({ id: "m2" });
  mockUpdate.mockResolvedValue({});
});

describe("KuendigungSchema", () => {
  it("außerordentlich ohne Grund wird abgelehnt", () => {
    const r = KuendigungSchema.safeParse({ ...GUELTIG, art: "ausserordentlich", grund: "" });
    expect(r.success).toBe(false);
  });
  it("ungültiges Datum, fehlender Vertrag, fehlende Bestätigungsadresse werden abgelehnt", () => {
    expect(KuendigungSchema.safeParse({ ...GUELTIG, wirksamZum: "31.12.2026" }).success).toBe(false);
    expect(KuendigungSchema.safeParse({ ...GUELTIG, vertrag: "" }).success).toBe(false);
    expect(KuendigungSchema.safeParse({ ...GUELTIG, bestaetigungEmail: "" }).success).toBe(false);
  });
  it("E-Mail wird klein geschrieben", () => {
    const r = KuendigungSchema.parse(GUELTIG);
    expect(r.email).toBe("max@example.de");
  });
});

describe("planeVertragsende", () => {
  const eingang = new Date("2026-12-17T10:00:00Z");
  it("erste Laufzeit: Ende der Laufzeit", () => {
    const p = planeVertragsende({ art: "ordentlich", wirksamZum: "", eingang,
      abo: { start: new Date("2026-06-01T00:00:00Z"), periodStart: new Date("2026-06-01T00:00:00Z"), periodEnd: new Date("2027-06-01T00:00:00Z") } });
    expect(p).toEqual({ aktion: "periodenende", ende: new Date("2027-06-01T00:00:00Z") });
  });
  it("verlängertes Jahresabo: Frist ein Monat statt Periodenende", () => {
    const p = planeVertragsende({ art: "ordentlich", wirksamZum: "", eingang,
      abo: { start: new Date("2025-06-01T00:00:00Z"), periodStart: new Date("2026-06-01T00:00:00Z"), periodEnd: new Date("2027-06-01T00:00:00Z") } });
    expect(p).toEqual({ aktion: "frist", ende: new Date("2027-01-17T10:00:00Z") });
  });
  it("Wunschdatum nach dem frühestmöglichen Termin: manuell prüfen", () => {
    const p = planeVertragsende({ art: "ordentlich", wirksamZum: "2027-08-01", eingang,
      abo: { start: new Date("2026-06-01T00:00:00Z"), periodStart: new Date("2026-06-01T00:00:00Z"), periodEnd: new Date("2027-06-01T00:00:00Z") } });
    expect(p.aktion).toBe("pruefen");
  });
  it("plusEinMonat: 31.01. → letzter Februartag", () => {
    expect(plusEinMonat(new Date("2027-01-31T08:00:00Z")).toISOString()).toBe("2027-02-28T08:00:00.000Z");
  });
});

describe("POST /api/kuendigung", () => {
  it("400 bei fehlenden Pflichtfeldern", async () => {
    const res = await POST(req({ ...GUELTIG, name: "" }));
    expect(res.status).toBe(400);
    expect(mockBestaetigung).not.toHaveBeenCalled();
  });

  it("ohne bezahltes Abo: trotzdem eingegangen, ehrlicher Hinweis, kein Stripe", async () => {
    const res = await POST(req(GUELTIG));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.vertragsende).toBe("zum frühestmöglichen Zeitpunkt");
    expect(json.hinweis).toMatch(/kein kostenpflichtiges Abo gefunden/);
    expect(json.eingang).toMatch(/Uhr$/);
    expect(mockRetrieve).not.toHaveBeenCalled();
    expect(inserts[0]).toMatchObject({ email: "max@example.de", contract: "individual", status: "kein_abo", user_id: null });
    expect(mockBestaetigung).toHaveBeenCalledWith(["max@example.de"], expect.anything());
    expect(mockIntern).toHaveBeenCalled();
  });

  it("ordentlich mit Plus-Abo: Stripe cancel_at_period_end, Vertragsende = Periodenende", async () => {
    rows.profiles = { user_id: "u1", company_id: null, role: "individual" };
    rows.subscriptions = { id: "s1", stripe_subscription_id: "sub_1" };
    mockRetrieve.mockResolvedValue({
      start_date: sec("2026-12-01T00:00:00Z"),
      items: { data: [{ current_period_start: sec("2026-12-01T00:00:00Z"), current_period_end: sec("2027-01-01T00:00:00Z") }] },
    });
    const json = await (await POST(req({ ...GUELTIG, bestaetigungEmail: "andere@example.de" }))).json();
    expect(mockUpdate).toHaveBeenCalledWith("sub_1", { cancel_at_period_end: true });
    expect(json.vertragsende).toBe("01.01.2027");
    expect(inserts[0]).toMatchObject({ status: "beendet", user_id: "u1", subscription_id: "s1" });
    // Konto-Adresse bekommt die Bestätigung mit
    expect(mockBestaetigung).toHaveBeenCalledWith(["andere@example.de", "max@example.de"], expect.anything());
  });

  it("außerordentlich: keine automatische Stripe-Kündigung", async () => {
    rows.profiles = { user_id: "u1", company_id: null, role: "individual" };
    rows.subscriptions = { id: "s1", stripe_subscription_id: "sub_1" };
    const json = await (await POST(req({ ...GUELTIG, art: "ausserordentlich", grund: "Dienst fällt dauernd aus" }))).json();
    expect(mockRetrieve).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(inserts[0]).toMatchObject({ status: "pruefen", art: "ausserordentlich" });
    expect(json.hinweis).toMatch(/prüfen/);
  });

  it("Firmen-Vertrag nur für Firmen-Admin", async () => {
    rows.profiles = { user_id: "u2", company_id: "c1", role: "employee" };
    rows.subscriptions = { id: "s9", stripe_subscription_id: "sub_9" };
    await POST(req({ ...GUELTIG, vertrag: "team" }));
    expect(mockRetrieve).not.toHaveBeenCalled();
    expect(inserts[0]).toMatchObject({ status: "kein_abo", subscription_id: null });
  });

  it("Mail- und Speicherfehler brechen nicht ab", async () => {
    insertError = { message: "relation \"kuendigungen\" does not exist" };
    mockBestaetigung.mockRejectedValue(new Error("resend down"));
    mockIntern.mockRejectedValue(new Error("resend down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await POST(req(GUELTIG));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.mailGesendet).toBe(false);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("Honeypot: still ok, nichts passiert", async () => {
    const res = await POST(req({ ...GUELTIG, website: "spam" }));
    expect(res.status).toBe(200);
    expect(inserts).toHaveLength(0);
    expect(mockBestaetigung).not.toHaveBeenCalled();
  });
});
