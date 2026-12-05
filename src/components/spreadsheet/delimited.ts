/**
 * Delimited text OpenCalc 0.0.1 cannot open as it is: its public `open()` reads every `.csv` with a
 * comma, so a file separated by `;` or `|` (the usual Italian export) lands in one column, and a Latin-1 file loses
 * its accents. `delimitedSheet` reads such a file (encoding, separator from the first line, RFC 4180 quotes) into one
 * sheet of text cells, which the component opens as an XLSX: values stay exactly as written (`3,60`), so a version
 * saved back to CSV keeps them. Comma and tab files that are valid UTF-8 are left to OpenCalc. Pure; tested in
 * `test/unit/delimited.test.ts`.
 */

/** The most rows read from one file. */
export const MAX_DELIMITED_ROWS = 100_000;

/** The text of a delimited file: UTF-8 (BOM removed), or Latin-1 when the bytes are not valid UTF-8. */
export function decodeDelimited(bytes: Uint8Array): {
  text: string;
  utf8: boolean;
} {
  try {
    return {
      text: new TextDecoder("utf-8", { fatal: true })
        .decode(bytes)
        .replace(/^﻿/, ""),
      utf8: true,
    };
  } catch {
    return { text: new TextDecoder("latin1").decode(bytes), utf8: false };
  }
}

/** The most frequent of `;`, `,`, tab and `|` in the first line; a comma when none. */
export function sniffDelimiter(text: string): string {
  const line = text.split(/\r?\n/, 1)[0] ?? "";
  const counts = [";", ",", "\t", "|"]
    .map((d) => [d, line.split(d).length - 1] as const)
    .sort((a, b) => b[1] - a[1]);
  return counts[0]![1] > 0 ? counts[0]![0] : ",";
}

/** The rows of delimited text (quotes as RFC 4180; an empty last line is dropped). */
export function parseDelimited(
  text: string,
  delimiter: string,
  maxRows = MAX_DELIMITED_ROWS,
): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index]!;
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (char === '"') quoted = false;
      else cell += char;
      continue;
    }
    if (char === '"' && cell === "") quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index++;
      row.push(cell);
      rows.push(row);
      if (rows.length >= maxRows) return rows;
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/**
 * The rows of a `.csv`/`.tsv`/`.txt` OpenCalc would misread (a separator other than comma and tab, or Latin-1 text);
 * `undefined` when OpenCalc opens it well, or for other names.
 */
export function delimitedSheet(
  bytes: Uint8Array,
  name: string,
): string[][] | undefined {
  const extension = name.toLowerCase().split(".").pop();
  if (extension !== "csv" && extension !== "tsv" && extension !== "txt")
    return undefined;
  const { text, utf8 } = decodeDelimited(bytes);
  const delimiter = extension === "tsv" ? "\t" : sniffDelimiter(text);
  if (utf8 && (delimiter === "," || delimiter === "\t") && extension !== "txt")
    return undefined;
  return parseDelimited(text, delimiter);
}
