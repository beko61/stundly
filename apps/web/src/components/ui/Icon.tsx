/** Linien-Icons für die ganze App: eine Strichstärke, Farbe und Größe kommen vom umgebenden Text. */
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
  pencil: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  mail:   <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  shield: <><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.5" /></>,
  coffee: <><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" /><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3" /></>,
  moon:   <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  gift:   <><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v8h14v-8M12 8v12M12 8c-1.5-3-5-3-5-1s3 1 5 1zM12 8c1.5-3 5-3 5-1s-3 1-5 1z" /></>,
  chat:   <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z" />,
  gear:   <><circle cx="12" cy="12" r="2.5" /><circle cx="12" cy="12" r="6.5" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  flag:   <path d="M6 21V4h12l-3 4 3 4H6" />,
  medical: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 8v8M8 12h8" /></>,
  alert:  <path d="M12 4L2.5 20h19zM12 10v4M12 17v.5" />,
  check:  <path d="M4 12.5l5 5L20 6.5" />,
  x:      <path d="M6 6l12 12M18 6L6 18" />,
  tag:    <><path d="M3 12V4h8l10 10-8 8z" /><path d="M7.5 8v.5" /></>,
  folder: <path d="M3 6h6l2 3h10v10H3z" />,
  building: <path d="M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3" />,
  exit:   <path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4" />,
  trash:  <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" />,
  user:   <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></>,
  users:  <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.5 2.9-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.7a3.5 3.5 0 0 1 0 6.6M18 15c2.2.7 3.5 2.5 3.5 5" /></>,
  clipboard: <><rect x="5" y="5" width="14" height="16" rx="2" /><path d="M9 5V3h6v2M9 11h6M9 15h6" /></>,
  card:   <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></>,
  eye:    <><path d="M2 12c2.5-4.5 6-6.5 10-6.5s7.5 2 10 6.5c-2.5 4.5-6 6.5-10 6.5S4.5 16.5 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  help:   <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.5v.5" /></>,
  info:   <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.5" /></>,
  bolt:   <path d="M13 2L5 14h6l-1 8 8-12h-6z" />,
  home:   <path d="M3 11l9-7 9 7M6 9v11h12V9M10 20v-6h4v6" />,
  save:   <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />,
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
  pin:    <><path d="M12 21c-4.5-5-7-8.5-7-12a7 7 0 0 1 14 0c0 3.5-2.5 7-7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
  call:   <path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z" />,
  hourglass: <path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" />,
  image:  <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 17l6-6 5 5 3-3 4 4" /><circle cx="16" cy="9" r="1.5" /></>,
  bug:    <><rect x="7" y="8" width="10" height="12" rx="5" /><path d="M9 8a3 3 0 0 1 6 0M3 13h4M17 13h4M4 7l3 3M20 7l-3 3M4 20l3-3M20 20l-3-3" /></>,
  plus:   <path d="M12 5v14M5 12h14" />,
} as const;

export type IconName = keyof typeof PATHS;

/** Unbekannter Name (z. B. „✓“ oder „—“) wird als Text ausgegeben. */
export function Icon({ name, size = "1em" }: { name: string; size?: number | string }) {
  if (!(name in PATHS)) return <>{name}</>;
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline-block", flexShrink: 0, verticalAlign: "-0.125em" }}>
      {PATHS[name as IconName]}
    </svg>
  );
}
