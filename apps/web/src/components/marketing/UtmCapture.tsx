"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { rememberLanding, rememberUtm } from "@/lib/marketing/utm";

/** Merkt sich Einstiegsseite und ?utm_… bis zur Registrierung (nur Arbeitsspeicher). */
export function UtmCapture() {
  const pathname = usePathname();
  useEffect(() => {
    rememberUtm(window.location.search);
    rememberLanding(pathname);
  }, [pathname]);
  return null;
}
