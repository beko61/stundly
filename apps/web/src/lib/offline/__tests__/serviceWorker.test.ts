import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** public/sw.js mit nachgebautem Cache laufen lassen */
const ORIGIN = "https://stundly.de";
const PAGES = "stundly-pages-v4";
type Res = { ok: boolean; status: number; redirected: boolean; type: string; body: string; clone: () => Res };
const res = (body: string, status = 200): Res => {
  const r: Res = { ok: status < 400, status, redirected: false, type: "basic", body, clone: () => r };
  return r;
};
const urlOf = (r: string | { url: string }) => new URL(typeof r === "string" ? r : r.url, ORIGIN).href;

function startSw(fetchMock: (url: string) => Promise<Res>) {
  const stores = new Map<string, Map<string, Res>>();
  const open = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const s = stores.get(name)!;
    return {
      match: async (r: string | { url: string }) => s.get(urlOf(r)),
      put: async (r: string | { url: string }, v: Res) => { s.set(urlOf(r), v); },
      delete: async (r: string | { url: string }) => s.delete(urlOf(r)),
      keys: async () => [...s.keys()].map((url) => ({ url })),
    };
  };
  const caches = { open: async (n: string) => open(n), keys: async () => [...stores.keys()], delete: async (n: string) => stores.delete(n) };
  const listeners: Record<string, (e: unknown) => void> = {};
  const self = { addEventListener: (t: string, f: (e: unknown) => void) => { listeners[t] = f; }, location: { origin: ORIGIN } };
  class FakeRequest { constructor(public url: string) {} }
  const code = readFileSync(join(process.cwd(), "public/sw.js"), "utf8");
  new Function("self", "caches", "fetch", "Request", code)(self, caches, (r: string | { url: string }) => fetchMock(urlOf(r)), FakeRequest);

  const request = (path: string, init: Record<string, string>) => {
    let answer: Promise<Res> | undefined;
    listeners.fetch!({
      request: { url: ORIGIN + path, method: "GET", mode: "no-cors", destination: "", referrer: "", ...init },
      respondWith: (p: Promise<Res>) => { answer = p; },
      waitUntil: () => {},
    });
    return answer!;
  };
  return {
    pages: open(PAGES),
    navigate: (path: string) => request(path, { mode: "navigate" }),
    chunk: (path: string, page: string) => request(path, { destination: "script", referrer: ORIGIN + page }),
  };
}

describe("Service Worker: gespeicherte Seite nach neuem Deployment", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  const slowPage = () => new Promise<Res>((r) => setTimeout(r, 6000, res("neu")));

  it("Chunk der alten Seite ist weg (404) → Neuladen holt trotz lahmem Netz die neue Seite", async () => {
    const sw = startSw((url) => (url.includes("/_next/static/") ? Promise.resolve(res("", 404)) : slowPage()));
    await sw.pages.put(`${ORIGIN}/tracker`, res("alt"));
    await sw.pages.put(`${ORIGIN}/reports`, res("alt"));

    expect((await sw.chunk("/_next/static/chunks/alt.js", "/tracker?x=1")).status).toBe(404);

    const reload = sw.navigate("/tracker");
    await vi.advanceTimersByTimeAsync(7000);
    expect((await reload).body).toBe("neu");
    expect((await sw.pages.match("/reports"))?.body).toBe("alt"); // andere Offline-Seiten bleiben
  });

  it("Netz weg beim Chunk → gespeicherte Seite bleibt für den Offline-Start", async () => {
    const sw = startSw(() => Promise.reject(new TypeError("Failed to fetch")));
    await sw.pages.put(`${ORIGIN}/tracker`, res("alt"));
    await expect(sw.chunk("/_next/static/chunks/alt.js", "/tracker")).rejects.toThrow();
    expect((await sw.navigate("/tracker")).body).toBe("alt");
  });
});
