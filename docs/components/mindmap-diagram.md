# `<nlc-mindmap-diagram>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/mindmap-diagram";
```

A **mind map** (Pele `mindmap`): `root` in a circle at the center, `branches` around it, each with its children as
rounded boxes. Drawn by [`nlc-diagram`](diagram.md) (dark theme palette, compact, zoom controls on the drawing).

For example, group the uses of an item into branches by category, with one leaf for each use.

```js
el.root = "daily_2";
el.branches = [{ label: "Fields", children: [{ label: "quote · number" }] }];
```

| Property   | Description                                                                 |
| ---------- | --------------------------------------------------------------------------- |
| `root`     | The label at the center                                                     |
| `branches` | `DiagramTreeNode[]` (`{ label, className?, children? }`; `note` is ignored) |

Plus the properties of `nlc-diagram`: `renderer`, `classColors`, `textClasses`, `interactive`, `fit`, `label`.
Labels are cut at 48 characters (40 for the root).
