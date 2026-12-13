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
