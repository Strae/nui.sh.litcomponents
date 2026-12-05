// Unit tests of the model of nlc-token-picker, the one drill-down selector of values (no DOM): `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  childrenOf,
  deepSearch,
  isLeaf,
  knownPath,
  newTokenSegment,
  nodeOf,
  pickerOptions,
  type NlcTokenNode,
} from "../../src/components/token-picker/picker-model.ts";

const company = (): NlcTokenNode[] => [
  {
    key: "name",
    kind: "field",
    label: "Ragione sociale",
    value: "text",
    preview: "Acme S.r.l.",
  },
  {
    key: "vatNumber",
    kind: "field",
    label: "Partita IVA",
    value: "text",
    preview: "IT01234567890",
  },
];
const tree: NlcTokenNode[] = [
  {
    key: "quote",
    kind: "root",
    label: "Documento",
    children: () => [
      { key: "number", kind: "field", label: "Numero", value: "text" },
      {
        key: "buyer_company",
        kind: "entity",
        label: "Cliente",
        value: "record",
        children: company,
      },
      {
        key: "seller_company",
        kind: "entity",
        label: "Venditore",
        value: "record",
        children: company,
      },
      { key: "extra", kind: "field", unknownShape: true },
    ],
  },
  { key: "today", kind: "system", label: "Oggi", value: "date" },
];

test("levels, nodes and leaves", () => {
  assert.deepEqual(
    childrenOf(tree, ["quote"])?.map((n) => n.key),
    ["number", "buyer_company", "seller_company", "extra"],
  );
  assert.equal(
    nodeOf(tree, ["quote", "buyer_company", "vatNumber"])?.preview,
    "IT01234567890",
  );
  assert.equal(isLeaf(tree, ["quote", "number"]), true);
  assert.equal(isLeaf(tree, ["quote", "buyer_company"]), false);
  assert.equal(childrenOf(tree, ["quote", "extra"]), undefined);
});

test("filter: keys that start with it, else keys or labels that hold it", () => {
  const keys = (filter: string, segs: string[] = ["quote"]) =>
    pickerOptions({ tree, segs, filter }).shown.map((c) => c.rel.join("."));
  assert.deepEqual(keys("bu"), ["buyer_company"]);
  assert.deepEqual(keys("cliente"), ["buyer_company"]);
  assert.deepEqual(keys(""), [
    "number",
    "buyer_company",
    "seller_company",
    "extra",
  ]);
});

test("deep search finds values further down, after the direct matches", () => {
  const shown = pickerOptions({
    tree,
    segs: [],
    filter: "iva",
    deep: true,
  }).shown;
  assert.deepEqual(
    shown.map((c) => [c.rel.join("."), c.deep]),
    [
      ["quote.buyer_company.vatNumber", true],
      ["quote.seller_company.vatNumber", true],
    ],
  );
  assert.equal(
    pickerOptions({ tree, segs: [], filter: "v", deep: true }).shown.length,
    0,
  );
  assert.equal(deepSearch(tree, "name", 2).length, 0);
});

test("excluded keys are not offered and are counted", () => {
  const r = pickerOptions({ tree, segs: [], filter: "", exclude: ["today"] });
  assert.deepEqual(
    r.shown.map((c) => c.node.key),
    ["quote"],
  );
  assert.equal(r.taken, 1);
});

test("knownPath: known segments, any name below an unknown shape, nothing below a value (GUIDED-01 strict)", () => {
  const t: NlcTokenNode[] = [
    {
      key: "context",
      kind: "root",
      children: () => [
        {
          key: "quote",
          kind: "entity",
          children: () => [{ key: "total", kind: "field", value: "number" }],
        },
        { key: "free", kind: "container", unknownShape: true },
      ],
    },
  ];
  assert.equal(knownPath(t, ["context", "quote", "total"]), true);
  assert.equal(knownPath(t, ["context", "quote", "totl"]), false);
  assert.equal(knownPath(t, ["context", "free", "anything", "deeper"]), true);
  assert.equal(knownPath(t, ["context", "quote", "total", "x"]), false);
  assert.equal(knownPath(t, ["ctx"]), false);
  assert.equal(knownPath(t, []), true);
});

test("creation offers unused single segments within the key limit", () => {
  assert.equal(newTokenSegment(tree, [], "quote"), undefined);
  assert.equal(newTokenSegment(tree, ["quote"], "new.field"), undefined);
  assert.equal(newTokenSegment(tree, ["quote"], "key_9"), "key_9");
  assert.equal(newTokenSegment(tree, ["quote"], "x".repeat(200)), undefined);
});
