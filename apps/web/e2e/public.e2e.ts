import { test, expect } from "@playwright/test";

/** Öffentliche Seiten laden ohne Konsolenfehler (Tanıtım + araç sayfaları). */
const PAGES = [
  ["/", /Stundly/],
  ["/stundenzettel-excel-vorlage", /Stundenzettel-Vorlage für Excel/],
  ["/stundenzettel-vorlage", /Stundenzettel-Vorlage 2027 und 2026 als PDF/],
  ["/stundenzettel-digitalisieren", /Stundenzettel digitalisieren/],
  ["/ueberstundenrechner", /Überstunden/],
  ["/notdienstplan-vorlage", /Notdienstplan-Vorlage für Excel und PDF/],
  ["/urlaubsantrag-vorlage", /Urlaubsantrag-Vorlage als PDF/],
  ["/rapportzettel-vorlage", /Rapportzettel-Vorlage als PDF/],
  ["/arbeitszeitkonto-vorlage", /Arbeitszeitkonto-Vorlage für Excel/],
  ["/arbeitszeitrechner", /Arbeitszeitrechner mit Pause/],
  ["/arbeitszeiterfassung-pflicht-handwerk", /Was ist im Handwerk Pflicht/],
  ["/vergleich/crewmeister", /Stundly oder Crewmeister/],
  ["/vergleich/clockin", /Stundly oder clockin/],
  ["/login", /Anmelden|Login/i],
] as const;

for (const [path, heading] of PAGES) {
  test(`öffentlich: ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(path);
    await expect(page.locator("body")).toContainText(heading);
    expect(errors).toEqual([]);
  });
}

test("Andere Zeitzone oder anderer Monat als der Server: kein Hydration-Fehler (React 418)", async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  const amerika = await browser.newContext({ baseURL: baseURL!, locale: "en-US", timezoneId: "America/Los_Angeles" });
  for (const path of ["/pricing", "/register", "/demo"]) {
    const page = await amerika.newPage();
    page.on("pageerror", (e) => errors.push(`${path}: ${e.message.slice(0, 120)}`));
    await page.goto(path);
    await page.waitForTimeout(1500);
    await expect(page.locator("body")).not.toContainText("30. März 2027");
    await page.close();
  }
  await amerika.close();

  // Seite im alten Jahr gebaut, Besuch im neuen
  const jahr = new Date().getFullYear() + 1;
  const spaeter = await browser.newContext({ baseURL: baseURL!, locale: "de-DE", timezoneId: "Europe/Berlin" });
  await spaeter.clock.setFixedTime(new Date(`${jahr}-02-10T10:00:00Z`));
  for (const [path, jahrFeld] of [["/stundenzettel-vorlage", "#sz-jahr"], ["/stundenzettel-excel-vorlage", "#sx-jahr"], ["/arbeitszeitkonto-vorlage", "#ak-jahr"]] as const) {
    const page = await spaeter.newPage();
    page.on("pageerror", (e) => errors.push(`${path}: ${e.message.slice(0, 120)}`));
    await page.goto(path);
    await expect(page.locator(jahrFeld)).toHaveValue(String(jahr));
    if (path === "/stundenzettel-vorlage") await expect(page.locator("#sz-monat")).toHaveValue("2");
    await page.waitForTimeout(1000);
    await page.close();
  }
  await spaeter.close();
  expect(errors).toEqual([]);
});

test("Vorlagen lassen sich ohne Anmeldung herunterladen", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("stundly_cookie_consent", "rejected"));
  const datei = async (knopf: string) => {
    const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: knopf }).click()]);
    return d.suggestedFilename();
  };
  await page.goto("/notdienstplan-vorlage");
  expect(await datei("Als Excel herunterladen")).toMatch(/^Notdienstplan_\d{4}-\d{2}-\d{2}\.xlsx$/);
  expect(await datei("Als PDF herunterladen")).toMatch(/^Notdienstplan_\d{4}-\d{2}-\d{2}\.pdf$/);
  await page.goto("/urlaubsantrag-vorlage");
  expect(await datei("Urlaubsantrag als PDF")).toBe("Urlaubsantrag.pdf");
  await page.goto("/rapportzettel-vorlage");
  expect(await datei("Rapportzettel als PDF")).toBe("Rapportzettel.pdf");
  await page.goto("/arbeitszeitkonto-vorlage");
  expect(await datei("herunterladen")).toMatch(/^Arbeitszeitkonto_\d{4}\.xlsx$/);
  await page.goto("/stundenzettel-vorlage");
  expect(await datei("Alle 12 Monate")).toMatch(/^Stundenzettel_\d{4}\.pdf$/);
});

test("Startseite ohne Preis-Countdown und ohne Beta-Preis (Besucher schreckten Beträge ab)", async ({ page }) => {
  await page.goto("/");
  const body = page.locator("body");
  await expect(body).toContainText("Keine Kreditkarte");
  await expect(body).not.toContainText(/noch \d+ Tage/);
  await expect(body).not.toContainText("Für Beta-Tester danach ab");
  await expect(body).not.toContainText("dauerhaft 50 %");
});

test("Startseite: Video lädt erst beim Abspielen und läuft dann mit Ton", async ({ page }) => {
  const geladen: string[] = [];
  page.on("request", (r) => { if (r.url().endsWith(".webm")) geladen.push(r.url()); });
  await page.goto("/");
  const video = page.locator("video");
  await video.scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  expect(geladen).toEqual([]);
  await page.getByRole("button", { name: "Video abspielen" }).tap();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.5);
  expect(await video.evaluate((v: HTMLVideoElement) => [Math.round(v.duration), v.muted])).toEqual([59, false]);
  await expect(page.getByRole("button", { name: "Video abspielen" })).toHaveCount(0);
});

test("Startseite: nicht abspielbares Video zeigt einen Hinweis mit Demo-Link", async ({ page }) => {
  await page.route("**/*.webm", (r) => r.fulfill({ status: 200, contentType: "video/webm", body: "kaputt" }));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Video abspielen" }).tap();
  await expect(page.getByText("Das Video lässt sich gerade nicht abspielen.")).toBeVisible();
});
