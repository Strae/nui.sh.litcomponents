// Unit tests of the TanStack Table engine of nlc-data-table (no DOM): `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DataTableEngine } from "../../src/components/data-table/data-table-engine.ts";
import type {
  DataTableColumn,
  DataTableAggregate,
} from "../../src/components/data-table/data-table-model.ts";

interface Doc {
  id: string;
  city: string;
  date: string;
  total: number;
}
const rows: Doc[] = [
  { id: "a", city: "Roma", date: "2026-10-03", total: 10 },
  { id: "b", city: "Milano", date: "2026-11-20", total: 5 },
  { id: "c", city: "Roma", date: "2026-10-28", total: 7 },
  { id: "d", city: "", date: "2026-11-01", total: 1 },
];
const columns: DataTableColumn<Doc>[] = [
  { key: "id", label: "Id" },
  { key: "city", label: "City" },
  { key: "date", label: "Date", type: "date" },
  { key: "total", label: "Total", type: "number" },
];

function engine(
  patch: Partial<Parameters<DataTableEngine<Doc>["sync"]>[0]> = {},
) {
  const selections: string[][] = [];
  const e = new DataTableEngine<Doc>((keys) => selections.push(keys));
  const input = {
    columns,
    groups: [] as Parameters<DataTableEngine<Doc>["sync"]>[0]["groups"],
    order: columns.map((c) => c.key),
    hidden: [] as string[],
    pins: {},
    aggregates: { total: "sum" } as Record<string, DataTableAggregate>,
    rows,
    page: 1,
    limit: 20,
    total: rows.length,
    rowKey: "id",
    selected: [] as string[],
    ...patch,
  };
  e.sync(input);
  return { e, selections, input };
}

test("visible columns follow the order, hide hidden ones and put pinned ones at the edges", () => {
  const { e } = engine({
    order: ["total", "city", "id", "date"],
    hidden: ["date"],
    pins: { id: "start", total: "end" },
  });
  assert.deepEqual(
    e.visible().map((c) => c.key),
    ["id", "city", "total"],
  );
});

test("sort direction is read from the controlled sort state", () => {
  const { e } = engine({ sortBy: "total", sortDir: "desc" });
  assert.equal(e.sortOf("total"), "desc");
  assert.equal(e.sortOf("city"), "");
});

test("groups by value, ordered by key, empty values last, with aggregates per group", () => {
  const city = columns[1]!;
  const { e } = engine({
    groups: [{ column: city, grouping: { key: "city" } }],
  });
  const groups = e.groups(() => "asc");
  assert.deepEqual(
    groups.map((g) => [g.key, g.rows.map((r) => r.id)]),
    [
      ["Milano", ["b"]],
      ["Roma", ["a", "c"]],
      ["", ["d"]],
    ],
  );
  assert.equal(e.aggregate("total", groups[1]!.records), 17);
  assert.deepEqual(
    e.groups(() => "desc").map((g) => g.key),
    ["Roma", "Milano", ""],
  );
});

test("dates group by bucket (month by default)", () => {
  const date = columns[2]!;
  const { e } = engine({
    groups: [{ column: date, grouping: { key: "date" } }],
  });
  assert.deepEqual(
    e.groups().map((g) => [g.key, g.rows.length]),
    [
      ["2026-10", 2],
      ["2026-11", 2],
    ],
  );
  const q = engine({
    groups: [{ column: date, grouping: { key: "date", granularity: "year" } }],
  }).e;
  assert.deepEqual(
    q.groups().map((g) => g.key),
    ["2026"],
  );
});

test("groups by several levels: month, then city, each level ordered, with path keys and leaf rows", () => {
  const { e } = engine({
    groups: [
      { column: columns[2]!, grouping: { key: "date", granularity: "month" } },
      { column: columns[1]!, grouping: { key: "city" } },
    ],
  });
  const groups = e.groups((level) => (level === 0 ? "desc" : "asc"));
  assert.deepEqual(
    groups.map((g) => [
      g.key,
      g.level,
      g.rows.map((r) => r.id),
      g.children.map((c) => [c.path, c.level, c.rows.map((r) => r.id)]),
    ]),
    [
      [
        "2026-11",
        0,
        ["b", "d"],
        [
          ["2026-11\u001fMilano", 1, ["b"]],
          ["2026-11\u001f", 1, ["d"]],
        ],
      ],
      ["2026-10", 0, ["a", "c"], [["2026-10\u001fRoma", 1, ["a", "c"]]]],
    ],
  );
  assert.equal(e.aggregate("total", groups[1]!.records), 17);
  assert.equal(e.aggregate("total", groups[0]!.children[0]!.records), 5);
});

test("changing the field of a level on the same rows regroups them (no stale cached values)", () => {
  const { e, input } = engine({
    groups: [{ column: columns[1]!, grouping: { key: "city" } }],
  });
  assert.deepEqual(
    e.groups().map((g) => g.key),
    ["Milano", "Roma", ""],
  );
  e.sync({
    ...input,
    groups: [{ column: columns[2]!, grouping: { key: "date" } }],
  });
  assert.deepEqual(
    e.groups().map((g) => g.key),
    ["2026-10", "2026-11"],
  );
});

test("related records group by their id, not by [object Object]", () => {
  type Rel = {
    id: string;
    seller: { id: string; name: string } | null;
    total: number;
  };
  const data: Rel[] = [
    { id: "1", seller: { id: "s1", name: "Jim" }, total: 1 },
    { id: "2", seller: { id: "s2", name: "Dwight" }, total: 2 },
    { id: "3", seller: { id: "s1", name: "Jim" }, total: 3 },
    { id: "4", seller: null, total: 4 },
  ];
  const seller: DataTableColumn<Rel> = { key: "seller", label: "Seller" };
  const e = new DataTableEngine<Rel>(() => {});
  e.sync({
    columns: [seller],
    groups: [{ column: seller, grouping: { key: "seller" } }],
    order: ["seller"],
    hidden: [],
    pins: {},
    aggregates: {},
    rows: data,
    page: 1,
    limit: 20,
    total: data.length,
    rowKey: "id",
    selected: [],
  });
  assert.deepEqual(
    e.groups().map((g) => [g.key, g.rows.map((r) => r.id)]),
    [
      ["s1", ["1", "3"]],
      ["s2", ["2"]],
      ["", ["4"]],
    ],
  );
  assert.deepEqual(e.groups()[0]!.value, { id: "s1", name: "Jim" });
});

test("page aggregates use the kind chosen by the view; none gives nothing", () => {
  const { e } = engine({ aggregates: { total: "max", city: "distinct" } });
  assert.equal(e.aggregate("total", e.rows()), 10);
  assert.equal(e.aggregate("city", e.rows()), 2);
  assert.equal(e.aggregate("id", e.rows()), undefined);
});

test("selection: toggles, Shift ranges and the page checkbox keep other pages' keys", () => {
  const { e, selections, input } = engine({ selected: ["z"] });
  e.toggle("a", true);
  assert.deepEqual(selections.at(-1)?.sort(), ["a", "z"]);
  e.sync({ ...input, selected: ["a", "z"] });
  e.toggle("c", true, { shiftKey: true });
  assert.deepEqual(selections.at(-1)?.sort(), ["a", "b", "c", "z"]);
  e.sync({ ...input, selected: ["a", "b", "c", "z"] });
  assert.deepEqual(e.pageSelection(), { all: false, some: true });
  e.togglePage(true);
  assert.deepEqual(selections.at(-1)?.sort(), ["a", "b", "c", "d", "z"]);
  e.togglePage(false);
  assert.deepEqual(selections.at(-1), ["z"]);
});

test("grouped tables select records, not group rows", () => {
  const { e, selections } = engine({
    groups: [{ column: columns[1]!, grouping: { key: "city" } }],
  });
  e.togglePage(true);
  assert.deepEqual(selections.at(-1)?.sort(), ["a", "b", "c", "d"]);
});

test("pages: count and the range of the current page", () => {
  const { e } = engine({ page: 2, limit: 3, total: 7 });
  assert.deepEqual(e.pages(), { count: 3, from: 4, to: 6 });
  assert.deepEqual(engine({ total: 0, rows: [] }).e.pages(), {
    count: 1,
    from: 0,
    to: 0,
  });
});

test("grouped rows: tint level capped at the third, one bar per containing level, stripes restart per group", async () => {
  const { groupRowMarks, GROUP_TINT_LEVELS } =
    await import("../../src/components/data-table/data-table-model.ts");
  assert.equal(GROUP_TINT_LEVELS, 3);
  assert.deepEqual(groupRowMarks(0), { depth: 0, bars: 1, stripe: false });
  assert.deepEqual(groupRowMarks(1, 1), { depth: 1, bars: 2, stripe: true });
  assert.deepEqual(groupRowMarks(2, 2), { depth: 2, bars: 3, stripe: false });
  assert.equal(groupRowMarks(5).depth, 2, "deeper levels share the last tint");
  // the index counts from the first row of each group: every group starts unstriped
  assert.deepEqual(
    [0, 1, 2, 0, 1].map((i) => groupRowMarks(0, i).stripe),
    [false, true, false, false, true],
  );
});
