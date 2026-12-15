import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "crypto";
import { loadE2eEnv } from "./env";

/**
 * Übertrags-Kette (Nutzer 15.12.2026): Saldo 2025 → automatischer Übertrag 2026 → muss auch in den
 * automatischen Übertrag 2027 einfließen. Berichte nächstes Jahr "inkl. Übertrag aus <dieses Jahr>"
 * = Berichte dieses Jahr "Gesamt Überstunden".
 */
const env = loadE2eEnv();
const admin = createClient(env.url, env.service, { auth: { persistSession: false } });
const email = `e2e-kette-${Date.now()}@example.com`;
const password = randomBytes(12).toString("base64url") + "A1!";
let userId = "";
const thisYear = new Date().getFullYear();
const last = thisYear - 1;
const next = thisYear + 1;

test.beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: "E2E Kette" },
  });
  if (error) throw error;
  userId = data.user.id;
  const { error: e1 } = await admin.from("salary_settings")
    .insert({ user_id: userId, valid_from: `${last}-01-01`, monthly_target_hours: 174, hourly_rate: 20 });
  if (e1) throw e1;
  const { error: e2 } = await admin.from("time_entries").insert([
    { user_id: userId, date: `${last}-03-02`, day_type: "arbeiten", start_time: "07:00", end_time: "17:00", break_minutes: 0 },
    { user_id: userId, date: `${thisYear}-01-05`, day_type: "arbeiten", start_time: "07:00", end_time: "17:00", break_minutes: 0 },
  ]);
  if (e2) throw e2;
});

test.afterAll(async () => {
  if (userId) {
    await admin.from("time_entries").delete().eq("user_id", userId);
    await admin.from("salary_settings").delete().eq("user_id", userId);
    await admin.auth.admin.deleteUser(userId);
  }
});

test("Übertrag-Kette: automatischer Übertrag des Vorjahres fließt ins nächste Jahr", async ({ page }) => {
  await page.goto("/login");
  const nur = page.getByRole("button", { name: "Nur notwendige" });
  if (await nur.isVisible()) await nur.click();
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

  await page.goto("/reports");
  await page.getByRole("tab", { name: /Jahr/ }).click();
  const card = page.locator(".card", { hasText: "Gesamt Überstunden" });
  await expect(card).toContainText(`Übertrag aus ${last}`, { timeout: 30_000 });
  const gesamt = (await card.innerText()).split("\n")[1]!.trim(); // z. B. "−3900h"
  expect(gesamt).toMatch(/h/);

  await page.getByLabel("Jahr auswählen").selectOption(String(next));
  await expect(card).toContainText(`inkl. Übertrag aus ${thisYear}: ${gesamt}`, { timeout: 30_000 });
});
