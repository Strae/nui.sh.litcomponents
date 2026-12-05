// Minimal value-only XLSX reader for browsers and Node 24.
export type XlsxReadValue = string | number | boolean | null;
export interface XlsxReadSheet {
  name: string;
  /** rows[r][c], 0-based (A1 is rows[0][0]); missing cells are null; trailing empty cells/rows may be absent. */
  rows: XlsxReadValue[][];
}
export interface XlsxReadOptions {
  maxRows?: number;
  maxCols?: number;
}

interface ZipEntry {
  method: number;
  compressedSize: number;
  size: number;
  offset: number;
}

function invalid(): never {
  throw new Error("Not an xlsx file");
}

function zipEntries(bytes: Uint8Array): Map<string, ZipEntry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (
      view.getUint32(i, true) === 0x06054b50 &&
      i + 22 + view.getUint16(i + 20, true) === bytes.length
    ) {
      end = i;
      break;
    }
  }
  if (end < 0) invalid();
  const count = view.getUint16(end + 10, true);
  if (
    view.getUint16(end + 4, true) !== 0 ||
    view.getUint16(end + 6, true) !== 0 ||
    view.getUint16(end + 8, true) !== count
  )
    invalid();
  let position = view.getUint32(end + 16, true);
  const centralEnd = position + view.getUint32(end + 12, true);
  if (centralEnd !== end) invalid();
  const entries = new Map<string, ZipEntry>();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for (let i = 0; i < count; i++) {
    if (
      position + 46 > centralEnd ||
      view.getUint32(position, true) !== 0x02014b50
    )
      invalid();
    const method = view.getUint16(position + 10, true);
    const nameLength = view.getUint16(position + 28, true);
    const next =
      position +
      46 +
      nameLength +
      view.getUint16(position + 30, true) +
      view.getUint16(position + 32, true);
    if (
      next > centralEnd ||
      (method !== 0 && method !== 8) ||
      (view.getUint16(position + 8, true) & 1) !== 0 ||
      view.getUint16(position + 34, true) !== 0
    )
      invalid();
    const entry: ZipEntry = {
      method,
      compressedSize: view.getUint32(position + 20, true),
      size: view.getUint32(position + 24, true),
      offset: view.getUint32(position + 42, true),
    };
    const local = entry.offset;
    if (
      local + 30 > view.getUint32(end + 16, true) ||
      view.getUint32(local, true) !== 0x04034b50
    )
      invalid();
    const start =
      local +
      30 +
      view.getUint16(local + 26, true) +
      view.getUint16(local + 28, true);
    if (start + entry.compressedSize > view.getUint32(end + 16, true))
      invalid();
    entry.offset = start;
    const name = decoder.decode(
      bytes.subarray(position + 46, position + 46 + nameLength),
    );
    if (entries.has(name)) invalid();
    entries.set(name, entry);
    position = next;
  }
  if (position !== centralEnd) invalid();
  return entries;
}

function decodeXml(value: string): string {
  const entities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
  };
  return value.replace(
    /&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,
    (entity, key: string) => {
      if (!key.startsWith("#")) return entities[key] ?? entity;
      const code =
        key[1]?.toLowerCase() === "x"
          ? parseInt(key.slice(2), 16)
          : Number(key.slice(1));
      return code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
        ? String.fromCodePoint(code)
        : "\ufffd";
    },
  );
}

function attributes(tag: string): Record<string, string> {
  const result: Record<string, string> = Object.create(null);
  for (const match of tag.matchAll(/([\w:.-]+)\s*=\s*(["'])([\s\S]*?)\2/g))
    result[match[1]!] = decodeXml(match[3]!);
  return result;
}

function textRuns(xml: string): string {
  const withoutPhonetics = xml.replace(
    /<rPh\b[^>]*(?:\/>|>[\s\S]*?<\/rPh\s*>)/g,
    "",
  );
  return Array.from(
    withoutPhonetics.matchAll(/<t\b[^>]*(?:\/>|>([\s\S]*?)<\/t\s*>)/g),
    (match) => decodeXml(match[1] ?? ""),
  ).join("");
}

// Check the workbook's structure without requiring a browser XML parser.
function checkWorkbook(xml: string): void {
  const content = xml.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->/g, "").trim();
  const stack: string[] = [];
  let cursor = 0;
  let roots = 0;
  for (const match of content.matchAll(
    /<\/?([\w:.-]+)\b(?:[^<>"']|"[^"]*"|'[^']*')*>/g,
  )) {
    const between = content.slice(cursor, match.index);
    if (between.includes("<") || (stack.length === 0 && between.trim()))
      invalid();
    const tag = match[0];
    const name = match[1]!;
    if (tag.startsWith("</")) {
      if (stack.pop() !== name) invalid();
    } else {
      if (stack.length === 0 && (++roots !== 1 || name !== "workbook"))
        invalid();
      if (!tag.endsWith("/>")) stack.push(name);
    }
    cursor = match.index + tag.length;
  }
  if (roots !== 1 || stack.length || content.slice(cursor).trim()) invalid();
}

function sheetRows(
  xml: string,
  strings: string[],
  maxRows: number,
  maxCols: number,
): XlsxReadValue[][] {
  const rows: XlsxReadValue[][] = [];
  for (const cell of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c\s*>)/g)) {
    const attrs = attributes(cell[1]!);
    const reference = /^([A-Z]+)([1-9]\d*)$/i.exec(attrs.r ?? "");
    if (!reference) continue;
    const rowIndex = Number(reference[2]) - 1;
    let column = 0;
    for (const letter of reference[1]!.toUpperCase())
      column = column * 26 + letter.charCodeAt(0) - 64;
    column--;
    if (rowIndex >= maxRows || column >= maxCols) continue;
    const body = cell[2] ?? "";
    const raw = /<v\b[^>]*>([\s\S]*?)<\/v\s*>/.exec(body)?.[1];
    const value = raw === undefined ? undefined : decodeXml(raw);
    let result: XlsxReadValue = null;
    if (attrs.t === "inlineStr" && cell[2] !== undefined)
      result = textRuns(body);
    else if (value !== undefined) {
      switch (attrs.t) {
        case "s": {
          const index = Number(value);
          result =
            value.trim() && Number.isInteger(index)
              ? (strings[index] ?? null)
              : null;
          break;
        }
        case "str":
          result = value;
          break;
        case "b":
          result =
            value.trim() === "1" ? true : value.trim() === "0" ? false : null;
          break;
        case "e":
          break;
        case undefined:
        case "n":
          result =
            value.trim() && !Number.isNaN(Number(value)) ? Number(value) : null;
          break;
      }
    }
    while (rows.length <= rowIndex) rows.push([]);
    const row = rows[rowIndex]!;
    while (row.length <= column) row.push(null);
    row[column] = result;
  }
  return rows;
}

function limit(value: number | undefined, fallback: number): number {
  return value === undefined || !Number.isFinite(value)
    ? fallback
    : Math.max(0, Math.floor(value));
}

/** Reads sheet values (including hidden sheets); styles and date formats are ignored. */
export async function readXlsx(
  bytes: Uint8Array,
  options: XlsxReadOptions = {},
): Promise<XlsxReadSheet[]> {
  try {
    const entries = zipEntries(bytes);
    async function text(name: string): Promise<string> {
      const entry = entries.get(name);
      if (!entry) invalid();
      let data: Uint8Array = bytes.subarray(
        entry.offset,
        entry.offset + entry.compressedSize,
      );
      if (entry.method === 8) {
        // Copy to an ArrayBuffer-backed array, also accepting Uint8Array views.
        const stream = new Blob([new Uint8Array(data)])
          .stream()
          .pipeThrough(new DecompressionStream("deflate-raw"));
        data = new Uint8Array(await new Response(stream).arrayBuffer());
      }
      if (data.length !== entry.size) invalid();
      return new TextDecoder("utf-8", { fatal: true }).decode(data);
    }
    const workbook = await text("xl/workbook.xml");
    checkWorkbook(workbook);
    const relations = new Map<string, string>();
    if (entries.has("xl/_rels/workbook.xml.rels")) {
      for (const match of (await text("xl/_rels/workbook.xml.rels")).matchAll(
        /<Relationship\b[^>]*\/?\s*>/g,
      )) {
        const attrs = attributes(match[0]);
        if (attrs.Id && attrs.Target && attrs.TargetMode !== "External") {
          const parts: string[] = [];
          for (const part of (attrs.Target.startsWith("/")
            ? attrs.Target.slice(1)
            : `xl/${attrs.Target}`
          ).split("/")) {
            if (part === "..") parts.pop();
            else if (part && part !== ".") parts.push(part);
          }
          relations.set(attrs.Id, parts.join("/"));
        }
      }
    }
    const strings = entries.has("xl/sharedStrings.xml")
      ? Array.from(
          (await text("xl/sharedStrings.xml")).matchAll(
            /<si\b[^>]*(?:\/>|>([\s\S]*?)<\/si\s*>)/g,
          ),
          (match) => textRuns(match[1] ?? ""),
        )
      : [];
    const sheets: XlsxReadSheet[] = [];
    for (const match of workbook.matchAll(/<sheet\b[^>]*\/?\s*>/g)) {
      const attrs = attributes(match[0]);
      const target = relations.get(attrs["r:id"] ?? "");
      if (attrs.name === undefined || !target) invalid();
      sheets.push({
        name: attrs.name,
        rows: sheetRows(
          await text(target),
          strings,
          limit(options.maxRows, 5000),
          limit(options.maxCols, 200),
        ),
      });
    }
    if (sheets.length === 0) invalid();
    return sheets;
  } catch {
    throw new Error("Not an xlsx file");
  }
}
