"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { DemoDataBadge } from "@/components/ui/DemoDataBadge";
import {
  DEFAULT_STANDARD_TIMES, dayNetMinutes, isFreeDay, weeklyNetMinutes,
  monthlyTargetHoursFromStandard, type StandardTimes,
} from "@/lib/utils/standardTimes";
import { saveStandardTimes } from "@/lib/utils/standardTimesSync";
import { saveSollFromOnboarding } from "@/lib/onboarding/saveSoll";
import { formatDur } from "@/lib/utils/formatDur";
import { getBrowserQueryClient } from "@/providers/QueryProvider";

const BUNDESLAENDER = [
  { code: "BB", name: "Brandenburg" },
  { code: "BE", name: "Berlin" },
  { code: "BW", name: "Baden-Württemberg" },
  { code: "BY", name: "Bayern" },
  { code: "HB", name: "Bremen" },
  { code: "HE", name: "Hessen" },
  { code: "HH", name: "Hamburg" },
  { code: "MV", name: "Mecklenburg-Vorpommern" },
  { code: "NI", name: "Niedersachsen" },
  { code: "NW", name: "Nordrhein-Westfalen" },
  { code: "RP", name: "Rheinland-Pfalz" },
  { code: "SH", name: "Schleswig-Holstein" },
  { code: "SL", name: "Saarland" },
  { code: "SN", name: "Sachsen" },
  { code: "ST", name: "Sachsen-Anhalt" },
  { code: "TH", name: "Thüringen" },
];

function SetupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const type = params.get("type") ?? "individual";
  const isCompany = type === "company";

  const [companyName, setCompanyName] = useState("");
  const [bundesland, setBundesland] = useState(""); // Kullanıcı bilinçli seçsin
  const [vatId, setVatId] = useState("");
  const [city, setCity] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Übliche Arbeitszeiten → Standardzeiten (neue Einträge, Jahres-Befüllung) + Soll/Monat
  const [times, setTimes] = useState<StandardTimes>(DEFAULT_STANDARD_TIMES);
  const setTime = (k: keyof StandardTimes, v: string) =>
    setTimes((t) => ({ ...t, [k]: typeof t[k] === "number" ? Math.max(0, Number(v) || 0) : v }));
  const timesValid = dayNetMinutes(times.monThuStart, times.monThuEnd, times.monThuPause) > 0
    && (isFreeDay(times.friStart, times.friEnd) || dayNetMinutes(times.friStart, times.friEnd, times.friPause) > 0);

  useEffect(() => {
    // Kullanıcı giriş yapmamışsa login'e yönlendir
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) router.push("/login");
    });
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    try { await submitInner(e); }
    catch { setError("Netzwerkfehler — bitte erneut versuchen."); setLoading(false); }
  }

  async function submitInner(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }

    // GÜVENLİK: role/company_id direkt client'tan yazılmaz. Migration 021'deki
    // enforce_profile_privileges trigger'ı bunu bloklar. Server route'lar
    // service_role ile bu değişikliği yapar.
    if (isCompany) {
      const res = await fetch("/api/onboarding/create-company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: companyName,
          bundesland,
          vat_id: vatId || undefined,
          city:   city  || undefined,
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(j.error ?? "Fehler beim Erstellen des Unternehmens.");
        setLoading(false);
        return;
      }
      // Server az önce role'u company_admin yaptı — JWT user_role claim'i
      // fresh olsun (migration 028 hook). Yoksa /company/dashboard reddedilir.
      await supabase.auth.refreshSession();
      router.push("/onboarding/done?type=company");
    } else {
      if (!timesValid) {
        setError("Bitte prüfe deine Arbeitszeiten: Ende muss nach Beginn + Pause liegen.");
        setLoading(false);
        return;
      }
      const res = await fetch("/api/onboarding/set-bundesland", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bundesland }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(j.error ?? "Fehler beim Speichern.");
        setLoading(false);
        return;
      }
      await saveStandardTimes(times, supabase); // Gerät + Profil (Migration 040)
      const soll = await saveSollFromOnboarding(supabase, user.id, monthlyTargetHoursFromStandard(times));
      if (soll.error) {
        setError("Arbeitszeiten konnten nicht gespeichert werden. Bitte erneut versuchen.");
        setLoading(false);
        return;
      }
      // Gecachtes "noch keine Lohn-Einstellungen" (vor der Einrichtung geladen) verwerfen
      getBrowserQueryClient()?.removeQueries({ queryKey: ["salary_settings"] });
      router.push("/onboarding/done?type=individual");
    }
  }

  return (
    <div className="card" style={{ padding: "32px 24px" }}>
      {/* Adım göstergesi */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 28 }}>
        {[1, 2, 3].map((s) => (
          <div key={s} style={{
            height: 4, flex: 1, borderRadius: 2,
            background: s <= 2 ? "var(--accent2)" : "var(--border)",
          }} />
        ))}
      </div>

      <DemoDataBadge />

      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 8 }}>
        {isCompany ? "Unternehmen einrichten" : "Dein Profil einrichten"}
      </h1>
      <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 28 }}>
        {isCompany
          ? "Gib die Grunddaten deines Unternehmens ein."
          : "Ein paar Angaben, damit Stundly optimal für dich funktioniert."}
      </p>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {isCompany && (
          <>
            <div>
              <label className="label">Unternehmensname *</label>
              <input
                className="input"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Mustermann GmbH"
                required
              />
            </div>

            <div>
              <label className="label">Stadt</label>
              <input
                className="input"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Berlin"
              />
            </div>

            <div>
              <label className="label">USt-IdNr. (optional)</label>
              <input
                className="input"
                type="text"
                value={vatId}
                onChange={(e) => setVatId(e.target.value)}
                placeholder="DE123456789"
              />
            </div>
          </>
        )}

        <div>
          <label className="label">Bundesland *</label>
          <select
            className="input"
            value={bundesland}
            onChange={(e) => setBundesland(e.target.value)}
            required
          >
            <option value="" disabled>Bitte auswählen…</option>
            {BUNDESLAENDER.map((bl) => (
              <option key={bl.code} value={bl.code}>{bl.name}</option>
            ))}
          </select>
          <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
            Bestimmt die gesetzlichen Feiertage in deinem Bundesland.
          </p>
        </div>

        {!isCompany && (
          <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
            <legend className="label">Deine üblichen Arbeitszeiten</legend>
            {([
              ["Mo–Do", "monThuStart", "monThuEnd", "monThuPause"],
              ["Fr",    "friStart",    "friEnd",    "friPause"],
            ] as const).map(([day, s, e, p]) => (
              <div key={day} style={{ display: "grid", gridTemplateColumns: "40px minmax(0,1fr) minmax(0,1fr) 56px", gap: 6, alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{day}</span>
                {/* minWidth 0 + wenig Innenabstand: sonst sind time-Felder zu breit und die Pause ragt am Handy raus */}
                <input className="input" type="time" aria-label={`${day} Beginn`} value={times[s]}
                  style={{ minWidth: 0, paddingInline: 8 }}
                  onChange={(ev) => setTime(s, ev.target.value)} required />
                <input className="input" type="time" aria-label={`${day} Ende`} value={times[e]}
                  style={{ minWidth: 0, paddingInline: 8 }}
                  onChange={(ev) => setTime(e, ev.target.value)} required />
                <input className="input" type="number" min={0} max={240} step={5} inputMode="numeric"
                  aria-label={`${day} Pause in Minuten`} value={times[p]}
                  style={{ minWidth: 0, paddingInline: 8, textAlign: "center" }}
                  onChange={(ev) => setTime(p, ev.target.value)} />
              </div>
            ))}
            <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
              Beginn · Ende · Pause (Min.). Freitag frei? Beginn und Ende auf 00:00 stellen.{" "}
              {timesValid
                ? <>= <strong>{formatDur(weeklyNetMinutes(times))}</strong> pro Woche → Soll {formatDur(monthlyTargetHoursFromStandard(times) * 60)} im Monat.</>
                : <span style={{ color: "var(--red)" }}>Ende muss nach Beginn + Pause liegen.</span>}
              {" "}Später änderbar (Profil → Standardzeiten, auch jeder Tag einzeln; Lohn → Sollstunden).
            </p>
          </fieldset>
        )}

        {error && (
          <p style={{
            color: "var(--red)", fontSize: 14,
            background: "color-mix(in srgb, var(--red) 10%, transparent)",
            padding: "10px 12px", borderRadius: 6,
          }}>
            {error}
          </p>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <button
            type="button"
            className="btn"
            onClick={() => router.push("/onboarding/type")}
            style={{ flex: 1, background: "var(--surface)", border: "1px solid var(--border)" }}
          >
            Zurück
          </button>
          <button className="btn btn-primary" type="submit" disabled={loading} style={{ flex: 2 }}>
            {loading ? "Bitte warten..." : "Weiter"}
          </button>
        </div>

        {/* Wer per Empfehlungslink direkt hier landet, hat die Auswahl nicht gesehen */}
        {!isCompany && (
          <p style={{ fontSize: 12, color: "var(--muted)", textAlign: "center" }}>
            Du verwaltest ein Team?{" "}
            <Link href="/onboarding/setup?type=company" style={{ color: "var(--accent2)", fontWeight: 600 }}>
              Als Unternehmen einrichten
            </Link>
          </p>
        )}
      </form>
    </div>
  );
}

export default function OnboardingSetupPage() {
  return (
    <Suspense fallback={<div className="card" style={{ padding: 32, textAlign: "center" }}>Laden…</div>}>
      <SetupForm />
    </Suspense>
  );
}
