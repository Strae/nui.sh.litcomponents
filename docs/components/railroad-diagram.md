# `<nlc-railroad-diagram>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/railroad-diagram";
```

A **railroad diagram** (Pele `railroad-ebnf-beta`): a path from left to right through boxes, with alternative tracks,
tracks that may be skipped and loops. Not clickable. Drawn by [`nlc-diagram`](diagram.md) (dark theme palette,
compact, zoom controls on the drawing; the rule name Pele writes above the path is hidden, the card heading says what
it is).

It draws the steps of a workflow with `stepsToRail`: every step is a box, an
`if` splits into a _yes_ and a _no_ track, `forEach` / `while` loop back over their body, `parallel` branches are
alternative tracks, `try` has an _error_ track. With a run, `textClasses` marks the boxes it went through (`done`,
`running`, `fail`, `skipped`) and the labels of the choices (`choice`).

```js
el.name = "workflow";
el.path = {
  t: "seq",
  items: [
    { t: "term", text: "1 · load" },
    { t: "repeat", item: { t: "term", text: "2 · notify" } },
  ],
};
```

| Property | Description                                                                                                                                                                                   |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`   | An identifier for the rule (not shown)                                                                                                                                                        |
| `path`   | `RailNode`: `{ t: "term", text }`, `{ t: "seq", items }`, `{ t: "choice", items }`, `{ t: "optional", item }`, `{ t: "repeat", item }` (zero or more), `{ t: "repeat1", item }` (one or more) |

Plus the properties of `nlc-diagram`: `renderer`, `classColors`, `textClasses`, `fit`, `label`. Box texts are cut at
60 characters.
