/** Arbeitszeitkonto als Excel: eine Zeile je Kalenderwoche, Saldo läuft mit. */
import { addDays, mondayOf } from "@/lib/company/notdienstZentrale";
import { feiertageZwischen } from "@/lib/tools/notdienstplan";
import { isoWeek } from "@/lib/utils/weekMonth";
import { Styles, blank, excelDate, fml, num, row, sheetXml, str, xlsxFiles } from "./xlsx";

export interface KontoInput {
  year: number;
  name: string;
  firma: string;
  wochenStunden: number;
  uebertrag: number;      // Saldo aus dem Vorjahr in Stunden (auch negativ)
  bundesland: string | null;
}

export const KONTO_FIRST = 10;

/** Montage aller Kalenderwochen des Jahres (KW 1 enthält den 4. Januar) */
export function wochenDesJahres(year: number): string[] {
  const out: string[] = [];
  const next = mondayOf(`${year + 1}-01-04`);
  for (let mo = mondayOf(`${year}-01-04`); mo < next; mo = addDays(mo, 7)) out.push(mo);
  return out;
}

const datum = (iso: string) => excelDate(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), Number(iso.slice(8, 10)));

export function arbeitszeitkontoXlsxFiles(i: KontoInput): Record<string, string> {
  const st = new Styles();
  const bold = st.get(0, 1, 0, 0), head = st.get(0, 1, 2, 1), hint = st.get(0, 3, 0, 0);
  const eingabe = st.get(166, 1, 4, 1), saldo = st.get(167, 1, 0, 1);
  const wochen = wochenDesJahres(i.year);
  const last = KONTO_FIRST + wochen.length - 1;

  const rows = [
    row(1, [str("A1", `Arbeitszeitkonto ${i.year}`, st.get(0, 2, 0, 0))]),
    row(2, [str("A2", "Name:", bold), str("C2", i.name), str("E2", "Firma:", bold), str("F2", i.firma)]),
    row(4, [str("A4", "Wochenstunden laut Vertrag:", bold), num("E4", i.wochenStunden, eingabe)]),
    row(5, [str("A5", "Übertrag aus dem Vorjahr (Std.):", bold), num("E5", i.uebertrag, st.get(167, 1, 4, 1))]),
    row(6, [str("A6", "Saldo aktuell (Std.):", bold), fml("E6", `I${last}`, saldo)]),
    row(7, [str("A7", "Stunden als Dezimalzahl eintragen (7 Std. 30 Min. = 7,5). Wochen ohne Eintrag in „Gearbeitet“ zählen nicht mit.", hint)]),
    row(9, ["KW", "Von", "Bis", "Soll", "Gearbeitet", "Urlaub / Krank / Feiertag", "Differenz", "Ausbezahlt", "Saldo", "Bemerkung"]
      .map((t, k) => str(`${"ABCDEFGHIJ"[k]}9`, t, head))),
    ...wochen.map((mo, k) => {
      const r = KONTO_FIRST + k;
      const ft = feiertageZwischen(mo, addDays(mo, 4), i.bundesland); // Mo–Fr
      const fill = ft.length ? 4 : 0;
      const std = st.get(166, 0, fill, 1), d = st.get(164, 0, fill, 1), c = st.get(0, 0, fill, 1);
      return row(r, [
        num(`A${r}`, isoWeek(mo), c), num(`B${r}`, datum(mo), d), num(`C${r}`, datum(addDays(mo, 6)), d),
        fml(`D${r}`, "$E$4", std), blank(`E${r}`, std),
        ft.length ? fml(`F${r}`, `${ft.length}*$E$4/5`, std) : blank(`F${r}`, std),
        fml(`G${r}`, `IF(E${r}="",0,E${r}+N(F${r})-D${r})`, st.get(167, 0, fill, 1)),
        blank(`H${r}`, std),
        fml(`I${r}`, `${k ? `I${r - 1}` : "$E$5"}+G${r}-N(H${r})`, st.get(167, 1, fill, 1)),
        str(`J${r}`, ft.map((f) => f.name).join(", "), c),
      ]);
    }),
    row(last + 2, [str(`A${last + 2}`, "Woche ganz im Urlaub oder krank: in „Gearbeitet“ eine 0 eintragen und die Stunden in die nächste Spalte.", hint)]),
    row(last + 3, [str(`A${last + 3}`, "Erstellt mit Stundly · stundly.de", hint)]),
  ];
  return xlsxFiles([{ name: "Arbeitszeitkonto", xml: sheetXml([6, 12, 12, 9, 12, 24, 11, 12, 11, 34], rows, 9, 0) }], st);
}
