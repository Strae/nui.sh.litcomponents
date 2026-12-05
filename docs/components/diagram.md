# `<nlc-diagram>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/diagram";
```

A diagram frame for a diagram written as text (Mermaid syntax) and drawn by a renderer, typically
[Pele](https://pele.run). Every diagram of the UI goes through it, so they all look and behave the same:

- **Dark palette of the active theme.** The `--pele-*` variables of the SVG are mapped to the `--nlc-*` tokens
  (`peleThemeStyles` of `nui.sh.litcomponents/core`): the canvas is always dark, the primary and chart colors of
  the theme give the accents, and a theme change needs no new render.
- **Compact layout.** `compactSource` (core) adds the default spacing (`DIAGRAM_SPACING`: 22 px between the nodes of a
  rank, 34 px between ranks, 18 px tree indent) as frontmatter when the source sets none: lines and boxes never touch,
  with little air between them, as in the pele.run examples.
- **Zoom controls on the drawing**, as on pele.run: a small pill in the top right corner with zoom out, the scale (a
  click goes back to 100%), zoom in and **fit to the frame** (pressed while active; the manual zoom is then disabled).
  Ctrl/⌘ + wheel zooms, a double click goes back to 100%, and `+` `-` `0` work when the frame has the focus. A drawing
  larger than the frame scrolls both ways and can be dragged with the pointer (a drag does not activate the node under
  it). The frame never widens the page.

The package keeps no diagram dependency (its runtime dependency is `lit`): the app registers the renderer once, and
every diagram on the page uses it (diagrams already shown draw as soon as it is set; the first registration wins).

```js
import { registerNlcDiagramRenderer } from "nui.sh.litcomponents/diagram";
registerNlcDiagramRenderer(
  async (source) =>
    (await import("pele")).render(source, { links: false, images: false }).svg,
);
el.source =
  'flowchart LR\n  E["contact"]\n  f1["name : Name"]:::t_string\n  E --- f1';
el.classColors = { t_string: "var(--nlc-color-chart-2)" };
```

Write the source from data with the **typed diagrams** rather than by hand: they escape the labels and pick the syntax.

| Component                                     | Pele type            | Used for                                                                 |
| --------------------------------------------- | -------------------- | ------------------------------------------------------------------------ |
| [`nlc-er-diagram`](er-diagram.md)             | `erDiagram`          | The configuration map (areas and elements), entity types and their links |
| [`nlc-mindmap-diagram`](mindmap-diagram.md)   | `mindmap`            | _Where it is used_ of a code, a relation type                            |
| [`nlc-tree-diagram`](tree-diagram.md)         | `treeView-beta`      | The menu map                                                             |
| [`nlc-railroad-diagram`](railroad-diagram.md) | `railroad-ebnf-beta` | The steps of a workflow, its choices and loops, a run on them            |

They share a base (`nlcTypedDiagram`, `diagram-base.ts`) that passes `renderer`, `classColors`, `textClasses`,
`interactive`, `fit` and `label` to the frame. The pure source writers are in `nui.sh.litcomponents/core`
(`diagram-source.ts`): `compactSource`, `diagramLabel`, `diagramId`, `mindmapSource`, `treeSource`, `railroadSource`,
`erSource` and their types (`DiagramTreeNode`, `RailNode`, `DiagramEntity`, `DiagramRelation`).

| Property / attribute     | Description                                                                                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `source`                 | Diagram text (Mermaid syntax)                                                                                                                                                                                |
| `renderer` (property)    | `(source) => string \| Promise<string>`: returns the SVG markup; default: the registered one                                                                                                                 |
| `classColors` (property) | `Record<class, color>`: stroke and a light fill of the nodes of the class (`A:::my_class`), typically a token — Mermaid's `classDef` accepts no CSS variables                                                |
| `textClasses` (property) | `Record<prefix, class>`: a class for the nodes whose text starts with the prefix (a railroad has no classes of its own: `{ "3 ·": "done" }`). Styled classes: `done`, `running`, `fail`, `skipped`, `choice` |
| `interactive`            | Nodes are focusable buttons; a click or Enter fires `nlc-node-click`                                                                                                                                         |
| `fit`                    | The drawing is scaled down to fit the frame (width and `--nlc-diagram-max-height`) instead of scrolling; the controls toggle it                                                                              |
| `label`                  | Accessible name of the diagram                                                                                                                                                                               |

Events: `nlc-node-click` (`{ id, classes }`: the `data-id` of the node, i.e. its id in the source, and its non-Pele
classes), `nlc-diagram-error` (`{ error }`: the renderer failed; the frame stays empty).

Part: `frame`. CSS custom property: `--nlc-diagram-max-height` (default `28rem`). Text: `diagramZoomControls` (the
accessible name of the controls).

The SVG is inserted as markup: the source must come from the application (built from model data with labels escaped,
as the typed diagrams do), not from free user HTML.
