import { test, expect } from "@playwright/test";

/** § 312k BGB: "Verträge hier kündigen" in der Fußzeile → Bestätigungsseite → "jetzt kündigen" → Beleg mit Datum/Uhrzeit. */
test("Kündigung ohne Login über die Fußzeile", async ({ page }) => {
  await page.goto("/agb");
  await page.getByRole("link", { name: "Verträge hier kündigen", exact: true }).first().click();
  await expect(page).toHaveURL(/\/kuendigen$/);

  const absenden = page.getByRole("button", { name: "jetzt kündigen", exact: true });
  await expect(absenden).toBeVisible();

  // Pflichtfelder leer → Browser-Validierung, kein Beleg
  await absenden.click();
  await expect(page.getByText("Deine Kündigung ist eingegangen")).toHaveCount(0);

  // "zum frühestmöglichen Zeitpunkt" ist vorausgewählt
  await expect(page.getByLabel("Zum frühestmöglichen Zeitpunkt")).toBeChecked();
  await expect(page.getByLabel("Ordentliche Kündigung", { exact: true })).toBeChecked();

  await page.getByLabel("Dein Name").fill("E2E Kündigung");
  await page.getByLabel("E-Mail-Adresse deines Stundly-Kontos").fill("e2e-kuendigung@example.com");
  await page.getByLabel("Welchen Vertrag kündigst du?").selectOption("individual");
  // Bestätigungsadresse wird aus dem Kontofeld übernommen (auch ohne das Feld zu verlassen)
  await expect(page.getByLabel("E-Mail-Adresse für die Kündigungsbestätigung")).toHaveValue("e2e-kuendigung@example.com");

  await absenden.click();

  await expect(page.getByRole("heading", { name: "Deine Kündigung ist eingegangen" })).toBeVisible();
  await expect(page.getByText(/Abgegeben am \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2} Uhr/)).toBeVisible();
  await expect(page.getByText("Eingang der Kündigung")).toBeVisible();
  await expect(page.getByText("zum frühestmöglichen Zeitpunkt").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Als PDF speichern / Drucken" })).toBeVisible();
});
