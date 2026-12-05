// Minimal XLSX writer: a dependency-free workbook with shared strings, styles,
// sheet protection, frozen rows, column widths and list validations.
// It only uses TextEncoder, Uint8Array and Date, so it also runs in the browser.

export type XlsxValue = string | number | boolean | Date | null;
export type XlsxList = string[] | { sheet: string; range: string };
export interface XlsxCellSpec {
  value: XlsxValue;
  locked?: boolean;
  bold?: boolean;
  format?: "general" | "date" | "datetime" | "text";
  list?: XlsxList;
  listError?: string;
}
export type XlsxCell = XlsxValue | XlsxCellSpec;
export interface XlsxSheet {
  name: string;
  rows: XlsxCell[][];
  columnWidths?: number[];
  protect?: boolean;
  hidden?: boolean;
  freezeRows?: number;
}

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const XML_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL_NS =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG_REL_NS =
  "http://schemas.openxmlformats.org/package/2006/relationships";
const CONTENT_TYPES_NS =
  "http://schemas.openxmlformats.org/package/2006/content-types";
const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30);
const DAY_MS = 86_400_000;

interface ZipFile {
  name: string;
  data: Uint8Array;
}

interface CellStyle {
  locked: boolean;
  bold: boolean;
  numFmtId: number;
}

const encoder = new TextEncoder();

function encode(text: string): Uint8Array {
  return encoder.encode(text);
}

/** Converts a zero-based column index to its spreadsheet letters (0 -> A). */
export function columnName(index: number): string {
  if (!Number.isInteger(index) || index < 0)
    throw new Error("Column index must be a non-negative integer.");
  let name = "";
  let value = index;
  while (value >= 0) {
    name = String.fromCharCode(65 + (value % 26)) + name;
    value = Math.floor(value / 26) - 1;
  }
  return name;
}

let crcTable: Uint32Array | undefined;

function getCrcTable(): Uint32Array {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let value = i;
      for (let bit = 0; bit < 8; bit++)
        value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
      crcTable[i] = value >>> 0;
    }
  }
  return crcTable!;
}

/** Standard IEEE CRC-32, returned as an unsigned number. */
export function crc32(bytes: Uint8Array): number {
  const table = getCrcTable();
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = table[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU16(target: Uint8Array, offset: number, value: number): void {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
}

function writeU32(target: Uint8Array, offset: number, value: number): void {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
  target[offset + 2] = (value >>> 16) & 0xff;
  target[offset + 3] = (value >>> 24) & 0xff;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let length = 0;
  for (const part of parts) length += part.length;
  const result = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function zip(files: ZipFile[]): Uint8Array {
  const localParts: Uint8Array[] = [];
  const entries: {
    name: Uint8Array;
    data: Uint8Array;
    crc: number;
    offset: number;
  }[] = [];
  let localSize = 0;

  for (const file of files) {
    const name = encode(file.name);
    const data = file.data;
    const crc = crc32(data);
    const header = new Uint8Array(30);
    writeU32(header, 0, 0x04034b50);
    writeU16(header, 4, 20);
    writeU16(header, 6, 0x0800);
    writeU16(header, 8, 0);
    writeU16(header, 10, 0);
    writeU16(header, 12, 0x0021);
    writeU32(header, 14, crc);
    writeU32(header, 18, data.length);
    writeU32(header, 22, data.length);
    writeU16(header, 26, name.length);
    writeU16(header, 28, 0);
    entries.push({ name, data, crc, offset: localSize });
    localParts.push(header, name, data);
    localSize += header.length + name.length + data.length;
  }

  const centralParts: Uint8Array[] = [];
  let centralSize = 0;
  for (const entry of entries) {
    const header = new Uint8Array(46);
    writeU32(header, 0, 0x02014b50);
    writeU16(header, 4, 20);
    writeU16(header, 6, 20);
    writeU16(header, 8, 0x0800);
    writeU16(header, 10, 0);
    writeU16(header, 12, 0);
    writeU16(header, 14, 0x0021);
    writeU32(header, 16, entry.crc);
    writeU32(header, 20, entry.data.length);
    writeU32(header, 24, entry.data.length);
    writeU16(header, 28, entry.name.length);
    writeU16(header, 30, 0);
    writeU16(header, 32, 0);
    writeU16(header, 34, 0);
    writeU16(header, 36, 0);
    writeU32(header, 38, 0);
    writeU32(header, 42, entry.offset);
    centralParts.push(header, entry.name);
    centralSize += header.length + entry.name.length;
  }

  const end = new Uint8Array(22);
  writeU32(end, 0, 0x06054b50);
  writeU16(end, 4, 0);
  writeU16(end, 6, 0);
  writeU16(end, 8, entries.length);
  writeU16(end, 10, entries.length);
  writeU32(end, 12, centralSize);
  writeU32(end, 16, localSize);
  writeU16(end, 20, 0);

  return concatBytes([...localParts, ...centralParts, end]);
}

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

function escapeXml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) => XML_ESCAPES[character] ?? character,
  );
}

function cellSpec(cell: XlsxCell): XlsxCellSpec {
  if (typeof cell === "object" && cell !== null && !(cell instanceof Date)) {
    return cell;
  }
  return { value: cell };
}

function numberFormatId(
  format: XlsxCellSpec["format"],
  value: XlsxValue,
): number {
  switch (format) {
    case "date":
      return 14;
    case "datetime":
      return 22;
    case "text":
      return 49;
    case "general":
      return 0;
    default:
      return value instanceof Date ? 14 : 0;
  }
}

function isLocked(sheet: XlsxSheet, spec: XlsxCellSpec): boolean {
  return sheet.protect ? spec.locked !== false : true;
}

function dateSerial(value: Date): string {
  const serial = (value.getTime() - EXCEL_EPOCH_MS) / DAY_MS;
  if (!Number.isFinite(serial))
    throw new Error("XLSX cells cannot contain invalid dates.");
  return String(Math.round(serial * 1e10) / 1e10);
}

class SharedStrings {
  #indexes = new Map<string, number>();
  #values: string[] = [];

  add(value: string): void {
    if (this.#indexes.has(value)) return;
    this.#indexes.set(value, this.#values.length);
    this.#values.push(value);
  }

  index(value: string): number {
    const index = this.#indexes.get(value);
    if (index === undefined)
      throw new Error("Shared string was not registered.");
    return index;
  }

  toXml(): string {
    const items = this.#values
      .map(
        (value) => `<si><t xml:space="preserve">${escapeXml(value)}</t></si>`,
      )
      .join("");
    return `${XML_HEADER}<sst xmlns="${XML_NS}" count="${this.#values.length}" uniqueCount="${this.#values.length}">${items}</sst>`;
  }
}

/** Custom number formats get the first free ids after the built-in ones. */
const DATE_FORMAT_ID = 164;
const DATETIME_FORMAT_ID = 165;

class StyleRegistry {
  #styles: CellStyle[] = [{ locked: true, bold: false, numFmtId: 0 }];
  #indexes = new Map<string, number>([["1|0|0", 0]]);
  #options: XlsxOptions;

  constructor(options: XlsxOptions = {}) {
    this.#options = options;
  }

  /** The number format of a cell: the built-in one, or the workbook's own date and date-time patterns. */
  formatId(format: XlsxCellSpec["format"], value: XlsxValue): number {
    const id = numberFormatId(format, value);
    if (id === 14 && this.#options.dateFormat) return DATE_FORMAT_ID;
    if (id === 22 && this.#options.dateTimeFormat) return DATETIME_FORMAT_ID;
    return id;
  }

  #numFmtsXml(): string {
    const custom: string[] = [];
    if (this.#options.dateFormat)
      custom.push(
        `<numFmt numFmtId="${DATE_FORMAT_ID}" formatCode="${escapeXml(this.#options.dateFormat)}"/>`,
      );
    if (this.#options.dateTimeFormat)
      custom.push(
        `<numFmt numFmtId="${DATETIME_FORMAT_ID}" formatCode="${escapeXml(this.#options.dateTimeFormat)}"/>`,
      );
    return custom.length
      ? `<numFmts count="${custom.length}">${custom.join("")}</numFmts>`
      : "";
  }

  indexFor(locked: boolean, bold: boolean, numFmtId: number): number {
    const key = `${locked ? 1 : 0}|${bold ? 1 : 0}|${numFmtId}`;
    const existing = this.#indexes.get(key);
    if (existing !== undefined) return existing;
    const index = this.#styles.length;
    this.#styles.push({ locked, bold, numFmtId });
    this.#indexes.set(key, index);
    return index;
  }

  toXml(): string {
    const xfs = this.#styles
      .map((style) => {
        const attributes = [
          `numFmtId="${style.numFmtId}"`,
          `fontId="${style.bold ? 1 : 0}"`,
          'fillId="0"',
          'borderId="0"',
          'xfId="0"',
        ];
        if (style.bold) attributes.push('applyFont="1"');
        if (style.numFmtId !== 0) attributes.push('applyNumberFormat="1"');
        if (!style.locked) attributes.push('applyProtection="1"');
        const protection = style.locked ? "" : '<protection locked="0"/>';
        return protection
          ? `<xf ${attributes.join(" ")}>${protection}</xf>`
          : `<xf ${attributes.join(" ")}/>`;
      })
      .join("");
    return `${XML_HEADER}<styleSheet xmlns="${XML_NS}">${this.#numFmtsXml()}<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellStyleXfs><cellXfs count="${this.#styles.length}">${xfs}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }
}

function validateSheetName(name: string): void {
  if (name.length < 1 || name.length > 31)
    throw new Error("Sheet names must be 1 to 31 characters long.");
  if (/[\[\]:*?\/\\]/.test(name))
    throw new Error(`Sheet name contains an invalid character: ${name}`);
}

function contentTypesXml(sheetCount: number): string {
  const sheets = Array.from(
    { length: sheetCount },
    (_, index) =>
      `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
  ).join("");
  return `${XML_HEADER}<Types xmlns="${CONTENT_TYPES_NS}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>`;
}

function packageRelsXml(): string {
  return `${XML_HEADER}<Relationships xmlns="${PKG_REL_NS}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
}

function workbookXml(sheets: XlsxSheet[]): string {
  const entries = sheets
    .map((sheet, index) => {
      const state = sheet.hidden ? ' state="hidden"' : "";
      return `<sheet name="${escapeXml(sheet.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"${state}/>`;
    })
    .join("");
  return `${XML_HEADER}<workbook xmlns="${XML_NS}" xmlns:r="${REL_NS}"><sheets>${entries}</sheets></workbook>`;
}

function workbookRelsXml(sheetCount: number): string {
  const relationships = Array.from(
    { length: sheetCount },
    (_, index) =>
      `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`,
  );
  relationships.push(
    `<Relationship Id="rId${sheetCount + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
    `<Relationship Id="rId${sheetCount + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>`,
  );
  return `${XML_HEADER}<Relationships xmlns="${PKG_REL_NS}">${relationships.join("")}</Relationships>`;
}

function cellXml(
  reference: string,
  spec: XlsxCellSpec,
  styleIndex: number,
  sharedStrings: SharedStrings,
): string | null {
  const style = styleIndex > 0 ? ` s="${styleIndex}"` : "";
  const value = spec.value;
  if (value === null) {
    return styleIndex > 0 || spec.list ? `<c r="${reference}"${style}/>` : null;
  }
  if (typeof value === "string")
    return `<c r="${reference}"${style} t="s"><v>${sharedStrings.index(value)}</v></c>`;
  if (typeof value === "number") {
    if (!Number.isFinite(value))
      throw new Error("XLSX cells cannot contain non-finite numbers.");
    return `<c r="${reference}"${style}><v>${value}</v></c>`;
  }
  if (typeof value === "boolean")
    return `<c r="${reference}"${style} t="b"><v>${value ? 1 : 0}</v></c>`;
  return `<c r="${reference}"${style}><v>${dateSerial(value)}</v></c>`;
}

function validationXml(
  reference: string,
  list: XlsxList,
  listError: string | undefined,
): string {
  let formula: string;
  if (Array.isArray(list)) {
    const joined = list.join(",");
    if (joined.length > 255)
      throw new Error(
        "Inline list is longer than 255 characters; use a range instead.",
      );
    formula = `"${joined.replace(/"/g, '""')}"`;
  } else {
    formula = `'${list.sheet.replace(/'/g, "''")}'!${list.range}`;
  }
  const attributes = [
    'type="list"',
    'allowBlank="1"',
    'showErrorMessage="1"',
    `sqref="${reference}"`,
  ];
  if (listError) {
    attributes.push(`error="${escapeXml(listError)}"`);
    attributes.push('errorTitle="Invalid value"');
  }
  return `<dataValidation ${attributes.join(" ")}><formula1>${escapeXml(formula)}</formula1></dataValidation>`;
}

function sheetXml(
  sheet: XlsxSheet,
  sharedStrings: SharedStrings,
  styles: StyleRegistry,
): string {
  const rows: string[] = [];
  const validations: string[] = [];

  sheet.rows.forEach((row, rowIndex) => {
    const cells: string[] = [];
    row.forEach((cell, columnIndex) => {
      const spec = cellSpec(cell);
      const styleIndex = styles.indexFor(
        isLocked(sheet, spec),
        spec.bold === true,
        styles.formatId(spec.format, spec.value),
      );
      const reference = `${columnName(columnIndex)}${rowIndex + 1}`;
      const xml = cellXml(reference, spec, styleIndex, sharedStrings);
      if (xml) cells.push(xml);
      if (spec.list)
        validations.push(validationXml(reference, spec.list, spec.listError));
    });
    if (cells.length > 0)
      rows.push(`<row r="${rowIndex + 1}">${cells.join("")}</row>`);
  });

  const freezeRows = sheet.freezeRows ?? 0;
  const freeze = freezeRows > 0 ? Math.floor(freezeRows) : 0;
  const views = freeze
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freeze}" topLeftCell="A${freeze + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
  const columnWidths = sheet.columnWidths ?? [];
  const cols =
    columnWidths.length > 0
      ? `<cols>${columnWidths
          .map(
            (width, index) =>
              `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`,
          )
          .join("")}</cols>`
      : "";
  const protection = sheet.protect
    ? '<sheetProtection sheet="1" objects="1" scenarios="1"/>'
    : "";
  const dataValidations =
    validations.length > 0
      ? `<dataValidations count="${validations.length}">${validations.join("")}</dataValidations>`
      : "";

  return `${XML_HEADER}<worksheet xmlns="${XML_NS}" xmlns:r="${REL_NS}">${views}${cols}<sheetData>${rows.join("")}</sheetData>${protection}${dataValidations}</worksheet>`;
}

function collect(
  sheets: XlsxSheet[],
  sharedStrings: SharedStrings,
  styles: StyleRegistry,
): void {
  for (const sheet of sheets) {
    for (const row of sheet.rows) {
      for (const cell of row) {
        const spec = cellSpec(cell);
        if (typeof spec.value === "string") sharedStrings.add(spec.value);
        styles.indexFor(
          isLocked(sheet, spec),
          spec.bold === true,
          styles.formatId(spec.format, spec.value),
        );
      }
    }
  }
}

/** Options of the whole workbook. */
export interface XlsxOptions {
  /** Pattern of the `date` cells (e.g. `dd/mm/yyyy`); default the built-in short date, which readers show US-style. */
  dateFormat?: string;
  /** Pattern of the `datetime` cells (e.g. `dd/mm/yyyy hh:mm`). */
  dateTimeFormat?: string;
}

/** Builds a minimal XLSX workbook and returns its bytes. */
export function writeXlsx(
  sheets: XlsxSheet[],
  options: XlsxOptions = {},
): Uint8Array {
  if (sheets.length === 0)
    throw new Error("A workbook needs at least one sheet.");

  const names = new Set<string>();
  for (const sheet of sheets) {
    validateSheetName(sheet.name);
    const key = sheet.name.toLowerCase();
    if (names.has(key)) throw new Error(`Duplicate sheet name: ${sheet.name}`);
    names.add(key);
  }
  if (sheets.every((sheet) => sheet.hidden))
    throw new Error("At least one sheet must stay visible.");

  const sharedStrings = new SharedStrings();
  const styles = new StyleRegistry(options);
  collect(sheets, sharedStrings, styles);

  const files: ZipFile[] = [
    {
      name: "[Content_Types].xml",
      data: encode(contentTypesXml(sheets.length)),
    },
    { name: "_rels/.rels", data: encode(packageRelsXml()) },
    { name: "xl/workbook.xml", data: encode(workbookXml(sheets)) },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: encode(workbookRelsXml(sheets.length)),
    },
    { name: "xl/styles.xml", data: encode(styles.toXml()) },
    { name: "xl/sharedStrings.xml", data: encode(sharedStrings.toXml()) },
  ];

  sheets.forEach((sheet, index) => {
    files.push({
      name: `xl/worksheets/sheet${index + 1}.xml`,
      data: encode(sheetXml(sheet, sharedStrings, styles)),
    });
  });

  return zip(files);
}
