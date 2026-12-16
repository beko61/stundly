import type { MetadataRoute } from "next";

const APP_URL = process.env["NEXT_PUBLIC_APP_URL"] ?? "https://stundly.de";

/**
 * Seiten für Suchmaschinen mit dem Tag der letzten inhaltlichen Änderung (beim Ändern der Seite anpassen).
 * Kein "heute" eintragen: ein Datum, das sich bei jedem Abruf ändert, ignoriert Google.
 * Anmeldung und Rechtstexte fehlen hier bewusst, sie sind über die Links im Fuß erreichbar.
 */
const SEITEN: [path: string, geaendert: string][] = [
  ["", "2026-12-12"],
  ["/pricing", "2026-12-02"],
  ["/demo", "2026-12-12"],
  ["/kontakt", "2026-12-02"],
  ["/firma", "2026-12-12"],
  ["/handwerker", "2026-12-02"],
  ["/notdienst-verwaltung", "2026-12-13"],
  ["/stundenzettel-digitalisieren", "2026-12-12"],
  ["/stundenzettel-genehmigen", "2026-12-02"],
  ["/stundenzettel-vorlage", "2026-12-13"],
  ["/stundenzettel-excel-vorlage", "2026-12-02"],
  ["/notdienstplan-vorlage", "2026-12-13"],
  ["/urlaubsantrag-vorlage", "2026-12-12"],
  ["/rapportzettel-vorlage", "2026-12-12"],
  ["/arbeitszeitkonto-vorlage", "2026-12-12"],
  ["/arbeitszeitrechner", "2026-12-12"],
  ["/ueberstundenrechner", "2026-12-13"],
  ["/zuschlagsrechner", "2026-12-13"],
  ["/rufbereitschaft-verguetung", "2026-12-13"],
  ["/notdienstpauschale-rechner", "2026-12-12"],
  ["/arbeitszeiterfassung-pflicht-handwerk", "2026-12-12"],
  ["/vergleich", "2026-12-16"],
  ["/vergleich/clockodo", "2026-12-16"],
  ["/vergleich/crewmeister", "2026-12-12"],
  ["/vergleich/clockin", "2026-12-12"],
];

export default function sitemap(): MetadataRoute.Sitemap {
  return SEITEN.map(([path, geaendert]) => ({ url: `${APP_URL}${path}`, lastModified: geaendert }));
}
