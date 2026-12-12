/**
 * Stundly-Logo: S aus den Zeilen der Stundenliste, die gelbe Zeile ist "heute".
 * Gleiche Form wie public/icons/icon.svg — bei Änderungen beide anpassen.
 */
export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width={size} height={size} aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect width="512" height="512" rx="112" fill="#2f5f8f" />
      <path d="M353 142H205A46 46 0 0 0 159 188" fill="none" stroke="#f5f5f0" strokeWidth="54" strokeLinecap="round" />
      <path d="M159 256H353" fill="none" stroke="#e9b949" strokeWidth="54" strokeLinecap="round" />
      <path d="M353 324A46 46 0 0 1 307 370H159" fill="none" stroke="#f5f5f0" strokeWidth="54" strokeLinecap="round" />
    </svg>
  );
}
