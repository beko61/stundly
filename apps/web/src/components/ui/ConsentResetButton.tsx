"use client";

import { resetConsent } from "@/lib/consent";

export function ConsentResetButton() {
  return <button type="button" className="btn" style={{ marginTop: 14 }} onClick={resetConsent}>Auswahl ändern</button>;
}
