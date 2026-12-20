import { NextRequest, NextResponse } from "next/server";
import { getCompanyAdminContext } from "@/lib/company/admin";
import { checkRateLimit } from "@/lib/rateLimit/check";
import { checkImage, extractJson, hasConsent, runVision } from "@/lib/scan/vision";
import { CODE_PROMPT } from "@/lib/scan/dayCodes";
import { takeMonthlyScan } from "@/lib/scan/monthLimit";
import { toRows, weekHint } from "@/lib/company/scanRows";
import type { TeamMember } from "@/lib/company/nameMatch";

export const runtime = "nodejs";
export const maxDuration = 120; // 15 Personen × Monat = lange Antwort

const LIMIT_PER_HOUR = 30;

function prompt(week: string | null): string {
  return `Du liest einen Stundenzettel / Schichtplan einer Firma mit mehreren Mitarbeitern (Namen + Arbeitszeiten).
Gib NUR dieses kompakte JSON zurück (kein anderer Text):
{"personen":[{"name":"Vorname Nachname wie auf dem Zettel","tage":[["YYYY-MM-DD","HH:MM","HH:MM",PauseMinuten,"A"]]}],"hinweis":"kurz, was erkannt wurde"}
${CODE_PROMPT}
${week ? `${week}\n` : ""}Heute ist ${new Date().toISOString().slice(0, 10)}. Fehlt Monat/Jahr bei einem Tag, nimm sie aus der Überschrift des Zettels, sonst den aktuellen Monat/Jahr.
Nichts aus Nachbarzeilen übernehmen. Ganz leere Tage/Zellen (auch nur "0:00") weglassen. Steht etwas da, ist aber unleserlich: Tag NICHT weglassen, sondern nur die unleserliche Zeit als "" eintragen (Typ "A"); unleserlicher Name = "".
Pause nur, wenn sie dasteht, sonst 0 (nicht schätzen). Nichts erfinden.
Wenn keine Arbeitszeiten erkennbar: {"personen":[],"hinweis":"Keine Arbeitszeiten erkannt"}`;
}

/**
 * POST /api/company/scan  Body: { image, mediaType, weekStart? }  (weekStart: Wochenliste → Wochentag = Datum)
 * Firma: Foto eines Stundenzettels/Schichtplans (mehrere Personen) → Zeilen + Mitarbeiter-Vorschlag.
 * Speichert nichts — der Admin prüft/korrigiert die Tabelle, Speichern über /api/company/import.
 */
export async function POST(req: NextRequest) {
  const ctx = await getCompanyAdminContext();
  if (!ctx) return NextResponse.json({ error: "Keine Berechtigung." }, { status: 403 });
  const { admin, companyId, user } = ctx;

  const rl = await checkRateLimit({ bucket: `company_scan:${user.id}`, limit: LIMIT_PER_HOUR, windowSec: 3600, failClosed: true });
  if (!rl.allowed) {
    return NextResponse.json({ error: `Zu viele Scans. Limit ${LIMIT_PER_HOUR}/Stunde erreicht.` }, { status: 429 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "ANTHROPIC_API_KEY nicht konfiguriert." }, { status: 500 });

  const body = await req.json().catch(() => null) as { weekStart?: unknown } | null;
  const img = checkImage(body);
  if (!img.ok) return NextResponse.json({ error: img.error }, { status: img.status });
  if (!hasConsent(body)) {
    return NextResponse.json({ error: "Bitte bestätige zuerst die Einwilligung zur Texterkennung." }, { status: 403 });
  }

  const { data: teamRaw } = await admin.from("profiles")
    .select("user_id, full_name, vorname, nachname")
    .eq("company_id", companyId).is("deleted_at", null).order("full_name");
  const team = (teamRaw ?? []) as TeamMember[];

  const month = await takeMonthlyScan("company", companyId);
  if (!month.allowed) return NextResponse.json({ error: month.error }, { status: 429 });

  let text = "";
  try {
    const week = typeof body?.weekStart === "string" ? weekHint(body.weekStart) : null;
    text = await runVision(apiKey, img, prompt(week), 12000);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unbekannter Fehler";
    console.error("Anthropic API error (company scan):", message);
    await month.refund();
    return NextResponse.json({ error: "Texterkennung fehlgeschlagen. Bitte erneut versuchen." }, { status: 502 });
  }

  const parsed = extractJson(text);
  if (!parsed) {
    await month.refund();
    return NextResponse.json(
      { error: "Die KI-Antwort war unvollständig. Bitte einen kleineren Teil des Zettels fotografieren." },
      { status: 422 },
    );
  }
  const rows = toRows(parsed, team);
  if (rows.length === 0) await month.refund();
  return NextResponse.json({
    rows,
    hinweis: String((parsed as { hinweis?: unknown }).hinweis ?? ""),
    team: team.map(m => ({ user_id: m.user_id, name: m.full_name || [m.vorname, m.nachname].filter(Boolean).join(" ") || "—" })),
  });
}
