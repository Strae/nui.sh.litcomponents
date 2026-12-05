# `<nlc-er-diagram>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/er-diagram";
```

An **entity-relationship diagram** (Pele `erDiagram`): one box per entity with its rows, one labelled line per
relation, with cardinality markers at its ends (dashed for a weak link). Drawn by [`nlc-diagram`](diagram.md) (dark
theme palette, compact, zoom controls on the drawing).

For example, draw a dependency graph with a node per category or item and an edge per dependency.

```js
el.entities = [
  {
    id: "quote",
    label: "Quote",
    attributes: [{ type: "string", name: "number" }],
    className: "g0",
  },
];
el.relations = [
  { from: "quote", to: "customer", label: "customer", cardinality: "}o--||" },
];
el.classColors = { g0: "var(--nlc-color-chart-1)" };
```

| Property    | Description                                                                                   |
| ----------- | --------------------------------------------------------------------------------------------- |
| `entities`  | `DiagramEntity[]` (`{ id, label, attributes?: { type, name, comment? }[], className? }`)      |
| `relations` | `DiagramRelation[]` (`{ from, to, label?, cardinality?, dashed? }`; default cardinality `}o-- |     | `, many to one) |

Plus the properties of `nlc-diagram`: `renderer`, `classColors`, `textClasses`, `interactive`, `fit`, `label`.
Relations to an entity that is not in `entities` are left out.
