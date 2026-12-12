/**
 * Dynamic Open Graph Image — Next.js generates this at build time.
 * Used as the preview image when stundly.de is shared on Twitter/LinkedIn/WhatsApp etc.
 * Output: 1200×630 PNG.
 */

import { ImageResponse } from "next/og";
import { LogoMark } from "@/components/ui/LogoMark";

export const runtime = "edge";
export const alt = "Stundly – Arbeitszeiterfassung für Deutschland";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center",
          background: "#f5f5f0", color: "#232b33", fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "0 96px", borderLeft: "28px solid #2f5f8f",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 44, fontWeight: 600, color: "#2f5f8f", marginBottom: 36 }}>
          <LogoMark size={72} />
          <div>Stundly</div>
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 600, lineHeight: 1.12, marginBottom: 32 }}>
          Zeiterfassung für Handwerker
        </div>
        <div style={{ display: "flex", fontSize: 34, color: "#5a6570" }}>Arbeitszeit, Urlaub und Notdienst in einer Übersicht</div>
      </div>
    ),
    {
      ...size,
    },
  );
}
