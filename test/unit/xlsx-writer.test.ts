// Unit tests of the minimal XLSX writer, loaded back with exceljs: `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import {
  columnName,
  crc32,
  writeXlsx,
} from "../../src/components/spreadsheet/xlsx-writer.ts";

async function load(bytes: Uint8Array) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.from(bytes));
  return workbook;
}

test("crc32 matches the IEEE check value and column names carry over", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  assert.equal(columnName(0), "A");
  assert.equal(columnName(25), "Z");
  assert.equal(columnName(26), "AA");
  assert.equal(columnName(701), "ZZ");
  assert.equal(columnName(702), "AAA");
});

test("string, number, boolean and date values round-trip", async () => {
  const date = new Date(Date.UTC(2024, 0, 15));
  const bytes = writeXlsx([
    {
      name: "Values",
      rows: [[`A & < > " '`, 42, true, date]],
    },
  ]);
  const workbook = await load(bytes);
  const sheet = workbook.getWorksheet("Values")!;
  assert.equal(sheet.getCell("A1").value, `A & < > " '`);
  assert.equal(sheet.getCell("B1").value, 42);
  assert.equal(sheet.getCell("C1").value, true);
  const value = sheet.getCell("D1").value;
  assert.ok(value instanceof Date);
  assert.equal(value.toISOString().slice(0, 10), "2024-01-15");
});

test("sheet protection keeps locked cells locked and unlocks the others", async () => {
  const bytes = writeXlsx([
    {
      name: "Protected",
      protect: true,
      rows: [[{ value: "locked" }, { value: "open", locked: false }]],
    },
  ]);
  const workbook = await load(bytes);
  const sheet = workbook.getWorksheet("Protected")!;
  assert.equal(sheet.sheetProtection?.sheet, true);
  assert.notEqual(sheet.getCell("A1").protection?.locked, false);
  assert.equal(sheet.getCell("B1").protection?.locked, false);
});

test("bold cells use the second font", async () => {
  const bytes = writeXlsx([
    {
      name: "Bold",
      rows: [[{ value: "strong", bold: true }]],
    },
  ]);
  const workbook = await load(bytes);
  const sheet = workbook.getWorksheet("Bold")!;
  assert.equal(sheet.getCell("A1").font?.bold, true);
});

test("inline and range list validations are written", async () => {
  const bytes = writeXlsx([
    {
      name: "Form",
      rows: [
        [{ value: "pick", list: ["one", "two"] }],
        [
          {
            value: "",
            list: { sheet: "Lists", range: "$A$1:$A$2" },
            listError: "Pick a value",
          },
        ],
      ],
    },
    {
      name: "Lists",
      hidden: true,
      rows: [["alpha"], ["beta"]],
    },
  ]);
  const workbook = await load(bytes);
  const form = workbook.getWorksheet("Form")!;
  const inline = form.getCell("A1").dataValidation;
  assert.equal(inline.type, "list");
  assert.equal(inline.formulae?.[0], '"one,two"');
  assert.equal(inline.showErrorMessage, true);
  const ranged = form.getCell("A2").dataValidation;
  assert.equal(ranged.type, "list");
  assert.equal(ranged.formulae?.[0], "'Lists'!$A$1:$A$2");
  assert.equal(ranged.error, "Pick a value");
  assert.equal(workbook.getWorksheet("Lists")!.state, "hidden");
});

test("frozen rows and column widths are preserved", async () => {
  const bytes = writeXlsx([
    {
      name: "Grid",
      freezeRows: 1,
      columnWidths: [18],
      rows: [["header"], ["value"]],
    },
  ]);
  const workbook = await load(bytes);
  const sheet = workbook.getWorksheet("Grid")!;
  assert.equal(sheet.views[0]?.state, "frozen");
  assert.equal(sheet.views[0]?.ySplit, 1);
  assert.equal(sheet.getColumn(1).width, 18);
});

test("invalid workbooks are rejected", () => {
  assert.throws(() => writeXlsx([]), /at least one/i);
  assert.throws(
    () =>
      writeXlsx([
        { name: "Same", rows: [] },
        { name: "same", rows: [] },
      ]),
    /duplicate/i,
  );
  assert.throws(() => writeXlsx([{ name: "bad/name", rows: [] }]), /name/i);
  assert.throws(
    () => writeXlsx([{ name: "Hidden", hidden: true, rows: [] }]),
    /visible/i,
  );
  assert.throws(
    () =>
      writeXlsx([
        {
          name: "List",
          rows: [[{ value: null, list: ["x".repeat(256)] }]],
        },
      ]),
    /255|range/i,
  );
});

test("custom date formats replace the US-style built-in short date", async () => {
  const bytes = writeXlsx(
    [
      {
        name: "Dates",
        rows: [
          [
            new Date(Date.UTC(2026, 8, 1)),
            {
              value: new Date(Date.UTC(2026, 8, 1, 14, 30)),
              format: "datetime",
            },
          ],
        ],
      },
    ],
    { dateFormat: "dd/mm/yyyy", dateTimeFormat: "dd/mm/yyyy hh:mm" },
  );
  const sheet = (await load(bytes)).getWorksheet("Dates")!;
  assert.equal(sheet.getCell("A1").numFmt, "dd/mm/yyyy");
  assert.equal(sheet.getCell("B1").numFmt, "dd/mm/yyyy hh:mm");
});

test("a protected sheet keeps only the cells marked locked: false editable", async () => {
  const bytes = writeXlsx([
    {
      name: "Form",
      protect: true,
      rows: [["Label", { value: "x", locked: false }, { value: "y" }]],
    },
  ]);
  const sheet = (await load(bytes)).getWorksheet("Form")!;
  assert.notEqual(sheet.getCell("A1").protection?.locked, false);
  assert.equal(sheet.getCell("B1").protection?.locked, false);
  assert.notEqual(sheet.getCell("C1").protection?.locked, false);
});
