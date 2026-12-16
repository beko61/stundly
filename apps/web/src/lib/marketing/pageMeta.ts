import type { Metadata } from "next";

/**
 * Metadaten einer öffentlichen Seite: Titel, Beschreibung, canonical, Open Graph und Twitter.
 *
 * Next.js ersetzt `openGraph`/`twitter` des Root-Layouts komplett, sobald eine Seite eigene setzt
 * (kein tiefes Zusammenführen) — dabei gingen og:image, og:url, og:site_name verloren, und Seiten
 * ohne eigene Angaben trugen og:url der Startseite (Denetim #33). Deshalb hier alles pro Seite.
 */
export const OG_IMAGE = "/opengraph-image"; // app/opengraph-image.tsx

export function pageMeta({
  path,
  title,
  description,
  ogTitle = title,
  ogDescription = description,
  ...rest
}: {
  path: string;
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
} & Omit<Metadata, "title" | "description" | "openGraph" | "twitter">): Metadata {
  return {
    ...rest,
    title,
    description,
    alternates: { ...rest.alternates, canonical: path },
    openGraph: {
      type: "website",
      locale: "de_DE",
      siteName: "Stundly",
      url: path,
      title: ogTitle,
      description: ogDescription,
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Stundly – Arbeitszeiterfassung für Deutschland" }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [OG_IMAGE],
    },
  };
}
