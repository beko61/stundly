import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "crypto";
import { loadE2eEnv } from "./env";

/**
 * Handy: Im Urlaubs-Panel muss der unterste Knopf ("Speichern") sichtbar und klickbar sein —
 * nicht von der unteren Navigation oder dem Support-Knopf verdeckt.
 */
const env = loadE2eEnv();
const admin = createClient(env.url, env.service, { auth: { persistSession: false } });

const email = `e2e-urlaub-${Date.now()}@example.com`;
const password = randomBytes(12).toString("base64url") + "A1!";
let userId = "";

test.use({ viewport: { width: 375, height: 667 } });

test.beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: "E2E Urlaub" },
  });
  if (error) throw error;
  userId = data.user.id;
});

test.afterAll(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

test("Urlaub-Panel auf dem Handy: Speichern-Knopf liegt oben, nichts verdeckt ihn", async ({ page }) => {
  await page.goto("/login");
  const nur = page.getByRole("button", { name: "Nur notwendige" });
  if (await nur.isVisible()) await nur.click();
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

  await page.goto("/vacation");
  await page.getByRole("button", { name: "Neuer Antrag" }).first().click();
  await expect(page.getByRole("heading", { name: "Urlaub planen" })).toBeVisible();

  const save = page.locator('button[type="submit"]', { hasText: "Speichern" });
  await save.scrollIntoViewIfNeeded();
  const box = await save.boundingBox();
  if (!box) throw new Error("Speichern-Knopf ohne Box");
  // Mitte, linker und rechter Rand des Knopfs: oberstes Element muss der Knopf sein
  for (const x of [box.x + 10, box.x + box.width / 2, box.x + box.width - 10]) {
    const y = box.y + box.height / 2;
    const covered = await page.evaluate(([px, py]) => {
      const el = document.elementFromPoint(px, py);
      const btn = el?.closest('button[type="submit"]');
      return btn ? null : (el?.outerHTML.slice(0, 120) ?? "nichts");
    }, [x, y] as [number, number]);
    expect(covered, `Punkt ${Math.round(x)},${Math.round(y)}`).toBeNull();
  }
  expect(box.y + box.height).toBeLessThanOrEqual(667);
});
