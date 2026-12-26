import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "crypto";
import { loadE2eEnv } from "./env";

/**
 * 26.12.2026, Nutzerwunsch: Foto antippen → Vollbild, mit zwei Fingern zoomen, schließen → zurück in der App.
 * Mitarbeiter (Notdienst-Fenster) und Firma (Einsatz-Details) benutzen denselben PhotoViewer.
 */
const env = loadE2eEnv();
const admin = createClient(env.url, env.service, { auth: { persistSession: false } });

const stamp = Date.now();
const pw = () => randomBytes(12).toString("base64url") + "A1!";
const boss = { email: `e2e-foto-boss-${stamp}@example.com`, password: pw(), id: "" };
const emp  = { email: `e2e-foto-emp-${stamp}@example.com`, password: pw(), id: "" };
let companyId = "";

// Erster Montag des aktuellen Monats → Woche (bis Sonntag) gehört sicher zu diesem Monat
const now = new Date();
const first = new Date(now.getFullYear(), now.getMonth(), 1);
first.setDate(1 + ((8 - first.getDay()) % 7));
const ndDate = `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, "0")}-${String(first.getDate()).padStart(2, "0")}`;

test.beforeAll(async ({ browser }) => {
  const p = await browser.newPage({ viewport: { width: 900, height: 1200 } });
  await p.setContent(`<body style="margin:0;height:100vh;background:linear-gradient(45deg,#357,#fc6);font:80px sans-serif">Zähler 4711</body>`);
  const foto = `data:image/jpeg;base64,${(await p.screenshot({ type: "jpeg", quality: 60 })).toString("base64")}`;
  await p.close();

  for (const u of [boss, emp]) {
    const { data, error } = await admin.auth.admin.createUser({ email: u.email, password: u.password, email_confirm: true });
    if (error) throw error;
    u.id = data.user.id;
  }
  const { data: co, error } = await admin.from("companies").insert({ name: "E2E Foto GmbH", slug: `e2e-foto-${stamp}` }).select("id").single();
  if (error) throw error;
  companyId = co.id as string;
  await admin.from("profiles").update({ company_id: companyId, role: "company_admin", full_name: "Chef E2E" }).eq("user_id", boss.id);
  await admin.from("profiles").update({ company_id: companyId, role: "employee", full_name: "Nico Notdienst" }).eq("user_id", emp.id);
  const { data: nd, error: ndErr } = await admin.from("notdienst_entries")
    .insert({ user_id: emp.id, date: ndDate, start_time: "18:00", end_time: "20:00", kunde: "Frau Kraft" }).select("id").single();
  if (ndErr) throw ndErr;
  const { error: fErr } = await admin.from("notdienst_anhaenge").insert({ notdienst_id: nd.id, user_id: emp.id, art: "foto", data: foto });
  if (fErr) throw fErr;
});

test.afterAll(async () => {
  if (emp.id) await admin.from("notdienst_entries").delete().eq("user_id", emp.id);
  for (const u of [boss, emp]) if (u.id) await admin.auth.admin.deleteUser(u.id);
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

/** Echte Touch-Geste: zwei Finger um (x, y) von `from` auf `to` Pixel Abstand ziehen. */
async function pinch(page: Page, x: number, y: number, from: number, to: number) {
  const cdp = await page.context().newCDPSession(page);
  const pts = (d: number) => [{ x: x - d / 2, y, id: 1 }, { x: x + d / 2, y, id: 2 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pts(from) });
  for (let i = 1; i <= 8; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pts(from + ((to - from) * i) / 8) });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function pruefeVollbild(page: Page, shot: string) {
  await page.getByRole("button", { name: "Foto 1 vergrößern" }).tap();
  const viewer = page.getByRole("dialog", { name: "Foto 1" });
  await expect(viewer).toBeVisible();
  const img = viewer.getByRole("img");
  const { width: vw, height: vh } = page.viewportSize()!;
  const breite = async () => (await img.boundingBox())!.width;
  const start = await breite();
  expect(start).toBeGreaterThan(vw * 0.9); // füllt den Bildschirm
  await page.screenshot({ path: test.info().outputPath(`${shot}.png`) });

  await pinch(page, vw / 2, vh / 2, 100, 300);
  await expect.poll(breite).toBeGreaterThan(start * 2.5);
  await expect(viewer).toBeVisible(); // Zoomen darf nicht schließen
  await page.screenshot({ path: test.info().outputPath(`${shot}-zoom.png`) });
  await pinch(page, vw / 2, vh / 2, 300, 60);
  await expect.poll(breite).toBeCloseTo(start, 0);

  await page.getByRole("button", { name: "Foto schließen" }).tap();
  await expect(viewer).toHaveCount(0);
}

test("Mitarbeiter: Foto im Notdienst-Fenster öffnen, zoomen, schließen — Fenster bleibt offen", async ({ page }) => {
  await loginAs(page, emp);
  await page.goto("/tracker");
  await page.getByText("Frau Kraft").first().click();
  await pruefeVollbild(page, "mitarbeiter");
  await expect(page.getByRole("button", { name: "Aktualisieren" })).toBeVisible();

  // Tippen neben das Foto schließt ebenfalls nur das Foto
  await page.getByRole("button", { name: "Foto 1 vergrößern" }).tap();
  await page.touchscreen.tap(20, 20);
  await expect(page.getByRole("dialog", { name: "Foto 1" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Aktualisieren" })).toBeVisible();
});

test("Firma: Foto in den Einsatz-Details öffnen, zoomen, schließen", async ({ page }) => {
  await loginAs(page, boss);
  await page.goto(`/company/employees/${emp.id}?year=${first.getFullYear()}&month=${first.getMonth() + 1}`);
  await page.getByText("Frau Kraft").first().click();
  await pruefeVollbild(page, "firma");
});
