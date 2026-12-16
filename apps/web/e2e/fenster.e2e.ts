import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "crypto";
import { loadE2eEnv } from "./env";

/**
 * Denetim 16.12 #15/#16: Fenster (Gehalt "+ Eintragen", Einstellungen "Alle Daten zurücksetzen")
 * liegen über Cookie-Banner und Support-Knopf, Escape schließt sie, der Hintergrund scrollt nicht.
 * Berichte: Tagestabelle läuft nicht rechts aus dem Bild, sondern scrollt im eigenen Rahmen.
 * Cookie-Banner bleibt absichtlich offen (nicht "Nur notwendige" klicken).
 */
const env = loadE2eEnv();
const admin = createClient(env.url, env.service, { auth: { persistSession: false } });

const email = `e2e-fenster-${Date.now()}@example.com`;
const password = randomBytes(12).toString("base64url") + "A1!";
let userId = "";
const now = new Date();
const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

test.use({ viewport: { width: 390, height: 844 } });

test.beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: "E2E Fenster" },
  });
  if (error) throw error;
  userId = data.user.id;
  await admin.from("salary_settings").insert({ user_id: userId, valid_from: `${now.getFullYear()}-01-01`, monthly_target_hours: 174, hourly_rate: 20 });
  await admin.from("time_entries").insert(["01", "02"].map((d) => ({
    user_id: userId, date: `${ym}-${d}`, day_type: "arbeiten", start_time: "07:00", end_time: "16:00", break_minutes: 30,
  })));
});

test.afterAll(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

async function login(page: Page) {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

/** Oberstes Element in der Mitte des Knopfs ist der Knopf selbst (nichts liegt darüber). */
async function expectOnTop(page: Page, name: RegExp) {
  const btn = page.locator('[role="dialog"] button', { hasText: name }).first();
  await btn.scrollIntoViewIfNeeded();
  const box = await btn.boundingBox();
  if (!box) throw new Error("Knopf ohne Box");
  for (const x of [box.x + 10, box.x + box.width / 2, box.x + box.width - 10]) {
    const covered = await page.evaluate(([px, py]) => {
      // Next-Dev-Indikator (nextjs-portal) gibt es nur im Dev-Server, nicht in der App
      const el = document.elementsFromPoint(px, py).find((e) => e.tagName !== "NEXTJS-PORTAL");
      return el?.closest('[role="dialog"] button') ? null : (el?.outerHTML.slice(0, 120) ?? "nichts");
    }, [x, box.y + box.height / 2] as [number, number]);
    expect(covered).toBeNull();
  }
}

test("Gehalt: Eintragen-Fenster über Cookie-Banner, Escape schließt, Hintergrund gesperrt", async ({ page }) => {
  await login(page);
  await page.goto("/salary");
  await page.getByRole("button", { name: /Eintragen|Bearbeiten/ }).first().click();
  const dialog = page.locator('[role="dialog"][aria-modal="true"]'); // nicht der Cookie-Banner (auch role="dialog")
  await expect(dialog).toBeVisible();
  await expectOnTop(page, /^Speichern/);
  await expect(page.locator(".support-fab")).toBeHidden();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  await expect(page.getByLabel("Notiz (optional)")).toBeVisible(); // Label mit Feld verbunden
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
});

test("Einstellungen: Zurücksetzen-Fenster über Cookie-Banner, Escape schließt", async ({ page }) => {
  await login(page);
  await page.goto("/settings");
  await page.getByRole("button", { name: /Alle Daten zurücksetzen/ }).click();
  const dialog = page.locator('[role="dialog"][aria-modal="true"]'); // nicht der Cookie-Banner (auch role="dialog")
  await expect(dialog).toBeVisible();
  await expectOnTop(page, /Endgültig löschen/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("Berichte: Tagestabelle läuft nicht rechts aus dem Bild (320px)", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await login(page);
  await page.goto("/reports");
  const scroller = page.locator(".report-table-scroll");
  await expect(scroller).toBeVisible();
  const r = await scroller.evaluate((el) => {
    el.scrollLeft = 1000;
    const head = el.querySelector(".report-table-header")!.lastElementChild!.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return { scrolled: el.scrollLeft > 0, stdVisible: head.right <= box.right + 1 };
  });
  expect(r.scrolled).toBe(true);
  expect(r.stdVisible).toBe(true); // "Std"-Spalte erreichbar
  // Seitenkopf klebt nicht mehr (241px auf 320px)
  expect(await page.locator(".page-header").evaluate((el) => getComputedStyle(el).position)).toBe("static");
});
