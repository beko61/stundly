import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "crypto";
import { loadE2eEnv } from "./env";

/**
 * Lohn-Vorbereitung: wer im Monat zur Firma gehörte.
 *  - "Löschen" (soft-delete) darf vergangene Monate nicht verändern — die Person bleibt, markiert "gelöscht".
 *  - Wer neu beitritt, erscheint nicht in Monaten vor dem Beitritt (kein −174 h).
 */
const env = loadE2eEnv();
test.use({ storageState: { cookies: [], origins: [{ origin: "http://localhost:3200", localStorage: [{ name: "stundly_cookie_consent", value: "rejected" }] }] } });
const admin = createClient(env.url, env.service, { auth: { persistSession: false } });

const stamp = Date.now();
const pw = () => randomBytes(12).toString("base64url") + "A1!";
const boss = { email: `e2e-lm-boss-${stamp}@example.com`, password: pw(), id: "" };
const lena = { email: `e2e-lm-lena-${stamp}@example.com`, password: pw(), id: "" };
const neu  = { email: `e2e-lm-neu-${stamp}@example.com`,  password: pw(), id: "" };
const users = [boss, lena, neu];
let companyId = "";

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = new Date();
const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);       // Vormonat
const next = new Date(today.getFullYear(), today.getMonth() + 1, 1);       // Monat nach der Löschung
const joinedLena = iso(new Date(today.getFullYear(), today.getMonth() - 3, 1));
const lohnUrl = (d: Date) => `/company/lohn?year=${d.getFullYear()}&month=${d.getMonth() + 1}`;

test.beforeAll(async () => {
  for (const u of users) {
    const { data, error } = await admin.auth.admin.createUser({ email: u.email, password: u.password, email_confirm: true });
    if (error) throw error;
    u.id = data.user.id;
  }
  const { data: co, error } = await admin.from("companies").insert({ name: "E2E Lohn Mitglieder GmbH", slug: `e2e-lm-${stamp}` }).select("id").single();
  if (error) throw error;
  companyId = co.id as string;

  await admin.from("profiles").update({ company_id: companyId, role: "company_admin", full_name: "Chef E2E" }).eq("user_id", boss.id);
  await admin.from("profiles").update({ company_id: companyId, role: "employee", full_name: "Lena Löschen" }).eq("user_id", lena.id);
  await admin.from("profiles").update({ company_id: companyId, role: "employee", full_name: "Nils Neu" }).eq("user_id", neu.id);
  // Lena ist seit drei Monaten dabei (Trigger setzt joined_at = heute)
  await admin.from("company_memberships").update({ joined_at: joinedLena }).eq("user_id", lena.id).eq("company_id", companyId);

  // Lena hat im Vormonat gearbeitet: 2 Tage à 7,5 h
  for (const day of [3, 4]) {
    const { error: e } = await admin.from("time_entries").insert({
      user_id: lena.id, date: iso(new Date(prev.getFullYear(), prev.getMonth(), day)),
      start_time: "07:00", end_time: "15:00", break_minutes: 30, day_type: "arbeiten",
    });
    if (e) throw e;
  }
});

test.afterAll(async () => {
  for (const u of users) if (u.id) await admin.from("time_entries").delete().eq("user_id", u.id);
  for (const u of users) if (u.id) await admin.auth.admin.deleteUser(u.id);
  if (companyId) await admin.from("companies").delete().eq("id", companyId);
});

async function loginAs(page: Page, u: { email: string; password: string }) {
  await page.goto("/login");
  const nur = page.getByRole("button", { name: "Nur notwendige" });
  if (await nur.isVisible()) await nur.click();
  await page.locator('input[type="email"]').fill(u.email);
  await page.locator('input[type="password"]').fill(u.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

const row = (page: Page, name: string) => page.locator("tbody tr", { hasText: name });

test("Neu beigetreten: nicht in Monaten vor dem Beitritt", async ({ page }) => {
  await loginAs(page, boss);
  await page.goto(lohnUrl(prev));
  await expect(row(page, "Lena Löschen")).toBeVisible({ timeout: 30_000 });
  await expect(row(page, "Nils Neu")).toHaveCount(0);
  // Chef ohne eigene Einträge ist kein Mitarbeiter mit Soll
  await expect(row(page, "Chef E2E")).toHaveCount(0);
  // ab dem Beitrittsmonat dabei
  await page.goto(lohnUrl(today));
  await expect(row(page, "Nils Neu")).toBeVisible({ timeout: 30_000 });
});

test("Löschen: Vormonat bleibt unverändert, Person als gelöscht markiert; danach nicht mehr gelistet", async ({ page }) => {
  await loginAs(page, boss);
  await page.goto(lohnUrl(prev));
  const sumBefore = await row(page, "Summe").innerText();
  await expect(row(page, "Lena Löschen")).toContainText("15:00");

  await page.goto("/company/employees");
  page.once("dialog", (d) => void d.accept());
  await page.locator(".card", { hasText: "Lena Löschen" }).getByRole("button", { name: "Löschen" }).click();
  await expect(page.getByRole("button", { name: /Gelöschte Mitarbeiter \(1\)/ })).toBeVisible();

  // Daten wirklich erhalten
  const { data: kept } = await admin.from("time_entries").select("date").eq("user_id", lena.id);
  expect(kept ?? []).toHaveLength(2);

  await page.goto(lohnUrl(prev));
  await expect(row(page, "Lena Löschen")).toContainText("gelöscht", { timeout: 30_000 });
  await expect(row(page, "Lena Löschen")).toContainText("15:00");
  expect(await row(page, "Summe").innerText()).toBe(sumBefore);

  // Monatsauswertung / DATEV-Daten: ebenfalls enthalten
  const data = await page.evaluate(async (q) => (await fetch(`/api/company/reports/data?${q}`)).json(),
    `year=${prev.getFullYear()}&month=${prev.getMonth() + 1}`) as { employees: { profile: { full_name: string } }[] };
  expect(data.employees.map((e) => e.profile.full_name)).toContain("Lena Löschen");

  // Monat nach der Löschung: nicht mehr dabei
  await page.goto(lohnUrl(next));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(row(page, "Lena Löschen")).toHaveCount(0);
});
