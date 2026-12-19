import type { Metadata } from "next";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getCompanyAdminContext, netMinutesForEntry, formatMinutes } from "@/lib/company/admin";
import { notdienstBelongsToMonth, notdienstLoadRange } from "@/lib/utils/weekMonth";
import { loadMonthMembers, visibleFn } from "@/lib/company/membership";
import { EmployeeExportButtons, BulkCsvButton, DatevBulkButton } from "./ReportExportButtons";

export const metadata: Metadata = { title: "Firmen-Berichte" };

const MONTHS = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];

interface Props {
  searchParams: Promise<{ month?: string; year?: string }>;
}

export default async function CompanyReportsPage({ searchParams }: Props) {
  const ctx = await getCompanyAdminContext();
  if (!ctx) redirect("/onboarding/type");
  const { admin, companyId } = ctx;

  const sp = await searchParams;
  const now = new Date();
  const rawYear  = parseInt(sp.year  ?? "", 10);
  const rawMonth = parseInt(sp.month ?? "", 10);
  const year  = Number.isInteger(rawYear)  && rawYear  >= 2020 && rawYear  <= 2100 ? rawYear  : now.getFullYear();
  const month = Number.isInteger(rawMonth) && rawMonth >= 1    && rawMonth <= 12   ? rawMonth : now.getMonth() + 1;

  const daysIn = new Date(year, month, 0).getDate();
  const firstDay = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay  = `${year}-${String(month).padStart(2, "0")}-${String(daysIn).padStart(2, "0")}`;

  // Wer im Monat zur Firma gehörte — auch ausgetretene und gelöschte Mitarbeiter, niemand vor dem Beitritt.
  // Deaktivierte (nicht gelöscht) bleiben wie bisher außen vor.
  const { members, access: allAccess } = await loadMonthMembers(admin, companyId, firstDay, lastDay);
  const listed = members.filter((m) => m.active || m.former || m.deletedOn !== null);
  const memberOf = new Map(listed.map((m) => [m.user_id, m]));
  const { data: profiles } = listed.length > 0
    ? await admin.from("profiles").select("user_id, full_name, email, personal_nr, nachname").in("user_id", listed.map((m) => m.user_id))
    : { data: [] };
  if (!profiles) notFound();
  const employees = profiles
    .sort((a, b) => (a.nachname ?? a.full_name ?? "").localeCompare(b.nachname ?? b.full_name ?? "", "de"))
    .map(({ nachname: _n, ...e }) => ({
      ...e, former: memberOf.get(e.user_id)?.former ?? false, deleted: memberOf.get(e.user_id)?.deletedOn != null,
    }));
  const userIds = employees.map(e => e.user_id);
  const visible = visibleFn(allAccess);

  const { data: timeEntries } = userIds.length > 0
    ? await admin
        .from("time_entries")
        .select("user_id, date, start_time, end_time, break_minutes, day_type")
        .in("user_id", userIds)
        .gte("date", firstDay).lte("date", lastDay)
    : { data: [] };

  // Notdienst: hafta-Pazar-ay-atfı (bir hafta, Pazar'ının bulunduğu ayda sayılır)
  // ±7 gün pay ile fetch, sonra notdienstBelongsToMonth ile filter
  const ndRange = notdienstLoadRange(year, month);
  const { data: ndRawEntries } = userIds.length > 0
    ? await admin
        .from("notdienst_entries")
        .select("user_id, date, start_time, end_time, erledigt")
        .in("user_id", userIds)
        .gte("date", ndRange.start).lte("date", ndRange.end)
    : { data: [] };
  const ndEntries = (ndRawEntries ?? []).filter(n => notdienstBelongsToMonth(n.date, year, month));

  const summaries = employees.map(emp => {
    const entries = (timeEntries ?? []).filter(e => e.user_id === emp.user_id && visible(emp.user_id, e.date));
    const nd      = ndEntries.filter(n => n.user_id === emp.user_id && visible(emp.user_id, n.date));
    const workMin = entries.reduce((s, e) =>
      s + netMinutesForEntry({
        date: e.date,
        start_time: e.start_time,
        end_time: e.end_time,
        break_minutes: e.break_minutes,
        day_type: e.day_type,
      }), 0);
    const ndMin = nd.reduce((s, n) => {
      if (!n.start_time || !n.end_time) return s;
      const [sh, sm] = n.start_time.split(":").map(Number);
      const [eh, em] = n.end_time.split(":").map(Number);
      let m = (eh * 60 + em) - (sh * 60 + sm);
      if (m < 0) m += 24 * 60;
      return s + Math.max(0, m);
    }, 0);
    return {
      ...emp,
      workMin, ndMin,
      arbeitstage: entries.filter(e => e.day_type === "arbeiten").length,
      urlaubstage: entries.filter(e => e.day_type === "urlaub").length,
      kranktage:   entries.filter(e => e.day_type === "krank").length,
      ndCount: nd.length,
      ndPaid:  nd.filter(n => n.erledigt).length,
    };
  });

  const totalWork = summaries.reduce((s, e) => s + e.workMin, 0);
  const totalNd   = summaries.reduce((s, e) => s + e.ndMin,   0);

  const prev = month === 1  ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
  const next = month === 12 ? { y: year + 1, m: 1  } : { y: year, m: month + 1 };

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "20px 4px 60px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18, gap: 14, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>
            Unternehmensberichte
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 600, marginTop: 2 }}>Monatsauswertung</h1>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <DatevBulkButton year={year} month={month} />
          <BulkCsvButton year={year} month={month} />
          {/* Mobil ist Foto-Import nicht in der Tab-Leiste → hier erreichbar */}
          <Link href="/company/import" style={{
            padding: "9px 16px", borderRadius: 6, background: "var(--surface2)", color: "var(--text)",
            border: "1px solid var(--border)", fontWeight: 600, fontSize: 12, textDecoration: "none",
          }}>
            Foto-Import
          </Link>
        </div>
      </div>

      {/* Month nav */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        marginBottom: 22, padding: "10px 14px",
        background: "var(--surface)", border: "1px solid var(--border)",
        borderRadius: 10,
      }}>
        <Link href={`/company/reports?year=${prev.y}&month=${prev.m}`}
          className="btn" style={{ padding: "6px 10px", fontSize: 12 }}>‹</Link>
        <div style={{ flex: 1, textAlign: "center", fontSize: 16, fontWeight: 600 }}>
          {MONTHS[month - 1]} {year}
        </div>
        <Link href={`/company/reports?year=${next.y}&month=${next.m}`}
          className="btn" style={{ padding: "6px 10px", fontSize: 12 }}>›</Link>
      </div>

      {/* Totals */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 20 }}>
        <div style={kpiCard}>
          <div style={kpiLabel}>Mitarbeiter</div>
          <div style={kpiValue("var(--text)")}>{employees.length}</div>
        </div>
        <div style={kpiCard}>
          <div style={kpiLabel}>Gesamt</div>
          <div style={kpiValue("var(--accent2)")}>{formatMinutes(totalWork)}</div>
        </div>
        <div style={kpiCard}>
          <div style={kpiLabel}>Notdienst</div>
          <div style={kpiValue("var(--blue)")}>{formatMinutes(totalNd)}</div>
        </div>
      </div>

      {/* Employee list */}
      {summaries.length === 0 ? (
        <div className="card" style={{ padding: 28, textAlign: "center", color: "var(--muted)" }}>
          Keine Mitarbeiter in diesem Monat.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {summaries.map(emp => (
            <div key={emp.user_id} className="card" style={{ padding: "14px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                <Link href={`/company/employees/${emp.user_id}?year=${year}&month=${month}`}
                  style={{ textDecoration: "none", color: "inherit", flex: "1 1 220px", minWidth: 0 }}>
                  {/* 220px Basis: auf dem Handy rutschen die Export-Buttons in eine eigene Zeile */}
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>
                    {emp.full_name ?? "—"}
                    {(emp.former || emp.deleted) && (
                      <span style={{ fontSize: 12, color: "var(--orange)", marginLeft: 8, fontWeight: 600 }}>{emp.deleted ? "gelöscht" : "ausgeschieden"}</span>
                    )}
                    {emp.personal_nr && (
                      <span style={{ fontSize: 12, color: "var(--muted)", marginLeft: 8, fontWeight: 500 }}>
                        Nr. {emp.personal_nr}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{emp.email}</div>
                </Link>
                <EmployeeExportButtons
                  userId={emp.user_id} fullName={emp.full_name ?? "Mitarbeiter"}
                  year={year} month={month}
                />
              </div>

              <div style={{
                display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8,
                marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)",
              }}>
                <Stat label="Arbeit"     value={formatMinutes(emp.workMin)} color="var(--accent2)" />
                <Stat label="Arbeitstage" value={emp.arbeitstage}             color="var(--text)" />
                <Stat label="Urlaub"     value={emp.urlaubstage}              color="var(--blue)" />
                <Stat label="Krank"      value={emp.kranktage}                color="var(--red)" />
                <Stat label="Notdienst"  value={emp.ndCount > 0 ? `${emp.ndCount}× · ${emp.ndPaid} bezahlt` : "—"} color="var(--blue)" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Hinweis zu den Dokumenten */}
      <div style={{
        marginTop: 24, padding: "12px 14px",
        background: "color-mix(in srgb, var(--muted) 8%, transparent)",
        border: "1px solid var(--border)", borderRadius: 10,
        fontSize: 12, color: "var(--muted)", lineHeight: 1.6,
      }}>
        PDF und CSV enthalten Tagesdetails und Notdienst-Übersicht, das PDF zusätzlich Unterschriftsfelder
        und das Erstellungsdatum.
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>
        {label}
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color, marginTop: 2, fontFamily: "var(--font-sans),sans-serif" }}>
        {value}
      </div>
    </div>
  );
}

const kpiCard: React.CSSProperties = {
  background: "var(--surface)", border: "1px solid var(--border)",
  borderRadius: 10, padding: "12px 14px",
};
const kpiLabel: React.CSSProperties = {
  fontSize: 12, color: "var(--muted)", fontWeight: 600,
};
const kpiValue = (color: string): React.CSSProperties => ({
  fontSize: 18, fontWeight: 600, color, marginTop: 4, fontFamily: "var(--font-sans),sans-serif",
});
