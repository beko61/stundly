/**
 * Schlichte Linien-Icons für öffentliche Seiten (Design-Audit 01.12.2026: Emojis wirkten wie ein Template).
 * Eine Strichstärke, Markenfarbe, in einer getönten Kachel.
 */
const PATHS = {
  clock:  <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  chart:  <path d="M3 20h18M6 16v-5M11 16V6M16 16v-8" />,
  euro:   <><path d="M17 6.5a7 7 0 1 0 0 11" /><path d="M4 10h9M4 14h9" /></>,
  file:   <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  sun:    <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  phone:  <><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></>,
  lock:   <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  scale:  <path d="M12 3v18M8 21h8M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z" />,
  siren:  <><path d="M7 18v-6a5 5 0 0 1 10 0v6" /><path d="M5 21h14M5 18h14M12 2v2M4.2 5.2l1.4 1.4M19.8 5.2l-1.4 1.4" /></>,
} as const;

export type LineIconName = keyof typeof PATHS;

export function LineIcon({ name, size = 40 }: { name: LineIconName; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size, height: size, flexShrink: 0, borderRadius: size * 0.3,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        background: "color-mix(in srgb, var(--accent2) 14%, transparent)",
        color: "var(--accent2)",
      }}
    >
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {PATHS[name]}
      </svg>
    </span>
  );
}
