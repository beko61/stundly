"use client";

import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { onConsent, readConsent } from "@/lib/consent";

/** Nur der Pfad geht raus: keine Parameter, kein Anker (Login-Token), kein Einladungs-Token. */
export function stripUrl(url: string): string {
  const u = new URL(url);
  return u.origin + (u.pathname.startsWith("/join/") ? "/join" : u.pathname);
}

/** Vercel Analytics + Speed Insights erst nach „Alle akzeptieren“ laden. */
export function ConsentAnalytics() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    setOk(readConsent() === "accepted");
    return onConsent((c) => setOk(c === "accepted"));
  }, []);
  if (!ok) return null;
  return (
    <>
      <Analytics beforeSend={(e) => ({ ...e, url: stripUrl(e.url) })} />
      <SpeedInsights beforeSend={(e) => ({ ...e, url: stripUrl(e.url) })} />
    </>
  );
}
