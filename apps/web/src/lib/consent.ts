/** Auswahl aus dem Cookie-Banner. Nur "accepted" lädt die Analyse (components/ui/ConsentAnalytics). */
const KEY = "stundly_cookie_consent";
const EVENT = "stundly:consent";

export type Consent = "accepted" | "rejected";

export function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "accepted" || v === "rejected" ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice: Consent): void {
  try {
    localStorage.setItem(KEY, choice);
    localStorage.setItem(`${KEY}_at`, new Date().toISOString());
  } catch { /* privater Modus: Auswahl gilt nur für diese Seite */ }
  window.dispatchEvent(new CustomEvent<Consent>(EVENT, { detail: choice }));
}

export function onConsent(cb: (choice: Consent) => void): () => void {
  const h = (e: Event) => cb((e as CustomEvent<Consent>).detail);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}

/** Auswahl löschen und neu laden: die Analyse ist sofort aus, der Banner fragt wieder. */
export function resetConsent(): void {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(`${KEY}_at`);
  } catch { /* nichts gespeichert */ }
  window.location.reload();
}
