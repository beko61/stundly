import { Icon } from "@/components/ui/Icon";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getCompanyAdminContext, netMinutesForEntry, formatMinutes } from "@/lib/company/admin";
import {
  calcKrankheitEpisodes,
  ENTGFG_KRANKHEIT_LIMIT_DAYS,
} from "@workly/shared";
import type { TimeEntry } from "@workly/shared";
import { VacationDecisionButtons } from "./VacationDecisionButtons";
import { TeamNotdienstList, type TeamNotdienst } from "./TeamNotdienstList";
import { ContractCard } from "./ContractCard";
import { YearFillCard } from "./YearFillCard";
import { rowForYear } from "@/lib/salary/byYear";
import { parseStandardTimes } from "@/lib/utils/standardTimesSync";
import { DEFAULT_STANDARD_TIMES } from "@/lib/utils/standardTimes";
import { weekFromStandard } from "@/lib/utils/yearFill";
import { contractFromProfile, monthlyTargetFromWeekly } from "@/lib/company/contract";
import { urlaubskontoFor } from "@/lib/vacation/urlaubskonto";
import { calcMonthStats, DEFAULT_TARGET_HOURS_PER_MONTH } from "@/lib/utils/monthStats";
import { notdienstBelongsToMonth, notdienstLoadRange } from "@/lib/utils/weekMonth";
import { getFeiertage } from "@/lib/utils/feiertage";
import { checkMonth, AUTOFILL_TAG, type CheckEntry, type CheckKind } from "@/lib/company/monthCheck";
import { MonthClosingCard } from "./MonthClosingCard";
import { CorrectionButton } from "./CorrectionButton";
import { getMemberAccess, inRanges } from "@/lib/company/membership";
import { memberSoll } from "@/lib/company/lohn";

const FINDING_LABEL: Record<CheckKind, { icon: string; label: string; color: string }> = {
  over10h:  { icon: "clock", label: "Über 10 Stunden",  color: "var(--red)" },
  ruhezeit: { icon: "moon", label: "Ruhezeit",         color: "var(--red)" },
  pause:    { icon: "coffee", label: "Pause zu kurz",    color: "var(--orange)" },
  missing:  { icon: "help", label: "Fehlender Tag",    color: "var(--yellow)" },
  autofill: { icon: "bolt", label: "Automatisch",      color: "var(--yellow)" },
};

function describeCorr(e: Record<string, unknown> | null): string {
  if (!e) return "kein Eintrag";
  const t = (v: unknown) => (typeof v === "string" ? v.slice(0, 5) : "–");
  const dt = String(e["day_type"] ?? "");
  const label = dt.charAt(0).toUpperCase() + dt.slice(1);
  return dt === "arbeiten" ? `${label} ${t(e["start_time"])}–${t(e["end_time"])}, ${Number(e["break_minutes"] ?? 0)}m Pause` : label;
}

/** Handy: Tabelle breiter als der Bildschirm → Datum (links) und Stift (rechts) bleiben beim Wischen sichtbar */
function stickyCell(side: "left" | "right", background: string): React.CSSProperties {
  return { position: "sticky", [side]: 0, zIndex: 1, background, boxShadow: side === "left" ? "1px 0 0 var(--border)" : "-1px 0 0 var(--border)" };
}

const MONTHS = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
const WEEKDAYS_SHORT = ["So","Mo","Di","Mi","Do","Fr","Sa"];

const STATUS_LABEL: Record<string, string> = {
  arbeiten:  "Arbeit",
  urlaub:    "Urlaub",
  krank:     "Krank",
  feiertag:  "Feiertag",
  notdienst: "Notdienst",
  frei:      "Frei",
};
const STATUS_ICON: Record<string, string> = {
  arbeiten:"✓", urlaub:"sun", krank:"medical", notdienst:"siren", feiertag:"flag", frei:"—",
};
const STATUS_COLOR: Record<string, string> = {
  arbeiten:  "var(--green)",
  urlaub:    "var(--blue)",
  krank:     "var(--red)",
  feiertag:  "var(--yellow)",
  notdienst: "var(--orange)",
  frei:      "var(--muted)",
};
const VACATION_STATUS: Record<string, { label: string; color: string }> = {
  pending:  { label: "Wartend",   color: "var(--yellow)" },
  approved: { label: "Genehmigt", color: "var(--green)" },
  rejected: { label: "Abgelehnt", color: "var(--red)" },
};

interface Props {
  params:       Promise<{ userId: string }>;
  searchParams: Promise<{ month?: string; year?: string }>;
}

export default async function EmployeeDetailPage({ params, searchParams }: Props) {
  const ctx = await getCompanyAdminContext();
  if (!ctx) redirect("/onboarding/type");

  const { admin, companyId } = ctx;
  const { userId } = await params;
  const sp = await searchParams;

  // 1) Çalışan profili — güvenlik: aynı company'de mi?
  const { data: employee } = await admin
    .from("profiles")
    .select("user_id, full_name, email, role, is_active, last_seen_at, company_id, created_at, bundesland, deleted_at")
    .eq("user_id", userId)
    .single();

  if (!employee) notFound();
  // Aktuelle oder ehemalige Mitgliedschaft (Migration 042) — Firma sieht nur Daten aus diesem Zeitraum
  const access = await getMemberAccess(admin, companyId, userId);
  if (!access || (!access.former && employee.company_id !== companyId)) notFound();
  const readOnly = access.former;
  // Vorschlag für "Jahr füllen": Standardzeiten des Mitarbeiters (Migration 040), sonst Standard
  const { data: stdRow } = await admin.from("profiles").select("standard_times").eq("user_id", userId).maybeSingle();
  const suggestedWeek = weekFromStandard(
    parseStandardTimes((stdRow as { standard_times?: unknown } | null)?.standard_times) ?? DEFAULT_STANDARD_TIMES,
  );
  const visible = (d: string) => inRanges(d, access.ranges);

  // Vertragsdaten (Migration 033) — getrennt abfragen: fehlt die Spalte noch, läuft die Seite trotzdem
  const { data: contractRow, error: contractErr } = await admin
    .from("profiles")
    .select("contract_weekly_hours, contract_vacation_days, contract_start")
    .eq("user_id", userId)
    .maybeSingle();
  const contractSupported = !contractErr;
  const contract = contractFromProfile(contractRow as Record<string, unknown> | null);

  // 2) Ay seçimi — malformed query'lere karşı validate
  const now = new Date();
  const rawYear  = parseInt(sp.year  ?? "", 10);
  const rawMonth = parseInt(sp.month ?? "", 10);
  const year  = (Number.isInteger(rawYear)  && rawYear  >= 2020 && rawYear  <= 2100) ? rawYear  : now.getFullYear();
  const month = (Number.isInteger(rawMonth) && rawMonth >= 1    && rawMonth <= 12)   ? rawMonth : now.getMonth() + 1;
  const firstDay = `${year}-${String(month).padStart(2, "0")}-01`;
  const daysInMonth = new Date(year, month, 0).getDate();
  const lastDay  = `${year}-${String(month).padStart(2, "0")}-${String(daysInMonth).padStart(2, "0")}`;

  // 3) Time entries (bu ay + Vortag für die Ruhezeit-Prüfung am 1.)
  const prevDayDate = new Date(Date.UTC(year, month - 1, 0));
  const prevDay = prevDayDate.toISOString().slice(0, 10);
  const { data: entriesWithPrevRaw } = await admin
    .from("time_entries")
    .select("id, date, start_time, end_time, break_minutes, day_type, note, is_night_shift, tags")
    .eq("user_id", userId)
    .gte("date", prevDay)
    .lte("date", lastDay)
    .order("date", { ascending: true });
  const entriesWithPrev = (entriesWithPrevRaw ?? []).filter((e) => visible(e.date));
  const entries = entriesWithPrev.filter((e) => e.date >= firstDay);

  // Monatsabschluss + Korrekturen dieses Monats (Migration 033)
  const [{ data: closingRow }, { data: correctionRows }] = await Promise.all([
    admin.from("month_closings")
      .select("status, submitted_at, approved_at")
      .eq("user_id", userId).eq("year", year).eq("month", month)
      .maybeSingle(),
    admin.from("entry_corrections")
      .select("id, entry_date, before, after, reason, created_at, seen_at")
      .eq("user_id", userId)
      .gte("entry_date", firstDay).lte("entry_date", lastDay)
      .order("created_at", { ascending: false }),
  ]);
  const closing = (visible(firstDay) || visible(lastDay) ? closingRow : null) as { status: "submitted" | "approved"; submitted_at: string | null; approved_at: string | null } | null;
  const corrections = (correctionRows ?? []).filter((c) => visible(c.entry_date)) as {
    id: string; entry_date: string; reason: string; created_at: string; seen_at: string | null;
    before: Record<string, unknown> | null; after: Record<string, unknown> | null;
  }[];
  const correctedDates = new Set(corrections.map((c) => c.entry_date));

  // 4) Tüm Urlaubsanträge (zaman sınırı yok)
  const { data: vacationsRaw } = await admin
    .from("vacation_requests")
    .select("id, start_date, end_date, days_count, reason, status, created_at, urlaub_art, vertretung, approved_at, rejected_at, rejection_reason")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  const vacations = (vacationsRaw ?? []).filter((v) => visible(v.start_date));
  const pendingCount = vacations.filter(v => v.status === "pending").length;

  // 5) Aggregate
  const entryMap = new Map((entries ?? []).map((e) => [e.date, e]));
  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
    const dow = new Date(year, month - 1, dayNum).getDay();
    return { dateStr, dayNum, dow, entry: entryMap.get(dateStr) ?? null };
  });

  // Notdienst: Woche zählt zum Monat ihres Sonntags (wie beim Mitarbeiter)
  const ndRange = notdienstLoadRange(year, month);
  const { data: ndRawAll } = await admin
    .from("notdienst_entries")
    .select("*")
    .eq("user_id", userId)
    .gte("date", ndRange.start)
    .lte("date", ndRange.end)
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });
  const ndRaw = (ndRawAll ?? []).filter((n) => visible(n.date as string));
  const ndEntries: TeamNotdienst[] = ((ndRaw ?? []) as Record<string, unknown>[])
    .filter((n) => notdienstBelongsToMonth(n.date as string, year, month))
    .map((n) => ({
      id:            n.id as string,
      date:          n.date as string,
      start_time:    n.start_time as string,
      end_time:      n.end_time as string,
      kunde:         (n.kunde as string | null) ?? null,
      kunde_telefon: (n.kunde_telefon as string | null) ?? null,
      adresse:       (n.adresse as string | null) ?? null,
      problem:       (n.problem as string | null) ?? null,
      ergebnis:      (n.ergebnis as string | null) ?? null,
      note:          (n.note as string | null) ?? null,
      erledigt:      !!n.erledigt,
      ueberwiesen:   !!n.ueberwiesen_am,
    }));
  const ndOffen = ndEntries.filter((n) => !n.erledigt).length;

  // Auffälligkeiten (ArbZG, fehlende Tage, automatisch befüllt)
  const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const findings = checkMonth({
    entries:   (entriesWithPrev ?? []) as CheckEntry[],
    ndEntries: ((ndRaw ?? []) as Record<string, unknown>[]).map((n) => ({
      date: n.date as string, start_time: (n.start_time as string | null) ?? null, end_time: (n.end_time as string | null) ?? null,
    })),
    year, month,
    feiertage: getFeiertage(year, (employee.bundesland as string | null) ?? "NI"),
    todayISO:  todayLocal,
    startDate: contract?.start_date ?? null,
  });
  const findingDates = new Set(findings.filter((f) => f.kind !== "autofill").map((f) => f.date));

  // Prev/Next ay linkleri
  const prevMonth = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
  const nextMonth = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };

  // ─────────────────────────────────────────────────────────────
  // Zeitkonto (Urlaub + Krankheit compliance) — YIL bazlı
  // ─────────────────────────────────────────────────────────────
  const yearStartISO = `${now.getFullYear()}-01-01`;
  const yearEndISO   = `${now.getFullYear()}-12-31`;
  const [{ data: yearEntriesRaw }, { data: salarySettingsList }] = await Promise.all([
    admin
      .from("time_entries")
      .select("id, date, day_type, start_time, end_time, break_minutes, is_night_shift, tags")
      .eq("user_id", userId)
      .gte("date", yearStartISO)
      .lte("date", yearEndISO),
    admin
      .from("salary_settings")
      .select("monthly_target_hours, urlaub_anspruch, employment_start_date, employment_end_date, urlaub_carry_over, valid_from, created_at")
      .eq("user_id", userId),
  ]);
  const settings = rowForYear(salarySettingsList, year); // Einstellung für das angezeigte Jahr
  const yearEntries = (yearEntriesRaw ?? []).filter((e) => visible(e.date));

  // Monatsstatistik — gleiche Rechnung wie beim Mitarbeiter (Feiertage seines Bundeslands, Notdienst inkl.)
  // Soll: Vertrag der Firma > Lohn-Einstellung des Mitarbeiters > 174 h
  const targetHours = contract?.weekly_hours != null
    ? monthlyTargetFromWeekly(contract.weekly_hours)
    : Number(settings?.monthly_target_hours) || DEFAULT_TARGET_HOURS_PER_MONTH;
  // Ein-/Austritt bzw. Löschung mitten im Monat: anteiliges Soll — gleiche Rechnung wie Lohn-Vorbereitung und DATEV/PDF
  const soll = memberSoll({
    targetHours, feiertage: getFeiertage(year, (employee.bundesland as string | null) ?? "NI"), year, month,
    ranges: access.ranges, deletedOn: (employee.deleted_at as string | null)?.slice(0, 10) ?? null,
    contractStart: contract?.start_date ?? null,
    entryDates: [...entries.map((e) => e.date), ...ndRaw.map((n) => n.date as string)],
  });
  const stats = calcMonthStats({
    entries:   (entries ?? []) as unknown as TimeEntry[],
    ndEntries: ndEntries,
    feiertage: soll.feiertage,
    year,
    month,
    targetHoursPerMonth: soll.targetHours,
  });
  const targetMin = Math.round(stats.targetMin);
  const diffMin   = Math.round(stats.diffMin);

  // Gleiche Rechnung wie beim Mitarbeiter selbst (lib/vacation/urlaubskonto)
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const { entitlement, usedThisYear, konto } = urlaubskontoFor({
    settings, yearEntries: yearEntries ?? [], year: now.getFullYear(), todayISO, contract,
  });
  const krankheitEpisodes = calcKrankheitEpisodes(yearEntries ?? []);
  const krankheitOverLimit = krankheitEpisodes.filter((ep) => ep.days > ENTGFG_KRANKHEIT_LIMIT_DAYS);

  return (
    <div>
      {/* Geri link */}
      <Link
        href="/company/employees"
        style={{
          fontSize: 12, color: "var(--muted)", textDecoration: "none",
          display: "inline-flex", alignItems: "center", gap: 4, marginBottom: 12,
        }}
      >
        ← Zurück zur Mitarbeiterliste
      </Link>

      {/* Header */}
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "flex-start",
        marginBottom: 28, gap: 16, flexWrap: "wrap",
      }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 4 }}>
            {employee.full_name ?? employee.email ?? "–"}
          </h1>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>
            {employee.email}
            {" · "}{employee.role === "company_admin" ? "Admin" : "Mitarbeiter"}
            {" · "}<span style={{ color: employee.is_active ? "var(--green)" : "var(--red)" }}>
              {employee.is_active ? "Aktiv" : "Deaktiviert"}
            </span>
            {employee.last_seen_at && (
              <> · Zuletzt aktiv: {new Date(employee.last_seen_at).toLocaleDateString("de-DE")}</>
            )}
          </div>
        </div>

        {/* Ay nav */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Link href={`/company/employees/${userId}?year=${prevMonth.y}&month=${prevMonth.m}`}
                className="btn" style={{ padding: "6px 10px", fontSize: 12 }}>
            ‹
          </Link>
          <div style={{ fontSize: 14, fontWeight: 600, minWidth: 130, textAlign: "center" }}>
            {MONTHS[month - 1]} {year}
          </div>
          <Link href={`/company/employees/${userId}?year=${nextMonth.y}&month=${nextMonth.m}`}
                className="btn" style={{ padding: "6px 10px", fontSize: 12 }}>
            ›
          </Link>
        </div>
      </div>

      {readOnly && (
        <div className="card" role="status" style={{ padding: "12px 16px", marginBottom: 20, fontSize: 14,
          border: "1px solid color-mix(in srgb, var(--orange) 40%, transparent)" }}>
          Ausgeschieden am {access.leftAt ? new Date(`${access.leftAt}T12:00:00`).toLocaleDateString("de-DE") : "–"} —
          nur Ansicht. Sichtbar sind Daten aus der Zeit der Firmenzugehörigkeit (Berichte weiter unter „Berichte“).
        </div>
      )}

      {/* Monatsabschluss */}
      {!readOnly && <MonthClosingCard
        key={`closing-${year}-${month}`}
        userId={userId}
        year={year}
        month={month}
        monthLabel={`${MONTHS[month - 1]} ${year}`}
        status={closing?.status ?? null}
        submittedAt={closing?.submitted_at ?? null}
        approvedAt={closing?.approved_at ?? null}
        findingsCount={findings.length}
      />}

      {/* Auffälligkeiten */}
      {findings.length > 0 && (
        <div className="card" style={{ padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
            {findings.length} Auffälligkeit{findings.length === 1 ? "" : "en"}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {findings.map((f, i) => {
              const fl = FINDING_LABEL[f.kind];
              return (
                <div key={`${f.kind}-${f.date}-${i}`} style={{ display: "flex", gap: 8, fontSize: 14, alignItems: "baseline", flexWrap: "wrap" }}>
                  <span style={{ color: fl.color, fontWeight: 600, minWidth: 150 }}><Icon name={fl.icon} /> {fl.label}</span>
                  {f.kind !== "autofill" && (
                    <span style={{ fontWeight: 600 }}>{f.date.slice(8, 10)}.{f.date.slice(5, 7)}.</span>
                  )}
                  <span style={{ color: "var(--muted)" }}>{f.text}</span>
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>
            Mit dem Stift in der Tabelle korrigieren — der Mitarbeiter sieht Änderung und Grund.
          </div>
        </div>
      )}

      {/* Summary stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 28 }}>
        {[
          { label: "Gearbeitet", value: formatMinutes(stats.workedMin), color: "var(--accent2)", sub: "inkl. Urlaub/Krank/Feiertag" },
          { label: "Notdienst",  value: formatMinutes(stats.ndMin),     color: "var(--orange)",
            sub: `${stats.ndCount} ${stats.ndCount === 1 ? "Einsatz" : "Einsätze"}${ndOffen ? ` · ${ndOffen} offen` : ""}` },
          { label: "Soll",       value: formatMinutes(targetMin),       color: "var(--text)",
            sub: contract?.weekly_hours != null ? `Vertrag ${String(contract.weekly_hours).replace(".", ",")} h/Woche` : "laut Mitarbeiter" },
          { label: "Differenz",  value: `${diffMin >= 0 ? "+" : "−"}${formatMinutes(Math.abs(diffMin))}`,
            color: diffMin >= 0 ? "var(--green)" : "var(--red)", sub: "inkl. Notdienst" },
          { label: "Urlaub",     value: `${stats.urlaubDays} T`, color: "var(--blue)", sub: null },
          { label: "Krank",      value: `${stats.krankDays} T`,  color: "var(--red)",  sub: null },
        ].map((stat) => (
          <div key={stat.label} className="card" style={{ padding: "14px" }}>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>
              {stat.label}
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, color: stat.color }}>
              {stat.value}
            </div>
            {stat.sub && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{stat.sub}</div>}
          </div>
        ))}
      </div>

      {/* Vertrag — Soll-Stunden, Urlaubsanspruch, Beschäftigungsbeginn (Migration 033) */}
      <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Vertrag</h2>
      {!readOnly && <ContractCard userId={userId} contract={contract} supported={contractSupported} />}
      {!readOnly && employee.role === "employee" && (
        <YearFillCard userId={userId} name={employee.full_name ?? employee.email ?? "Mitarbeiter"} suggested={suggestedWeek} />
      )}

      {/* Zeitkonto (Urlaub + Krankheit) — YIL bazlı */}
      <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
        Zeitkonto · {now.getFullYear()}
      </h2>
      <div
        className="card"
        style={{
          padding: "18px 20px",
          marginBottom: 28,
          background: konto.verfallWarning
            ? "color-mix(in srgb, var(--red) 6%, var(--surface))"
            : "var(--surface)",
          border: konto.verfallWarning
            ? "1px solid color-mix(in srgb, var(--red) 30%, transparent)"
            : "1px solid var(--border)",
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 16, marginBottom: entitlement.isProrated || konto.carryOverAvailable > 0 || konto.verfallWarning || krankheitOverLimit.length > 0 ? 12 : 0 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
              Anspruch
            </div>
            <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 18, fontWeight: 600, marginTop: 2 }}>
              {entitlement.anspruch} Tage
            </div>
            {entitlement.isProrated && (
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                {entitlement.fullMonths}/12 Monate (§5 BUrlG)
              </div>
            )}
          </div>
          {konto.carryOverAvailable > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
                Übertrag
              </div>
              <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 18, fontWeight: 600, marginTop: 2 }}>
                +{konto.carryOverAvailable}
              </div>
              <div style={{ fontSize: 12, color: konto.verfallWarning ? "var(--red)" : "var(--muted)", marginTop: 2 }}>
                Verfall {konto.verfallDate}
              </div>
            </div>
          )}
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
              Genommen
            </div>
            <div style={{ fontFamily: "var(--font-sans),sans-serif", fontSize: 18, fontWeight: 600, marginTop: 2 }}>
              {usedThisYear} Tage
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
              Rest
            </div>
            <div style={{
              fontFamily: "var(--font-sans),sans-serif", fontSize: 18, fontWeight: 600, marginTop: 2,
              color: konto.remaining < 0 ? "var(--red)" : "var(--green)",
            }}>
              {konto.remaining} Tage
            </div>
          </div>
        </div>

        {konto.verfallWarning && (
          <div style={{ marginTop: 8, fontSize: 12, color: "var(--red)", fontWeight: 600 }}>
            §7 III BUrlG: {konto.carryOverAvailable} Übertrag-Tag(e) verfallen in {konto.daysUntilVerfall} Tagen (31.03.)
          </div>
        )}
        {entitlement.waitingPeriodActive && (
          <div style={{ marginTop: 8, fontSize: 12, color: "var(--muted)" }}>
            ℹ️ §4 BUrlG Wartezeit: Voller Urlaubsanspruch erst nach 6 Monaten Beschäftigung.
          </div>
        )}
        {krankheitOverLimit.length > 0 && (
          <div style={{
            marginTop: 12, paddingTop: 12,
            borderTop: "1px solid color-mix(in srgb, var(--border) 60%, transparent)",
            fontSize: 12, color: "var(--red)", lineHeight: 1.6,
          }}>
            <strong>§3 EntgFG:</strong> Lohnfortzahlung endet für {krankheitOverLimit.length}{" "}
            Krank-Episode{krankheitOverLimit.length === 1 ? "" : "n"}:
            {" "}
            {krankheitOverLimit.map((ep, i) => (
              <span key={ep.start}>
                {i > 0 && ", "}{ep.start}–{ep.end} ({ep.days}T, {ep.excessDates.length} über Limit)
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Tage Tabelle (read-only) */}
      <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
        Arbeitszeit · {MONTHS[month - 1]} {year}
      </h2>
      <div className="card" style={{ padding: 0, marginBottom: 32, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--surface2)" }}>
                {["Datum","Tag","Status","Start","Ende","Pause","Stunden",""].map((h, i, all) => (
                  <th key={h} style={{
                    textAlign: "left", padding: "10px 14px",
                    fontSize: 12, fontWeight: 600, color: "var(--muted)",
                    ...(i === 0 ? stickyCell("left", "var(--surface2)") : i === all.length - 1 ? stickyCell("right", "var(--surface2)") : {}),
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => {
                const e = d.entry;
                const dt = e?.day_type ?? null;
                const isWeekend = d.dow === 0 || d.dow === 6;
                const nm = e ? netMinutesForEntry(e) : 0;
                const flagged = findingDates.has(d.dateStr);
                const isAuto = !!e && ((e.tags as string[] | null) ?? []).includes(AUTOFILL_TAG);

                return (
                  <tr key={d.dateStr} style={{
                    borderBottom: "1px solid var(--border)",
                    background: flagged
                      ? "color-mix(in srgb, var(--red) 7%, transparent)"
                      : isWeekend && !e ? "color-mix(in srgb, var(--text) 3%, transparent)" : "transparent",
                    opacity: isWeekend && !e && !flagged ? 0.55 : 1,
                  }}>
                    <td style={{ padding: "10px 14px", fontWeight: 600, ...stickyCell("left", "var(--surface)") }}>
                      {String(d.dayNum).padStart(2, "0")}.{String(month).padStart(2, "0")}.
                    </td>
                    <td style={{ padding: "10px 14px", color: "var(--muted)" }}>{WEEKDAYS_SHORT[d.dow]}</td>
                    <td style={{ padding: "10px 14px" }}>
                      {dt ? (
                        <span style={{ color: STATUS_COLOR[dt] ?? "var(--muted)", fontWeight: 600 }}>
                          <Icon name={STATUS_ICON[dt] ?? "?"} /> {STATUS_LABEL[dt] ?? dt}
                        </span>
                      ) : (
                        <span style={{ color: "var(--muted)" }}>—</span>
                      )}
                      {isAuto && (
                        <span title="Automatisch mit Standardzeiten befüllt" style={{ marginLeft: 6, fontSize: 12, fontWeight: 600, color: "var(--yellow)" }}>AUTO</span>
                      )}
                      {correctedDates.has(d.dateStr) && (
                        <span title="Von der Firma korrigiert" style={{ marginLeft: 6, fontSize: 12, fontWeight: 600, color: "var(--accent2)" }}>korrigiert</span>
                      )}
                    </td>
                    <td style={{ padding: "10px 14px" }}>{e?.start_time?.slice(0, 5) ?? "—"}</td>
                    <td style={{ padding: "10px 14px" }}>{e?.end_time?.slice(0, 5) ?? "—"}</td>
                    <td style={{ padding: "10px 14px" }}>
                      {e?.break_minutes != null && e.break_minutes > 0
                        ? `${e.break_minutes}m`
                        : "—"}
                    </td>
                    <td style={{ padding: "10px 14px", fontWeight: 600, color: nm > 0 ? "var(--accent2)" : "var(--muted)" }}>
                      {nm > 0 ? formatMinutes(nm) : "—"}
                    </td>
                    <td style={{ padding: "6px 10px", textAlign: "right", ...stickyCell("right", "var(--surface)") }}>
                      {!readOnly && <CorrectionButton
                        userId={userId}
                        date={d.dateStr}
                        entry={e ? { day_type: e.day_type, start_time: e.start_time, end_time: e.end_time, break_minutes: e.break_minutes } : null}
                      />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Korrekturen dieses Monats — transparent, mit Grund und Gelesen-Status */}
      {corrections.length > 0 && (
        <>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Korrekturen · {MONTHS[month - 1]} {year}</h2>
          <div className="card" style={{ padding: 0, marginBottom: 32, overflow: "hidden" }}>
            {corrections.map((c, i) => (
              <div key={c.id} style={{ padding: "10px 14px", borderBottom: i < corrections.length - 1 ? "1px solid var(--border)" : "none", fontSize: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <strong>{c.entry_date.slice(8, 10)}.{c.entry_date.slice(5, 7)}.</strong>
                  <span style={{ fontSize: 12, color: c.seen_at ? "var(--green)" : "var(--muted)" }}>
                    {c.seen_at ? "✓ vom Mitarbeiter gesehen" : "noch nicht gesehen"}
                  </span>
                </div>
                <div style={{ color: "var(--muted)" }}>{describeCorr(c.before)} → <span style={{ color: "var(--text)" }}>{describeCorr(c.after)}</span></div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>
                  Grund: „{c.reason}“ · {new Date(c.created_at).toLocaleDateString("de-DE")}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Notdienst — Einsätze mit Details, Fotos, Unterschrift, PDF; Bezahlt setzt die Firma */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600 }}>Notdienst · {MONTHS[month - 1]} {year}</h2>
        {ndOffen > 0 && (
          <span style={{
            background: "color-mix(in srgb, var(--orange) 15%, transparent)",
            color: "var(--orange)",
            fontSize: 12, fontWeight: 600, padding: "3px 8px", borderRadius: 999,
          }}>
            {ndOffen} UNBEZAHLT
          </span>
        )}
      </div>
      <p style={{ fontSize: 12, color: "var(--muted)", marginTop: -6, marginBottom: 10 }}>
        Eine Notdienst-Woche zählt zu dem Monat, in dem ihr Sonntag liegt.
      </p>
      <TeamNotdienstList key={`nd-${year}-${month}`} userId={userId} entries={ndEntries} readOnly={readOnly} />

      {/* Urlaubsanträge */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600 }}>Urlaubsanträge</h2>
        {pendingCount > 0 && (
          <span style={{
            background: "color-mix(in srgb, var(--yellow) 15%, transparent)",
            color: "var(--yellow)",
            fontSize: 12, fontWeight: 600, padding: "3px 8px", borderRadius: 999,
          }}>
            {pendingCount} ZU PRÜFEN
          </span>
        )}
      </div>
      {(vacations?.length ?? 0) === 0 ? (
        <div className="card" style={{ padding: 24, color: "var(--muted)", fontSize: 14 }}>
          Noch keine Urlaubsanträge.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(vacations ?? []).map((v) => {
            const st = VACATION_STATUS[v.status] ?? { label: v.status, color: "var(--muted)" };
            const isPending = v.status === "pending";
            return (
              <div key={v.id} className="card" style={{
                padding: "14px 18px",
                display: "flex", justifyContent: "space-between", alignItems: "flex-start",
                gap: 12, flexWrap: "wrap",
              }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {new Date(v.start_date).toLocaleDateString("de-DE")} – {new Date(v.end_date).toLocaleDateString("de-DE")}
                      {" · "}{v.days_count} Tage
                    </div>
                    {v.urlaub_art && v.urlaub_art !== "Erholungsurlaub" && (
                      <span style={{
                        fontSize: 12, fontWeight: 600, padding: "2px 7px", borderRadius: 999,
                        background: "color-mix(in srgb, var(--accent2) 15%, transparent)",
                        color: "var(--accent2)",
                      }}>
                        {v.urlaub_art.toUpperCase()}
                      </span>
                    )}
                  </div>
                  {v.vertretung && (
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                      Vertretung: <strong style={{ color: "var(--text)" }}>{v.vertretung}</strong>
                    </div>
                  )}
                  {v.reason && (
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                      „{v.reason}&ldquo;
                    </div>
                  )}
                  {v.status === "rejected" && v.rejection_reason && (
                    <div style={{ fontSize: 12, color: "var(--red)", marginTop: 4 }}>
                      Begründung: {v.rejection_reason}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    Eingereicht: {new Date(v.created_at).toLocaleDateString("de-DE")}
                    {v.status === "approved" && v.approved_at && (
                      <> · Genehmigt: {new Date(v.approved_at).toLocaleDateString("de-DE")}</>
                    )}
                    {v.status === "rejected" && v.rejected_at && (
                      <> · Abgelehnt: {new Date(v.rejected_at).toLocaleDateString("de-DE")}</>
                    )}
                  </div>
                  {isPending && !readOnly && (
                    <div style={{ marginTop: 10 }}>
                      <VacationDecisionButtons
                        vacationId={v.id}
                        startDate={v.start_date}
                        endDate={v.end_date}
                        daysCount={v.days_count}
                      />
                    </div>
                  )}
                </div>
                <span style={{
                  fontSize: 12, fontWeight: 600, padding: "5px 10px", borderRadius: 6,
                  background: `color-mix(in srgb, ${st.color} 14%, transparent)`,
                  color: st.color,
                  border: `1px solid color-mix(in srgb, ${st.color} 30%, transparent)`,
                }}>
                  {st.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
