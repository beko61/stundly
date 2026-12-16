import { test, expect } from "@playwright/test";

/** Denetim #27/#32/#33: Impressum überall, unbekannte Adressen = 404 (nicht /login), og:url = eigene Adresse. */
const OEFFENTLICH = [
  "/", "/pricing", "/firma", "/handwerker", "/notdienst-verwaltung", "/demo", "/kontakt",
  "/impressum", "/datenschutz", "/agb", "/avv",
  "/zuschlagsrechner", "/ueberstundenrechner", "/arbeitszeitrechner", "/notdienstpauschale-rechner", "/rufbereitschaft-verguetung",
  "/stundenzettel-vorlage", "/stundenzettel-excel-vorlage", "/stundenzettel-genehmigen", "/stundenzettel-digitalisieren",
  "/notdienstplan-vorlage", "/urlaubsantrag-vorlage", "/rapportzettel-vorlage", "/arbeitszeitkonto-vorlage",
  "/arbeitszeiterfassung-pflicht-handwerk",
  "/vergleich", "/vergleich/clockodo", "/vergleich/crewmeister", "/vergleich/clockin",
  "/login", "/register", "/forgot-password",
];

test("jede öffentliche Seite verlinkt Impressum und Datenschutz, og:url ist die eigene Adresse", async ({ request, baseURL }) => {
  test.setTimeout(240_000);
  for (const path of OEFFENTLICH) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    expect(html, `${path}: Impressum-Link`).toContain('href="/impressum"');
    expect(html, `${path}: Datenschutz-Link`).toContain('href="/datenschutz"');
    const ogUrl = html.match(/<meta property="og:url" content="([^"]*)"/)?.[1];
    expect(ogUrl, `${path}: og:url`).toBe(path === "/" ? baseURL : `${baseURL}${path}`);
    expect(html, `${path}: og:image`).toMatch(/<meta property="og:image" content="[^"]+"/);
  }
});

test("unbekannte Adresse liefert 404-Seite statt Umleitung auf /login", async ({ page }) => {
  for (const path of ["/gibtsnicht", "/vergleich/gibtsnicht"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
    expect(new URL(page.url()).pathname).toBe(path);
    await expect(page.getByRole("heading", { name: "Seite nicht gefunden" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Zur Startseite" })).toHaveAttribute("href", "/");
  }
});

test("geschützte App-Seiten leiten ohne Login weiter auf /login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});

test("/favicon.ico ist erreichbar", async ({ request }) => {
  const res = await request.get("/favicon.ico");
  expect(res.status()).toBe(200);
});
