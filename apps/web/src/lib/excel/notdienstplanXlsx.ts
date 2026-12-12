/** Notdienstplan als Excel: Blatt "Notdienstplan" + Blatt "Verteilung" (zählt nach Tausch selbst neu). */
import { formatDayMonth } from "@/lib/utils/formatDur";
import type { PlanWoche } from "@/lib/tools/notdienstplan";
import { Styles, blank, excelDate, fml, num, row, sheetXml, str, xlsxFiles } from "./xlsx";

const HEAD = 4;
const datum = (iso: string) => excelDate(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), Number(iso.slice(8, 10)));

export const feiertagText = (w: PlanWoche) => w.feiertage.map((f) => `${formatDayMonth(f.date)} ${f.name}`).join(", ");

export function notdienstplanXlsxFiles(plan: PlanWoche[], namen: string[], firma: string): Record<string, string> {
  const st = new Styles();
  const head = st.get(0, 1, 2, 1);
  const hint = st.get(0, 3, 0, 0);
  const first = HEAD + 1, last = HEAD + plan.length;

  const planRows = [
    row(1, [str("A1", `Notdienstplan${firma.trim() ? ` ${firma.trim()}` : ""}`, st.get(0, 2, 0, 0))]),
    row(2, [str("A2", "Wochen tauschen: Namen in Spalte D überschreiben, das Blatt „Verteilung“ zählt neu.", hint)]),
    row(HEAD, ["KW", "Von", "Bis", "Notdienst", "Vertretung", "Feiertage", "Anzahl Feiertage", "Telefon / Bemerkung"]
      .map((t, k) => str(`${"ABCDEFGH"[k]}${HEAD}`, t, head))),
    ...plan.map((w, k) => {
      const r = first + k;
      const fill = w.feiertage.length ? 4 : 0;
      const c = st.get(0, 0, fill, 1), d = st.get(164, 0, fill, 1);
      return row(r, [
        num(`A${r}`, w.kw, c), num(`B${r}`, datum(w.von), d), num(`C${r}`, datum(w.bis), d),
        str(`D${r}`, w.name, st.get(0, 1, fill, 1)), blank(`E${r}`, c), str(`F${r}`, feiertagText(w), c),
        num(`G${r}`, w.feiertage.length, c), blank(`H${r}`, c),
      ]);
    }),
    row(last + 2, [str(`A${last + 2}`, "Erstellt mit Stundly · stundly.de", hint)]),
  ];

  const cell = st.get(0, 0, 0, 1);
  const verteilungRows = [
    row(1, [str("A1", "Verteilung", st.get(0, 2, 0, 0))]),
    row(3, ["Name", "Wochen", "Feiertage"].map((t, k) => str(`${"ABC"[k]}3`, t, head))),
    ...namen.map((n, k) => {
      const r = 4 + k;
      return row(r, [
        str(`A${r}`, n, cell),
        fml(`B${r}`, `COUNTIF(Notdienstplan!$D$${first}:$D$${last},A${r})`, cell),
        fml(`C${r}`, `SUMIF(Notdienstplan!$D$${first}:$D$${last},A${r},Notdienstplan!$G$${first}:$G$${last})`, cell),
      ]);
    }),
  ];

  return xlsxFiles([
    { name: "Notdienstplan", xml: sheetXml([6, 12, 12, 24, 20, 42, 16, 28], planRows, HEAD, 0) },
    { name: "Verteilung", xml: sheetXml([26, 12, 12], verteilungRows) },
  ], st);
}
