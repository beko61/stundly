import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "crypto";
import { loadE2eEnv } from "./env";

/**
 * Audit 16.12.2026: negative Pause darf nicht gespeichert werden (#1), Tageszeile per Tastatur
 * (Enter) öffnen, Fokus kehrt nach dem Schließen zur Zeile zurück. Konto wird am Ende gelöscht.
 */
const env = loadE2eEnv();
const admin = createClient(env.url, env.service, { auth: { persistSession: false } });

const email = `e2e-zeitval-${Date.now()}@example.com`;
const password = randomBytes(12).toString("base64url") + "A1!";
let userId = "";

test.beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: "E2E Zeit" },
  });
  if (error) throw error;
  userId = data.user.id;
});

test.afterAll(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

test("Negative Pause wird nicht gespeichert; Tageszeile öffnet mit Enter", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Nur notwendige" }).click();
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

  await page.goto("/tracker");
  const today = new Date().getDate();
  const row = page.locator(".day-entry").nth(today - 1);
  await expect(row).toContainText(String(today).padStart(2, "0"));

  // Tastatur: Zeile fokussieren, Enter öffnet das Fenster
  const rowButton = row.locator('[role="button"]').first();
  await rowButton.focus();
  await page.keyboard.press("Enter");
  const modal = page.locator('[aria-labelledby="time-entry-modal-title"]');
  await expect(modal).toBeVisible();

  // Negative Pause → Fehler, Fenster bleibt offen, nichts gespeichert
  // An Feiertagen (z.B. 26.12.) ist "Feiertag" vorgewählt — ohne Zeitfelder
  await modal.getByRole("button", { name: "Arbeiten" }).click();
  await modal.getByLabel("Beginn").fill("08:00");
  await modal.getByLabel("Ende").fill("16:00");
  await modal.getByLabel("Pause (Minuten)").fill("-30");
  await modal.getByRole("button", { name: "Speichern" }).click();
  await expect(modal.getByRole("alert").filter({ hasText: "nicht negativ" })).toBeVisible();
  await expect(modal).toBeVisible();

  // Escape schließt, Fokus ist wieder auf der Tageszeile
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(rowButton).toBeFocused();

  // In der Datenbank steht nichts für heute
  const d = new Date();
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const { data } = await admin.from("time_entries").select("id").eq("user_id", userId).eq("date", iso);
  expect(data ?? []).toHaveLength(0);
});
