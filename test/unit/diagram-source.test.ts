/** Unit tests of the diagram sources written from data and of the compact layout (no DOM): `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  compactSource,
  diagramKind,
  diagramLabel,
  erSource,
  mindmapSource,
  railroadSource,
  treeSource,
} from "../../src/core/diagram-source";

test("diagramKind reads the first line after the frontmatter", () => {
  assert.equal(diagramKind("flowchart LR\nA-->B"), "flowchart");
  assert.equal(
    diagramKind("---\nconfig:\n  x: 1\n---\n%% note\nerDiagram\n A"),
    "erdiagram",
  );
});

test("compactSource adds the spacing of the graph types and the tree indent, never over a frontmatter", () => {
  assert.match(
    compactSource("classDiagram\nA <-- B"),
    /config:\n {2}class:\n {4}nodeSpacing: 22\n {4}rankSpacing: 34/,
  );
  assert.match(compactSource("agentflow-beta LR\na --> b"), /agentflow:/);
  assert.match(compactSource("treeView-beta\n  a"), /rowIndent: 18/);
  assert.equal(compactSource("mindmap\n root"), "mindmap\n root");
  const own = "---\nconfig:\n  er:\n    nodeSpacing: 80\n---\nerDiagram\nA";
  assert.equal(compactSource(own), own);
});

test("diagramLabel neutralises what would break the syntax and cuts long text", () => {
  assert.equal(
    diagramLabel('Prezzo "x" [10%] {a} (b) # ; | :::c\nriga'),
    "Prezzo ’x’ 10 a b c riga",
  );
  assert.equal(diagramLabel("abcdefghij", 5), "abcd…");
  assert.equal(diagramLabel(undefined), "");
});

test("mindmapSource: the root in a circle, branches indented under it", () => {
  const src = mindmapSource("daily_2", [
    { label: "Tipi", children: [{ label: "quote" }] },
  ]);
  assert.equal(
    src,
    'mindmap\n  root(("daily_2"))\n    m1("Tipi")\n      m2("quote")',
  );
});

test("treeSource: quoted rows, notes after ##", () => {
  assert.equal(
    treeSource([
      { label: "Vendite", note: "menu", children: [{ label: 'Pre"ventivi' }] },
    ]),
    'treeView-beta\n    "Vendite" ## menu\n        "Pre’ventivi"',
  );
});

test("railroadSource: sequences, choices, optional and repeated tracks", () => {
  const src = railroadSource("dm-quote", {
    t: "seq",
    items: [
      { t: "term", text: "1 · a" },
      {
        t: "choice",
        items: [
          { t: "term", text: "b" },
          { t: "term", text: "c" },
        ],
      },
      { t: "optional", item: { t: "term", text: "d" } },
      { t: "repeat", item: { t: "term", text: "e" } },
      { t: "repeat1", item: { t: "seq", items: [] } },
    ],
  });
  assert.equal(
    src,
    'railroad-ebnf-beta\ndm_quote = ( "1 · a" ( "b" | "c" ) [ "d" ] { "e" } ) ;',
  );
  assert.equal(
    railroadSource("", { t: "seq", items: [] }),
    'railroad-ebnf-beta\nflow = "·" ;',
  );
});

test("erSource: entities with aliases and rows, relations between known entities only", () => {
  const src = erSource(
    [
      {
        id: "quote",
        label: "Preventivo",
        attributes: [{ type: "text", name: "quote-date", comment: 'a"b' }],
      },
      { id: "9x", label: "Riga" },
    ],
    [
      { from: "9x", to: "quote", label: "rel_quote" },
      { from: "quote", to: "missing", label: "x" },
      { from: "quote", to: "9x", dashed: true, cardinality: "bad" },
    ],
  );
  assert.equal(
    src,
    [
      "erDiagram",
      '  quote["Preventivo"] {\n    text quote_date "a’b"\n  }',
      '  e_9x["Riga"]',
      '  e_9x }o--|| quote : "rel_quote"',
      '  quote }o..|| e_9x : " "',
    ].join("\n"),
  );
});

test("erSource: the class of an entity goes after its label", () => {
  assert.equal(
    erSource([{ id: "a", label: "A", className: "g0" }], []),
    'erDiagram\n  a["A"]:::g0',
  );
});
