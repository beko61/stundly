/**
 * Gemeinsamer Unterbau der Excel-Vorlagen: Zellen, Styles, Blatt und Paket einer .xlsx-Datei.
 * Alles entsteht im Browser — keine Eingaben verlassen das Gerät.
 */
import { zipStore } from "./zipStore";

export function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function excelDate(y: number, m: number, d: number) {
  return Date.UTC(y, m - 1, d) / 86400000 + 25569;
}

// ── Styles ───────────────────────────────────────────────────────────────
// numFmt: 0 General · 164 Datum · 165 Uhrzeit · 166 Stunden · 167 ± Stunden
// font:   0 normal · 1 fett · 2 Titel · 3 Hinweis (grau, kursiv)
// fill:   0 none · 1 gray125 (Pflicht) · 2 Kopf · 3 Wochenende · 4 Feiertag
// border: 0 none · 1 dünn
export class Styles {
  private xfs: string[] = ["0|0|0|0"];
  get(numFmt: number, font: number, fill: number, border: number): number {
    const k = `${numFmt}|${font}|${fill}|${border}`;
    let i = this.xfs.indexOf(k);
    if (i < 0) { this.xfs.push(k); i = this.xfs.length - 1; }
    return i;
  }
  xml(): string {
    const xf = this.xfs.map((k) => {
      const [n, f, fi, b] = k.split("|");
      return `<xf numFmtId="${n}" fontId="${f}" fillId="${fi}" borderId="${b}" xfId="0"` +
        `${n !== "0" ? ' applyNumberFormat="1"' : ""}${f !== "0" ? ' applyFont="1"' : ""}` +
        `${fi !== "0" ? ' applyFill="1"' : ""}${b !== "0" ? ' applyBorder="1"' : ""}/>`;
    }).join("");
    const fill = (rgb: string) => `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<numFmts count="4"><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/><numFmt numFmtId="165" formatCode="hh:mm"/>` +
      `<numFmt numFmtId="166" formatCode="0.00"/><numFmt numFmtId="167" formatCode="+0.00;-0.00;0.00"/></numFmts>` +
      `<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>` +
      `<font><b/><sz val="14"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF666666"/><name val="Calibri"/></font></fonts>` +
      `<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>` +
      `${fill("FFDCE6F2")}${fill("FFEEEEEE")}${fill("FFFFF4D6")}</fills>` +
      `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>` +
      `<border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right>` +
      `<top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
      `<cellXfs count="${this.xfs.length}">${xf}</cellXfs>` +
      `<cellStyles count="1"><cellStyle name="Standard" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }
}

// ── Zellen ───────────────────────────────────────────────────────────────
export const str = (r: string, t: string, s = 0) => `<c r="${r}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${esc(t)}</t></is></c>`;
export const num = (r: string, v: number, s = 0) => `<c r="${r}" s="${s}"><v>${v}</v></c>`;
export const fml = (r: string, f: string, s = 0) => `<c r="${r}" s="${s}"><f>${esc(f)}</f></c>`;
export const blank = (r: string, s: number) => `<c r="${r}" s="${s}"/>`;
export const row = (n: number, cells: string[]) => `<row r="${n}">${cells.join("")}</row>`;

export function sheetXml(cols: number[], rows: string[], freezeRow?: number, fitToHeight = 1) {
  const pane = freezeRow
    ? `<pane ySplit="${freezeRow}" topLeftCell="A${freezeRow + 1}" activePane="bottomLeft" state="frozen"/>`
    : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>` +
    `<sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="15"/>` +
    `<cols>${cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` +
    `<sheetData>${rows.join("")}</sheetData>` +
    `<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>` +
    `<pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="${fitToHeight}"/></worksheet>`;
}

/** Alle Dateien der .xlsx als Text (für Tests und zum Zippen) */
export function xlsxFiles(sheets: { name: string; xml: string }[], st: Styles): Record<string, string> {
  const files: Record<string, string> = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
      sheets.map((_, k) => `<Override PartName="/xl/worksheets/sheet${k + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") +
      `</Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<bookViews><workbookView/></bookViews><sheets>` +
      sheets.map(({ name }, k) => `<sheet name="${esc(name)}" sheetId="${k + 1}" r:id="rId${k + 1}"/>`).join("") +
      `</sheets><calcPr fullCalcOnLoad="1"/></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      sheets.map((_, k) => `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k + 1}.xml"/>`).join("") +
      `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
  };
  sheets.forEach(({ xml }, k) => { files[`xl/worksheets/sheet${k + 1}.xml`] = xml; });
  files["xl/styles.xml"] = st.xml(); // zuletzt: erst jetzt sind alle Styles registriert
  return files;
}

export function zipXlsx(files: Record<string, string>): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  return zipStore(Object.entries(files).map(([name, text]) => ({ name, data: enc.encode(text) })));
}

/** Download direkt im Klick (iOS Safari blockiert Downloads nach einem await) */
export function downloadXlsx(files: Record<string, string>, fileName: string): void {
  const blob = new Blob([zipXlsx(files)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
