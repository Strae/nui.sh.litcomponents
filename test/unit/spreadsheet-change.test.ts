// The `nlc-spreadsheet-change` detail built from OpenCalc's `cellsChanged`: `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spreadsheetChange } from "../../src/components/spreadsheet/spreadsheet-change.ts";

test("a single-cell change gives its row, column, sheet and value", () => {
  const range = { r0: 3, c0: 1, r1: 3, c1: 1 };
  assert.deepEqual(
    spreadsheetChange({ sheet: 0, range, value: "Inviato", source: "user" }),
    {
      sheet: 0,
      row: 3,
      col: 1,
      range,
      value: "Inviato",
    },
  );
});

test("a range keeps its first cell; the sheet defaults to the first", () => {
  const range = { r0: 2, c0: 0, r1: 5, c1: 2 };
  assert.deepEqual(spreadsheetChange({ range }), {
    sheet: 0,
    row: 2,
    col: 0,
    range,
    value: undefined,
  });
});

test("an event without a usable range is dropped", () => {
  assert.equal(spreadsheetChange({ value: 1 }), undefined);
  assert.equal(
    spreadsheetChange({ range: { r0: Number.NaN, c0: 0, r1: 0, c1: 0 } }),
    undefined,
  );
});
