// Unit tests of the composite columns of nlc-data-table (no DOM): `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  expandColumns,
  type DataTableColumn,
} from "../../src/components/data-table/data-table-model.ts";

test("a composite column is display only; its parts follow it as hidden, sortable columns", () => {
  const columns: DataTableColumn[] = [
    {
      key: "number:view",
      label: "Quote",
      render: () => "code + customer",
      parts: [
        { key: "number", label: "Number" },
        { key: "buyer_company.name", label: "Customer", hidden: false },
      ],
    },
    { key: "total", label: "Total", type: "currency" },
  ];
  const out = expandColumns(columns);
  assert.deepEqual(
    out.map((c) => [c.key, c.sortable, c.hidden, c.partOf]),
    [
      ["number:view", false, undefined, undefined],
      ["number", undefined, true, "number:view"],
      ["buyer_company.name", undefined, false, "number:view"],
      ["total", undefined, undefined, undefined],
    ],
  );
  assert.equal("parts" in out[0]!, false);
});

test("columns without parts are given back as they are", () => {
  const columns: DataTableColumn[] = [{ key: "a", label: "A" }];
  assert.equal(expandColumns(columns)[0], columns[0]);
});

test("a part repeating a column key is left out", () => {
  const out = expandColumns([
    {
      key: "a",
      label: "A",
      parts: [
        { key: "a", label: "A" },
        { key: "b", label: "B" },
      ],
    },
    { key: "b", label: "B" },
  ]);
  assert.deepEqual(
    out.map((c) => c.key),
    ["a", "b"],
  );
});
