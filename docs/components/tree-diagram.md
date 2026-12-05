# `<nlc-tree-diagram>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/tree-diagram";
```

A **tree view** (Pele `treeView-beta`): one row per node, indented under its parent, with an optional note after the
label. Drawn by [`nlc-diagram`](diagram.md) (dark theme palette, compact, zoom controls on the drawing).

For example, display a site map with one tree per menu and one node per item or folder.

```js
el.nodes = [
  { label: "Sales", children: [{ label: "Quotes", note: "/quotes" }] },
];
```

| Property | Description                                         |
| -------- | --------------------------------------------------- |
| `nodes`  | `DiagramTreeNode[]` (`{ label, note?, children? }`) |

Plus the properties of `nlc-diagram`: `renderer`, `classColors`, `textClasses`, `interactive`, `fit`, `label`.
Labels are cut at 60 characters, notes at 80.
