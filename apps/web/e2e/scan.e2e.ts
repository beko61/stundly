import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "crypto";
import { loadE2eEnv } from "./env";

/**
 * Foto-Scan: großes Handyfoto wird vor dem Senden verkleinert (vorher > Server-Limit → "Netzwerkfehler",
 * HEIC/BMP → "Ungültiger Bildtyp"), erkannte Tage werden übernommen. Die KI-Antwort ist gemockt
 * (kein Anthropic-Aufruf im Test).
 */
const env = loadE2eEnv();
// Cookie-Auswahl vorab gesetzt: der Banner erschien manchmal erst nach der isVisible-Prüfung und verdeckte Buttons
test.use({ storageState: { cookies: [], origins: [{ origin: "http://localhost:3200", localStorage: [{ name: "stundly_cookie_consent", value: "rejected" }] }] } });
const admin = createClient(env.url, env.service, { auth: { persistSession: false } });

const email = `e2e-scan-${Date.now()}@example.com`;
const password = randomBytes(12).toString("base64url") + "A1!";
let userId = "";

test.beforeAll(async () => {
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  userId = data.user.id;
});

test.afterAll(async () => {
  if (userId) {
    await admin.from("time_entries").delete().eq("user_id", userId);
    await admin.auth.admin.deleteUser(userId);
  }
});

/** 3000×2000 BMP (~18 MB) mit Verlauf — wie ein großes Handyfoto, aber ohne Bildbibliothek erzeugt. */
function bigBmp(w = 3000, h = 2000): Buffer {
  const row = Math.ceil((w * 3) / 4) * 4;
  const buf = Buffer.alloc(54 + row * h);
  buf.write("BM", 0); buf.writeUInt32LE(buf.length, 2); buf.writeUInt32LE(54, 10);
  buf.writeUInt32LE(40, 14); buf.writeInt32LE(w, 18); buf.writeInt32LE(h, 22);
  buf.writeUInt16LE(1, 26); buf.writeUInt16LE(24, 28); buf.writeUInt32LE(row * h, 34);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = 54 + y * row + x * 3;
    buf[o] = (x * 255) / w; buf[o + 1] = (y * 255) / h; buf[o + 2] = 200;
  }
  return buf;
}

test("Großes Foto → verkleinert gesendet → Einträge übernommen", async ({ page }) => {
  const ym = "2026-11"; // fest: 02. = Montag, 07./08. = Wochenende
  let sent: { image: string; mediaType: string } | null = null;
  await page.route("**/api/scan", async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { result: "{}", parsed: {
      hinweis: "7 Tage erkannt",
      eintraege: [
        { datum: `${ym}-02`, beginn: "07:00", ende: "15:30", pause_minuten: 30 },
        { datum: `${ym}-03`, beginn: "07:00", ende: "16:00", pause_minuten: 45, typ: "A" },
        { datum: `${ym}-04`, beginn: "08:00", ende: "17:00", pause_minuten: 60, typ: "K" },
        { datum: `${ym}-05`, beginn: "", ende: "", pause_minuten: 0, typ: "Z" },
        { datum: `${ym}-06`, beginn: "07:00", ende: "15:00", pause_minuten: 30, typ: "T" },
        { datum: `${ym}-07`, beginn: "12:00", ende: "20:00", pause_minuten: 0, typ: "A" },
        { datum: `${ym}-08`, beginn: "12:00", ende: "14:00", pause_minuten: 0, typ: "ND" },
      ],
    } } });
  });

  await page.goto("/login");
  const nur = page.getByRole("button", { name: "Nur notwendige" });
  if (await nur.isVisible()) await nur.click();
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

  await page.goto("/tracker");
  await page.getByRole("button", { name: "Scannen und Kontakt" }).click();
  await page.getByRole("button", { name: "Stundenzettel scannen" }).click();
  await page.locator('input[type="file"]').nth(1).setInputFiles({ name: "zettel.bmp", mimeType: "image/bmp", buffer: bigBmp() });
  await page.getByText("Ich willige ein").click();
  await page.getByRole("button", { name: "Zustimmen und fortfahren" }).click();
  await page.getByRole("button", { name: /KI scannen/ }).click();

  await expect(page.getByText("Erkannte Einträge (7)")).toBeVisible();
  expect(sent!.mediaType).toBe("image/jpeg");
  expect(sent!.image.length).toBeLessThan(3 * 1024 * 1024); // Server-Limit (vorher ~24 MB base64)

  await expect(page.getByTestId("scan-row").nth(2)).toContainText("Krank");
  // Wochenende + ND: erst fragen, vorher nicht übernehmbar
  const apply = page.getByRole("button", { name: "Einträge übernehmen" });
  await expect(apply).toBeDisabled();
  await expect(page.getByTestId("scan-nd-frage")).toContainText("07.11., 08.11.");
  await page.screenshot({ path: test.info().outputPath("scan-nd-frage.png"), fullPage: true });
  await page.getByRole("button", { name: "Ja, weglassen" }).click();
  await expect(page.getByTestId("scan-row")).toHaveCount(5);
  // Meldung steht nur 1,5 s → schon vor dem Klick darauf warten
  await Promise.all([page.getByText("5 Einträge übernommen").waitFor(), apply.click()]);
  await expect.poll(async () => (await admin.from("time_entries")
    .select("date").eq("user_id", userId)).data?.length).toBe(5);
  const { data } = await admin.from("time_entries").select("day_type, start_time, note, tags").eq("user_id", userId).order("date");
  expect(data!.slice(2)).toMatchObject([
    { day_type: "krank", start_time: null },
    { day_type: "frei", start_time: null, tags: ["ueberstundenabbau"] },
    { day_type: "arbeiten", start_time: expect.stringMatching(/^07:00/), note: "Training / Seminar" },
  ]);
});
