// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user: null } }), getSession: async () => ({ data: { session: null } }) },
  }),
}));

import { middleware, needsLogin } from "@/middleware";

const req = (path: string) => new NextRequest(`https://stundly.de${path}`);

describe("middleware — unbekannte Adressen (Denetim #32)", () => {
  it("unbekannte Adressen werden nicht auf /login umgeleitet (Next liefert 404)", async () => {
    for (const p of ["/gibtsnicht", "/stundenzettel", "/vergleich/xyz", "/preise"]) {
      expect(needsLogin(p)).toBe(false);
      const res = await middleware(req(p));
      expect(res.headers.get("location")).toBeNull();
    }
  });

  it("geschützte App-Bereiche bleiben geschützt, auch Unterseiten", () => {
    for (const p of ["/dashboard", "/tracker", "/reports", "/salary", "/settings", "/vacation", "/team", "/company/employees", "/superadmin/users", "/billing/success", "/password-change", "/api/month/x"]) {
      expect(needsLogin(p)).toBe(true);
    }
  });

  it("öffentliche Seiten und ähnlich klingende Pfade", () => {
    for (const p of ["/", "/impressum", "/vergleich", "/vergleich/clockodo", "/api/contact", "/api/stripe/webhook"]) {
      expect(needsLogin(p)).toBe(false);
    }
    expect(needsLogin("/dashboardx")).toBe(false);
    expect(needsLogin("/api/stripe/webhook-admin")).toBe(true);
  });
});
