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

test("Übertrag-Kette: automatischer Übertrag des Vorjahres fließt ins nächste Jahr", async ({ page, browser }) => {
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
  await expect(card).toContainText("Stand heute");

  // Nächstes Jahr komplett Mo–Do geplant (freie Freitage) → Karte zeigt den Saldo am Jahresende
  const tage: string[] = [];
  for (const d = new Date(Date.UTC(next, 0, 1)); d.getUTCFullYear() === next; d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() >= 1 && d.getUTCDay() <= 4) tage.push(d.toISOString().slice(0, 10));
  }
  const { error } = await admin.from("time_entries").insert(tage.map((date) => ({
    user_id: userId, date, day_type: "arbeiten", start_time: "07:45", end_time: "17:00", break_minutes: 30,
  })));
  if (error) throw error;
  // Neuer Browser-Kontext (nur Anmeldung): sonst gilt der gespeicherte Cache noch 60 s
  const ctx = await browser.newContext();
  await ctx.addCookies(await page.context().cookies());
  const p2 = await ctx.newPage();
  await p2.goto("/reports");
  await p2.getByRole("tab", { name: /Jahr/ }).click();
  await p2.getByLabel("Jahr auswählen").selectOption(String(next));
  const card2 = p2.locator(".card", { hasText: "Gesamt Überstunden" });
  await expect(card2).toContainText(`Ende ${next} (geplant)`, { timeout: 30_000 });
  await expect(card2).toContainText(`inkl. Übertrag aus ${thisYear}: ${gesamt}`);
  expect((await card2.innerText()).split("\n")[1]!.trim()).not.toBe(gesamt);
  await expect(p2.getByText("Geplant", { exact: true })).toBeVisible();
  await ctx.close();
});
