/** Beispielbild „Papierzettel → Tabelle“ (erfundene Daten). Zeigt auch, dass unklare Zeilen geprüft werden. */
const ROWS = [
  { name: "Max M.",   day: "Mo", paper: "7 – 16",    time: "07:00–16:00", ok: true },
  { name: "Jonas K.", day: "Mo", paper: "7 – 15:30", time: "07:00–15:30", ok: true },
  { name: "Tim S.",   day: "Mo", paper: "Urlaub",    time: "Urlaub",      ok: true },
  { name: "Max M.",   day: "Di", paper: "7 – ?",     time: "Zeiten prüfen", ok: false },
];

export function FotoTabelleMock() {
  return (
    <div
      role="img"
      aria-label="Beispiel: Ein handgeschriebener Stundenzettel wird zu einer Tabelle, eine unklare Zeile ist zum Prüfen markiert"
      style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16, textAlign: "left", maxWidth: 720, margin: "0 auto" }}
    >
      <div style={{ background: "#f6f1e2", color: "#26324d", borderRadius: 10, padding: "16px 18px", fontFamily: "'Segoe Print', 'Bradley Hand', cursive", fontSize: 14 }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Stundenzettel</div>
        {ROWS.map((r) => (
          <div key={r.name + r.day} style={{ display: "grid", gridTemplateColumns: "30px 1fr 1fr", padding: "6px 0", borderBottom: "1px solid #cfc8b4" }}>
            <span>{r.day}</span><span>{r.name}</span><span>{r.paper}</span>
          </div>
        ))}
      </div>
      <div className="card" style={{ padding: "16px 18px", fontSize: 13 }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Deine Tabelle</div>
        {ROWS.map((r) => (
          <div key={r.name + r.day} style={{ display: "grid", gridTemplateColumns: "30px 1fr auto", padding: "7px 0", borderBottom: "1px solid var(--border)", color: r.ok ? "var(--text)" : "var(--red)", fontWeight: r.ok ? 400 : 700 }}>
            <span>{r.day}</span><span>{r.name}</span><span>{r.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
