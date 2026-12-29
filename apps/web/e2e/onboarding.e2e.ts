import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "crypto";
import { loadE2eEnv } from "./env";

/**
 * Faz 3.1 gegen das Test-Projekt: Einrichtung fragt die üblichen Arbeitszeiten ab →
 * Standardzeiten (Gerät) + Soll/Monat (salary_settings) passen zusammen, Stundenlohn noch 0.
 */
const env = loadE2eEnv();
const admin = createClient(env.url, env.service, { auth: { persistSession: false } });

const email = `e2e-onb-${Date.now()}@example.com`;
const password = randomBytes(12).toString("base64url") + "A1!";
let userId = "";

test.beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: "E2E Test" },
  });
  if (error) throw error;
  userId = data.user.id;
});

test.afterAll(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

test("Einrichtung: Arbeitszeiten → Standardzeiten + Soll gespeichert, Stundenlohn 0", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

  // Handy: der längste Link im Dashboard-Guide bleibt in der Karte (ragte vorher rechts heraus)
  await page.goto("/dashboard");
  const step = page.getByRole("link", { name: /Standardzeiten einstellen/ });
  await expect(step).toBeVisible();
  const stepBox = (await step.boundingBox())!;
  const ctaBox = (await step.getByText("Standardzeiten einstellen →").boundingBox())!;
  expect(ctaBox.x + ctaBox.width).toBeLessThanOrEqual(stepBox.x + stepBox.width);
  await page.screenshot({ path: test.info().outputPath("0-guide.png"), fullPage: true });

  // 3.3: Auswahl spricht auch Angestellte an
  await page.goto("/onboarding/type");
  await expect(page.getByText(/Für Angestellte, Monteure und Selbstständige/)).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("1-auswahl.png"), fullPage: true });

  await page.goto("/onboarding/setup?type=individual");
  await page.locator("select").selectOption("NI");
  // Standard Mo–Do 07:45–17:00 (60) bleibt; Fr bis 15:30 statt 14:30 → 4 × 8h15 + 7h15 = 40h15
  await page.getByLabel("Fr Ende").fill("15:30");
  await expect(page.getByText("40h 15m")).toBeVisible();
  // Handy: Pause-Feld bleibt in der Karte (ragte vorher rechts heraus)
  const card = (await page.locator(".card").first().boundingBox())!;
  const pause = (await page.getByLabel("Fr Pause in Minuten").boundingBox())!;
  expect(pause.x + pause.width).toBeLessThanOrEqual(card.x + card.width);
  await page.screenshot({ path: test.info().outputPath("2-einrichtung.png"), fullPage: true });

  await page.getByRole("button", { name: "Weiter" }).click();
  await page.waitForURL(/\/onboarding\/done/);

  const stored = await page.evaluate(() => localStorage.getItem("workly_standard_times_v1"));
  expect(JSON.parse(stored ?? "{}")).toMatchObject({ friEnd: "15:30", monThuEnd: "17:00" });

  const { data } = await admin.from("salary_settings")
    .select("monthly_target_hours, hourly_rate").eq("user_id", userId);
  expect(data).toHaveLength(1);
  expect(Number(data![0]!.monthly_target_hours)).toBe(174.42); // 40,25 × 52 / 12
  expect(Number(data![0]!.hourly_rate)).toBe(0);

  // 3.2: Standardzeiten auch im Profil (Migration 040) …
  const { data: prof } = await admin.from("profiles").select("standard_times").eq("user_id", userId).single();
  expect(prof?.standard_times).toMatchObject({ friEnd: "15:30", monThuEnd: "17:00" });

  // 3.5: Dashboard-Guide hakt Standardzeiten ab; Stundenlohn (0) noch offen
  await page.goto("/dashboard");
  await expect(page.getByText("In 3 Schritten startklar", { exact: true })).toBeVisible();
  await expect(page.getByText("Erledigt ✓")).toHaveCount(1);
  await expect(page.getByLabel("Schritt 2 erledigt")).toBeVisible();
  await expect(page.getByText("Lohn einstellen →")).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("3-dashboard.png"), fullPage: true });

  // Gehalt-Seite: zeigt 0 €/h + Soll aus der Einrichtung und überschreibt sie nicht per Auto-Save
  // (früher: Standardwerte 15 €/h / 174 h geladen, bevor die User-ID da war, und gespeichert)
  await page.goto("/salary");
  await expect(page.locator('div:has(> label:has-text("Stundenlohn (€)")) > input')).toHaveValue("0");
  await expect(page.locator('div:has(> label:has-text("Sollstunden/Monat")) > input')).toHaveValue("174.42");
  await page.waitForTimeout(1500); // Auto-Save-Debounce 600 ms
  const { data: after } = await admin.from("salary_settings")
    .select("monthly_target_hours, hourly_rate").eq("user_id", userId)
    .order("created_at", { ascending: false }).limit(1).single();
  expect(Number(after!.hourly_rate)).toBe(0);
  expect(Number(after!.monthly_target_hours)).toBe(174.42);
});

test("Anderes Gerät (leerer Speicher): Standardzeiten kommen aus dem Profil", async ({ browser }) => {
  const ctx = await browser.newContext(); // eigener, leerer localStorage
  const page = await ctx.newPage();
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

  await page.goto("/tracker");
  await expect.poll(async () => JSON.parse(
    (await page.evaluate(() => localStorage.getItem("workly_standard_times_v1"))) ?? "{}",
  ).friEnd).toBe("15:30");
  await ctx.close();
});

/** Profil-Abgleich fertig: Zeiten aus dem Profil liegen auf dem Gerät (die Karte zeigt sie nicht, nur das Fenster). */
const synced = (p: Page, part: string) => expect.poll(() =>
  p.evaluate(() => localStorage.getItem("workly_standard_times_v1") ?? "")).toContain(part);

test("Freitag frei: Jahres-Befüllung füllt nur Mo–Do", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

  await page.goto("/settings");
  await synced(page, '"friEnd":"15:30"');
  // 29.12.2026: Karte zeigt nur "Einstellen"; Tage und Zeiten erst im Fenster
  await expect(page.getByRole("button", { name: "Einstellen", exact: true })).toBeVisible();
  await expect(page.getByText(/Min\. Pause/)).toHaveCount(0);
  await expect(page.locator('input[type="time"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Einstellen", exact: true }).click();
  await expect(page.getByLabel("Fr Ende")).toHaveValue("15:30");
  await page.getByLabel("Fr arbeiten").uncheck();
  await page.getByRole("dialog").getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("dialog", { name: "Zeiten pro Wochentag" })).toBeHidden();
  const year = new Date().getFullYear() + 1;
  await page.locator("#af-year").selectOption(String(year));
  page.on("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: new RegExp(`${year} komplett befüllen · \\d+ Werktage offen`) }).click();
  await expect(page.getByText(`${year} ist komplett befüllt`)).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Einstellen", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("freitag-frei.png") });

  const { data } = await admin.from("time_entries").select("date")
    .eq("user_id", userId).gte("date", `${year}-01-01`).lte("date", `${year}-12-31`);
  expect(data!.length).toBeGreaterThan(150);
  expect(data!.some((r) => new Date(`${r.date}T12:00:00`).getDay() === 5)).toBe(false);
});

test("7 Tage einzeln: speichern, neu laden, Jahr füllen", async ({ page, browser }) => {
  const login = async (p: typeof page) => {
    await p.goto("/login");
    const nur = p.getByRole("button", { name: "Nur notwendige" });
    if (await nur.isVisible()) await nur.click();
    await p.locator('input[type="email"]').fill(email);
    await p.locator('input[type="password"]').fill(password);
    await p.locator('button[type="submit"]').click();
    await p.waitForURL((u) => !u.pathname.startsWith("/login"));
  };
  await admin.from("time_entries").delete().eq("user_id", userId);
  await login(page);
  await page.goto("/settings");
  await synced(page, '"friEnd":"00:00"');
  await page.getByRole("button", { name: "Einstellen", exact: true }).click();
  const modal = page.getByRole("dialog", { name: "Zeiten pro Wochentag" });
  await expect(modal.getByText("frei", { exact: true })).toHaveCount(3); // Fr, Sa, So

  // Handy: nichts ragt aus dem Fenster
  const box = (await modal.boundingBox())!;
  const pause = (await modal.getByLabel("Mo Pause in Minuten").boundingBox())!;
  expect(pause.x + pause.width).toBeLessThanOrEqual(box.x + box.width);

  await modal.getByLabel("Di Ende").fill("07:45");
  await modal.getByRole("button", { name: "Speichern" }).click();
  await expect(modal.getByRole("alert")).toContainText("Di: Beginn und Ende sind gleich");
  await modal.getByLabel("Di Ende").fill("12:00");
  await modal.getByLabel("Di Pause in Minuten").fill("0");
  await modal.getByLabel("So arbeiten").check();
  await modal.getByLabel("So Beginn").fill("10:00");
  await modal.getByLabel("So Ende").fill("14:00");
  await modal.getByLabel("So Pause in Minuten").fill("0");
  await page.screenshot({ path: test.info().outputPath("7-tage.png") });
  await modal.getByRole("button", { name: "Speichern" }).click();
  await expect(modal).toBeHidden();
  await expect(page.getByText(/bleiben unverändert\. Ändere sie nur/)).toBeVisible();
  await page.getByRole("button", { name: "Einstellen", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("7-tage-karte.png") });

  // anderes Gerät: kommt aus dem Profil
  await expect.poll(async () => {
    const { data } = await admin.from("profiles").select("standard_times").eq("user_id", userId).single();
    return (data?.standard_times as { days?: unknown[] })?.days?.length;
  }).toBe(7);
  const ctx = await browser.newContext();
  const other = await ctx.newPage();
  await login(other);
  await other.goto("/settings");
  await synced(other, "10:00");
  await other.getByRole("button", { name: "Einstellen", exact: true }).click();
  await expect(other.getByLabel("So Beginn")).toHaveValue("10:00");
  await expect(other.getByLabel("Di Ende")).toHaveValue("12:00");
  await ctx.close();

  const year = new Date().getFullYear() + 1;
  await page.locator("#af-year").selectOption(String(year));
  let asked = "";
  page.on("dialog", (d) => { asked = d.message(); void d.accept(); });
  await page.getByRole("button", { name: new RegExp(`${year} komplett befüllen`) }).click();
  await expect(page.getByText(`${year} ist komplett befüllt`)).toBeVisible({ timeout: 20_000 });
  expect(asked).toContain("Frei: Fr, Sa");

  // Kein Knopf, der die Sollstunden ändert (20.12.2026: freie Freitage aus Überstunden, Soll bleibt)
  await expect(page.getByRole("button", { name: /Sollstunden/ })).toHaveCount(0);
  const { data: soll } = await admin.from("salary_settings").select("monthly_target_hours").eq("user_id", userId);
  expect(soll!.map((r) => Number(r.monthly_target_hours))).toEqual([174.42]);
  const { data } = await admin.from("time_entries").select("date, start_time, end_time")
    .eq("user_id", userId).gte("date", `${year}-01-01`).lte("date", `${year}-12-31`);
  const on = (dow: number) => data!.filter((r) => new Date(`${r.date}T12:00:00`).getDay() === dow);
  expect(on(2)[0]).toMatchObject({ start_time: "07:45:00", end_time: "12:00:00" });
  expect(on(0)[0]).toMatchObject({ start_time: "10:00:00", end_time: "14:00:00" });
  expect(on(5)).toHaveLength(0);
  expect(on(6)).toHaveLength(0);

  // Zeiten ändern und erneut füllen: gefüllte Tage ziehen mit, freier Tag verschwindet, eigener Tag bleibt
  const thursdays = on(4).map((r) => r.date).sort();
  await admin.from("time_entries").update({ tags: [], end_time: "11:00" }).eq("user_id", userId).eq("date", thursdays[0]!);
  await page.getByRole("button", { name: "Einstellen", exact: true }).click();
  await modal.getByRole("checkbox", { name: /Do/ }).uncheck();
  await modal.getByRole("button", { name: "Speichern" }).click();
  await page.reload();
  await page.locator("#af-year").selectOption(String(year));
  await page.getByRole("button", { name: new RegExp(`${year} an neue Zeiten anpassen`) }).click();
  await expect(page.getByText(`${thursdays.length - 1} freie Tage gelöscht.`)).toBeVisible({ timeout: 20_000 });
  const { data: after } = await admin.from("time_entries").select("date")
    .eq("user_id", userId).gte("date", `${year}-01-01`).lte("date", `${year}-12-31`);
  expect(after!.filter((r) => new Date(`${r.date}T12:00:00`).getDay() === 4).map((r) => r.date)).toEqual([thursdays[0]]);
});

// 29.12.2026: langsames Internet → Fenster zeigte 07:45–17:00, "Speichern" überschrieb die eigenen Zeiten
test("Langsames Internet: Fenster öffnet erst mit den eigenen Zeiten", async ({ browser }) => {
  const mine = { monThuStart: "06:30", monThuEnd: "15:00", monThuPause: 30, friStart: "06:30", friEnd: "12:00", friPause: 0 };
  expect((await admin.from("profiles").update({ standard_times: mine }).eq("user_id", userId)).error).toBeNull();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  let mode: "fail" | "slow" = "fail";
  let release = () => {};
  const gate = new Promise<void>((r) => { release = r; });
  await page.route(/profiles\?select=standard_times/, async (route) => {
    if (mode === "fail") return route.abort();
    await gate;
    return route.continue();
  });
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
  await page.goto("/settings");

  // nicht ladbar: kein Fenster mit fremden Zeiten, Jahr füllen gesperrt
  await expect(page.getByText(/Deine Zeiten konnten nicht geladen werden/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: /komplett befüllen/ })).toBeDisabled();
  mode = "slow";
  await page.getByRole("button", { name: "Erneut laden" }).click();
  await expect(page.getByRole("button", { name: "Lädt…" })).toBeDisabled();
  release();
  await page.getByRole("button", { name: "Einstellen", exact: true }).click();
  const modal = page.getByRole("dialog", { name: "Zeiten pro Wochentag" });
  await expect(modal.getByLabel("Mo Beginn")).toHaveValue("06:30");
  await modal.getByLabel("Mo Ende").fill("16:00");
  await modal.getByRole("button", { name: "Speichern" }).click();
  await expect.poll(async () => {
    const { data } = await admin.from("profiles").select("standard_times").eq("user_id", userId).single();
    return data?.standard_times;
  }).toMatchObject({ days: expect.arrayContaining([{ start: "06:30", end: "16:00", pause: 30 }, { start: "06:30", end: "12:00", pause: 0 }]) });
  await ctx.close();
});

test("Gefülltes Jahr löschen: eigene Tage bleiben; in einer Firma gesperrt", async ({ page }) => {
  const year = new Date().getFullYear() + 1;
  const rows = async () => (await admin.from("time_entries").select("date")
    .eq("user_id", userId).gte("date", `${year}-01-01`).lte("date", `${year}-12-31`)).data!.map((r) => r.date as string);
  await admin.from("time_entries").delete().eq("user_id", userId);
  const day = (date: string, tags: string[]) => ({
    user_id: userId, date, day_type: "arbeiten", start_time: "08:00", end_time: "12:00", break_minutes: 0, tags,
  });
  const own = `${year}-02-03`;
  const seed = [day(`${year}-02-01`, ["autofill"]), day(`${year}-02-02`, ["autofill"]), day(own, [])];
  expect((await admin.from("time_entries").insert(seed)).error).toBeNull();
  const { data: co, error } = await admin.from("companies").insert({ name: `E2E Löschen ${Date.now()}` }).select("id").single();
  expect(error).toBeNull();
  const button = page.getByRole("button", { name: `Automatisch gefüllte Tage in ${year} löschen` });
  try {
    await page.goto("/login");
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((u) => !u.pathname.startsWith("/login"));

    // In der Firma: kein Knopf, und die Route lehnt ab
    await admin.from("profiles").update({ company_id: co!.id, role: "employee" }).eq("user_id", userId);
    await page.goto("/settings");
    await page.locator("#af-year").selectOption(String(year));
    await expect(page.getByText(/bei Firmenkonten ausgeschaltet/)).toBeVisible();
    await expect(button).toHaveCount(0);
    expect(await page.evaluate(async (y) => (await fetch(`/api/account/year-fill?year=${y}`, { method: "DELETE" })).status, year)).toBe(403);
    expect(await rows()).toHaveLength(3);
  } finally {
    await admin.from("profiles").update({ company_id: null, role: "individual" }).eq("user_id", userId);
    await admin.from("company_memberships").delete().eq("user_id", userId);
    await admin.from("companies").delete().eq("id", co!.id);
  }

  // Ohne Firma: nur die automatisch gefüllten Tage verschwinden
  await page.evaluate(() => { localStorage.removeItem("REACT_QUERY_OFFLINE_CACHE"); });
  await page.context().clearCookies();
  await page.goto("/login");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
  await page.goto("/settings");
  await page.locator("#af-year").selectOption(String(year));
  await button.scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("jahr-loeschen.png") });
  let asked = "";
  page.on("dialog", (d) => { asked = d.message(); void d.accept(); });
  await button.click();
  await expect(page.getByText(`2 Tage in ${year} gelöscht.`)).toBeVisible();
  expect(asked).toContain("2 automatisch gefüllte Tage");
  await expect(button).toHaveCount(0);
  expect(await rows()).toEqual([own]);
});
