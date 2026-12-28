import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import {
  getStandardTimes, setStandardTimes, STANDARD_TIMES_LS_KEY, type DayTimes, type StandardTimes,
} from "./standardTimes";

/**
 * Standardzeiten geräteübergreifend (Migration 040: profiles.standard_times).
 * Der Browser behält die Kopie in localStorage (getStandardTimes bleibt synchron/offline-fähig);
 * gespeichert wird zusätzlich im Profil, beim Start wird abgeglichen.
 */

const TIME = /^(\d{2}:\d{2})?$/; // leer = freier Tag (isFreeDay)

/** Einzelne Tage prüfen — unvollständig oder ungültig → undefined (dann gelten Mo–Do/Fr). */
function parseDays(v: unknown): (DayTimes | null)[] | undefined {
  if (!Array.isArray(v) || v.length !== 7) return undefined;
  const ok = v.every((d) => d === null || (
    typeof d === "object"
    && /^\d{2}:\d{2}$/.test(d.start) && /^\d{2}:\d{2}$/.test(d.end)
    && typeof d.pause === "number" && d.pause >= 0
  ));
  return ok ? v.map((d) => d && { start: d.start, end: d.end, pause: d.pause }) : undefined;
}

/** DB-Wert prüfen — nur vollständige, gültige Standardzeiten übernehmen. */
export function parseStandardTimes(v: unknown): StandardTimes | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const times = ["monThuStart", "monThuEnd", "friStart", "friEnd"] as const;
  const pauses = ["monThuPause", "friPause"] as const;
  if (!times.every((k) => typeof o[k] === "string" && TIME.test(o[k] as string))) return null;
  if (!pauses.every((k) => typeof o[k] === "number" && (o[k] as number) >= 0)) return null;
  const days = parseDays(o.days);
  return {
    monThuStart: o.monThuStart as string, monThuEnd: o.monThuEnd as string, monThuPause: o.monThuPause as number,
    friStart: o.friStart as string, friEnd: o.friEnd as string, friPause: o.friPause as number,
    ...(days ? { days } : {}),
  };
}

async function sessionUserId(supabase: SupabaseClient): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user?.id ?? null;
}

// Nacheinander speichern: Beginn und Ende kurz hintereinander geändert → zwei Anfragen gleichzeitig,
// die ältere konnte zuletzt ankommen und die neue Zeit im Profil überschreiben.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Speichern: Gerät sofort, Profil im Hintergrund. `error` gesetzt (z. B. offline) → nur auf dem Gerät;
 * beim nächsten Start gewinnt dann der ältere Profil-Wert — der Aufrufer muss warnen.
 */
export function saveStandardTimes(
  t: StandardTimes,
  supabase: SupabaseClient = createClient(),
): Promise<{ error: string | null }> {
  setStandardTimes(t);
  const run = queue.then(() => saveToProfile(t, supabase));
  queue = run;
  return run;
}

async function saveToProfile(t: StandardTimes, supabase: SupabaseClient): Promise<{ error: string | null }> {
  try {
    const userId = await sessionUserId(supabase);
    if (!userId) return { error: null };
    const { error } = await supabase.from("profiles").update({ standard_times: t }).eq("user_id", userId);
    return { error: error?.message ?? null };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "offline" };
  }
}

/**
 * Beim App-Start: Profil-Wert gewinnt (→ Gerät). Ist im Profil noch nichts, aber auf dem Gerät
 * eigene Zeiten → hochladen (bisherige Einstellungen gehen nicht verloren).
 */
export async function syncStandardTimes(
  supabase: SupabaseClient = createClient(),
): Promise<"pulled" | "pushed" | "none"> {
  try {
    const userId = await sessionUserId(supabase);
    if (!userId) return "none";
    const { data, error } = await supabase
      .from("profiles").select("standard_times").eq("user_id", userId).maybeSingle();
    if (error) return "none";

    const fromDb = parseStandardTimes((data as { standard_times?: unknown } | null)?.standard_times);
    if (fromDb) {
      if (JSON.stringify(fromDb) !== JSON.stringify(getStandardTimes())) setStandardTimes(fromDb);
      return "pulled";
    }
    let onDevice = false;
    try { onDevice = localStorage.getItem(STANDARD_TIMES_LS_KEY) !== null; } catch { /* privat */ }
    if (!onDevice) return "none";
    const { error: upErr } = await supabase
      .from("profiles").update({ standard_times: getStandardTimes() }).eq("user_id", userId);
    return upErr ? "none" : "pushed";
  } catch {
    return "none";
  }
}
