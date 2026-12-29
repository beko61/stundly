import { describe, it, expect, beforeEach, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));

import { ensureStandardTimes, parseStandardTimes, saveStandardTimes, syncStandardTimes } from "@/lib/utils/standardTimesSync";
import { getStandardTimes, STANDARD_TIMES_LS_KEY, DEFAULT_STANDARD_TIMES } from "@/lib/utils/standardTimes";

const MINE = { monThuStart: "06:30", monThuEnd: "15:00", monThuPause: 30, friStart: "06:30", friEnd: "12:00", friPause: 0 };

/** Mock: Profil-Wert lesen, Updates merken */
function mockClient(dbValue: unknown, userId: string | null = "u1") {
  const updates: unknown[] = [];
  const client = {
    auth: { getSession: async () => ({ data: { session: userId ? { user: { id: userId } } : null } }) },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { standard_times: dbValue }, error: null }) }) }),
      update: (payload: unknown) => ({ eq: async () => { updates.push(payload); return { error: null }; } }),
    }),
  } as unknown as SupabaseClient;
  return { client, updates };
}

beforeEach(() => localStorage.clear());

describe("parseStandardTimes", () => {
  it("vollständig + gültig → übernehmen; sonst null", () => {
    expect(parseStandardTimes(MINE)).toEqual(MINE);
    expect(parseStandardTimes(null)).toBeNull();
    expect(parseStandardTimes({ ...MINE, friEnd: "12" })).toBeNull();
    expect(parseStandardTimes({ ...MINE, friStart: "", friEnd: "" })).toMatchObject({ friStart: "", friEnd: "" }); // freier Tag
    expect(parseStandardTimes({ ...MINE, friPause: "30" })).toBeNull();
    // einzelne Tage bleiben beim Abgleich erhalten; kaputte → Mo–Do/Fr
    const days = [null, { start: "07:00", end: "12:00", pause: 0 }, null, null, null, null, null];
    expect(parseStandardTimes({ ...MINE, days })).toEqual({ ...MINE, days });
    expect(parseStandardTimes({ ...MINE, days: [{ start: "7" }] })).toEqual(MINE);
  });
});

describe("syncStandardTimes", () => {
  it("Profil hat Zeiten → aufs Gerät (anderes Gerät eingestellt)", async () => {
    const { client, updates } = mockClient(MINE);
    expect(await syncStandardTimes(client)).toBe("pulled");
    expect(getStandardTimes()).toEqual(MINE);
    expect(updates).toEqual([]);
  });

  it("Profil leer, Gerät hat eigene Zeiten → hochladen (nichts geht verloren)", async () => {
    localStorage.setItem(STANDARD_TIMES_LS_KEY, JSON.stringify(MINE));
    const { client, updates } = mockClient(null);
    expect(await syncStandardTimes(client)).toBe("pushed");
    expect(updates).toEqual([{ standard_times: MINE }]);
  });

  it("beides leer → nichts tun (Standardwerte)", async () => {
    const { client, updates } = mockClient(null);
    expect(await syncStandardTimes(client)).toBe("none");
    expect(updates).toEqual([]);
    expect(getStandardTimes()).toEqual(DEFAULT_STANDARD_TIMES);
  });
});

// 29.12.2026: langsames Internet → Fenster zeigte die Vorgabe, "Speichern" überschrieb die eigenen Zeiten
describe("ensureStandardTimes", () => {
  /** Profil antwortet erst nach `go()`; `reads` zählt die Abfragen */
  function slowClient(userId: string, result: { data: unknown; error: unknown }) {
    let go = () => {};
    const gate = new Promise<void>((r) => { go = r; });
    const reads = { n: 0 };
    const client = {
      auth: { getSession: async () => ({ data: { session: { user: { id: userId } } } }) },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { reads.n++; await gate; return result; } }) }) }),
    } as unknown as SupabaseClient;
    return { client, go, reads };
  }

  it("wartet auf den laufenden Start-Abgleich und fragt nicht doppelt", async () => {
    const { client, go, reads } = slowClient("langsam", { data: { standard_times: MINE }, error: null });
    void syncStandardTimes(client);
    let done = false;
    const ready = ensureStandardTimes(client).then((ok) => { done = true; return ok; });
    await new Promise((r) => setTimeout(r, 20));
    expect(done).toBe(false);
    go();
    expect(await ready).toBe(true);
    expect(getStandardTimes()).toEqual(MINE);
    expect(reads.n).toBe(1);
  });

  it("Profil nicht lesbar: ohne Kopie false, mit Kopie auf dem Gerät true (offline bearbeiten bleibt möglich)", async () => {
    const { client, go } = slowClient("fehler", { data: null, error: { message: "offline" } });
    go();
    expect(await ensureStandardTimes(client)).toBe(false);
    localStorage.setItem(STANDARD_TIMES_LS_KEY, JSON.stringify(MINE));
    expect(await ensureStandardTimes(client)).toBe(true);
    expect(getStandardTimes()).toEqual(MINE);
  });

  it("keine Antwort: nach 10 s wie ein Fehler, späte Antwort überschreibt nichts", async () => {
    vi.useFakeTimers();
    try {
      const { client, go } = slowClient("haengt", { data: { standard_times: MINE }, error: null });
      const ready = ensureStandardTimes(client);
      await vi.advanceTimersByTimeAsync(10_001);
      expect(await ready).toBe(false);
      go();
      await vi.advanceTimersByTimeAsync(1);
      expect(localStorage.getItem(STANDARD_TIMES_LS_KEY)).toBeNull();
    } finally { vi.useRealTimers(); }
  });

  it("anderes Konto wartet nicht auf den hängenden Abgleich des vorigen", async () => {
    const a = slowClient("konto-a", { data: { standard_times: { ...MINE, monThuStart: "05:00" } }, error: null });
    const first = syncStandardTimes(a.client);
    await new Promise((r) => setTimeout(r, 5));
    expect(await syncStandardTimes(mockClient(MINE, "konto-b").client)).toBe("pulled");
    expect(getStandardTimes()).toEqual(MINE);
    a.go();
    await first;
    expect(getStandardTimes()).toEqual(MINE); // späte Antwort des ersten Kontos wird verworfen
  });

  it("hängender Start-Abgleich: Karte meldet sich nach 10 s, nicht nach 20 s", async () => {
    vi.useFakeTimers();
    try {
      const { client, reads } = slowClient("zwanzig", { data: null, error: null });
      void syncStandardTimes(client);
      await vi.advanceTimersByTimeAsync(1);
      const ready = ensureStandardTimes(client);
      await vi.advanceTimersByTimeAsync(10_001);
      expect(await ready).toBe(false);
      expect(reads.n).toBe(1);
    } finally { vi.useRealTimers(); }
  });

  // 29.12.2026: gemeinsames Handy — das zweite Konto bekam die Zeiten des ersten
  it("zweites Konto, Profil leer: fremde Zeiten werden nicht hochgeladen", async () => {
    await saveStandardTimes(MINE, mockClient(null, "erst").client);
    const { client, updates } = mockClient(null, "zweit");
    expect(await syncStandardTimes(client)).toBe("none");
    expect(updates).toEqual([]);
    expect(getStandardTimes()).toEqual(DEFAULT_STANDARD_TIMES);
  });

  it("A → B → A ohne Neuladen, Profil nicht lesbar: keine Vorgabe zum Bearbeiten", async () => {
    const offline = (id: string) => { const c = slowClient(id, { data: null, error: { message: "offline" } }); c.go(); return c.client; };
    expect(await ensureStandardTimes(mockClient(MINE, "a").client)).toBe(true);
    expect(await ensureStandardTimes(offline("b"))).toBe(false);
    expect(await ensureStandardTimes(offline("a"))).toBe(false);
  });

  it("zweites Konto, Profil nicht lesbar: fremde Zeiten sind nicht bearbeitbar", async () => {
    await saveStandardTimes(MINE, mockClient(null, "erst").client);
    const { client, go } = slowClient("zweit-offline", { data: null, error: { message: "offline" } });
    go();
    expect(await ensureStandardTimes(client)).toBe(false);
  });

  it("nach gelungenem Abgleich nicht erneut holen: offline gespeicherte Zeiten bleiben", async () => {
    const { client, go, reads } = slowClient("einmal", { data: { standard_times: MINE }, error: null });
    go();
    await ensureStandardTimes(client);
    const later = { ...MINE, friEnd: "11:00" };
    localStorage.setItem(STANDARD_TIMES_LS_KEY, JSON.stringify(later));
    expect(await ensureStandardTimes(client)).toBe(true);
    expect(getStandardTimes()).toEqual(later);
    expect(reads.n).toBe(1);
  });

  it("neues Konto ohne Zeiten: bearbeitbar mit der Vorgabe", async () => {
    expect(await ensureStandardTimes(mockClient(null, "neu").client)).toBe(true);
    expect(getStandardTimes()).toEqual(DEFAULT_STANDARD_TIMES);
  });
});

describe("saveStandardTimes", () => {
  it("Gerät + Profil", async () => {
    const { client, updates } = mockClient(null);
    expect(await saveStandardTimes(MINE, client)).toEqual({ error: null });
    expect(getStandardTimes()).toEqual(MINE);
    expect(updates).toEqual([{ standard_times: MINE }]);
  });

  it("zwei schnelle Änderungen: die letzte bleibt im Profil, auch wenn die erste Anfrage langsamer ist", async () => {
    let profile: unknown = null;
    let first = true;
    const client = {
      auth: { getSession: async () => ({ data: { session: { user: { id: "u1" } } } }) },
      from: () => ({ update: (p: { standard_times: unknown }) => ({ eq: async () => {
        const wait = first ? 30 : 0;
        first = false;
        await new Promise((r) => setTimeout(r, wait));
        profile = p.standard_times;
        return { error: null };
      } }) }),
    } as unknown as SupabaseClient;
    const last = { ...MINE, friStart: "00:00", friEnd: "00:00" };
    await Promise.all([saveStandardTimes({ ...MINE, friStart: "00:00" }, client), saveStandardTimes(last, client)]);
    expect(profile).toEqual(last);
  });
});
