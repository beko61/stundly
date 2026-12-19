import { describe, it, expect, vi, beforeEach } from "vitest";

// Fehlermeldungen dieser Route landen 1:1 im Formular (/password-change) → müssen deutsch sein.

const mockGetUser = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: () => mockGetUser() } }),
}));

vi.mock("@/lib/rateLimit/check", () => ({
  checkRateLimit: async () => ({ allowed: true, retryAfterSec: 0 }),
}));

const mockUpdateUser = vi.fn();
const mockProfileUpdate = vi.fn();
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { must_change_password: true } }) }) }),
      update: () => ({ eq: () => mockProfileUpdate() }),
    }),
    auth: { admin: { updateUserById: (...a: unknown[]) => mockUpdateUser(...a) } },
  }),
}));

import { POST } from "../route";

function req(password: string) {
  return new Request("http://localhost/api/account/change-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
}

describe("POST /api/account/change-password — deutsche Fehlermeldungen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockProfileUpdate.mockResolvedValue({ error: null });
  });

  it("nicht angemeldet → 401 mit deutscher Meldung", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    const res = await POST(req("Sicher123!"));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("Nicht angemeldet");
  });

  it("gleiches Passwort → deutsche Meldung statt Supabase-Englisch", async () => {
    mockUpdateUser.mockResolvedValue({ error: { message: "New password should be different from the old password." } });
    const res = await POST(req("Sicher123!"));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Neues Passwort muss anders sein als das alte.");
  });

  it("gleiches Passwort per Fehlercode (same_password) → deutsche Meldung", async () => {
    mockUpdateUser.mockResolvedValue({ error: { message: "irgendein Text", code: "same_password" } });
    const res = await POST(req("Sicher123!"));
    expect((await res.json()).error).toBe("Neues Passwort muss anders sein als das alte.");
  });

  it("zu schwaches / geleaktes Passwort (weak_password) → verständliche deutsche Meldung", async () => {
    mockUpdateUser.mockResolvedValue({ error: { message: "Password is known to be weak and easy to guess, please choose a different one.", code: "weak_password" } });
    const res = await POST(req("Sicher123!"));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Dieses Passwort ist zu unsicher oder schon in Datenlecks aufgetaucht. Bitte wähle ein anderes.");
  });

  it("sonstiger Supabase-Fehler → keine englische Rohmeldung", async () => {
    mockUpdateUser.mockResolvedValue({ error: { message: "Database error updating user" } });
    const res = await POST(req("Sicher123!"));
    expect((await res.json()).error).toBe("Passwort konnte nicht geändert werden.");
  });

  it("Profil-Update scheitert → deutsche Meldung", async () => {
    mockUpdateUser.mockResolvedValue({ error: null });
    mockProfileUpdate.mockResolvedValue({ error: { message: "permission denied for table profiles" } });
    const res = await POST(req("Sicher123!"));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe("Speichern fehlgeschlagen");
  });
});
