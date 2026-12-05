# `<nlc-token-picker>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/token-picker";
```

**The** drill-down selector of values from a tree (`NlcTokenNode[]`), shared by every editor that lets an author pick
data: [`nlc-token-field`](token-field.md) (its menu), the `${` completion of the code editor of
[`nlc-json-input`](json-input.md) and the `{{` menu of the rich text of the print templates. One component,
so the same keys, colors, texts and behavior everywhere.

What it shows at a level: the choices filtered as the author types (keys that start with the text first, else keys or
labels that hold it), each with its readable label or a **sample value** (`preview`) and its type; with `deep`, from two
typed characters, also the matches **further down** the tree under a "Further down" heading (`iva` finds
`buyer_company › vatNumber`); "Use {path}" on a node that has children; "Manual text" where the choices are free; the
messages when nothing matches or nothing is left.

## A controlled panel

The picker never owns the text being typed or the keyboard focus: the host does (an input, ProseMirror, CodeMirror).
The host sets the level being browsed (`segs`), what was typed at that level (`filter`) and the highlighted choice
(`active`), forwards the arrows and Enter, and decides what a pick means (go one level down, write the value, close).

| Member                                                       | Description                                                                                                                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tree`                                                       | `NlcTokenNode[]`                                                                                                                                                         |
| `segs`                                                       | the path of the level being browsed (`["quote", "buyer_company"]`)                                                                                                       |
| `filter`                                                     | the text typed at that level                                                                                                                                             |
| `active`                                                     | index of the highlighted choice (back to 0 when `segs` or `filter` change)                                                                                               |
| `exclude`                                                    | first-level keys not offered (the items a list already holds)                                                                                                            |
| `deep`                                                       | search below the level too (from 2 characters)                                                                                                                           |
| `manualText`, `manualWithText`                               | offer "Manual text" (`manualWithText`: "Manual text: <typed>")                                                                                                           |
| `offerUse` (default true)                                    | offer "Use {path}" on a node with children                                                                                                                               |
| `label`                                                      | accessible name of the list                                                                                                                                              |
| `show(anchor, { matchWidth })`                               | opens under an element or under a caret `DOMRect`; `reposition(anchor)` follows the caret (also inside a zoomed or transformed ancestor, as the print sheet of Settings) |
| `hide()`, `open`                                             | closes; whether it is open                                                                                                                                               |
| `move(delta)`, `pickActive()`, `activeChoice()`, `choices()` | keyboard helpers and the current choices                                                                                                                                 |
| `listboxId`, `activeId()`                                    | for the host input's `aria-controls` and `aria-activedescendant`                                                                                                         |

Events (bubbling, composed): `nlc-token-pick` `{ segs, node, leaf }` (the whole path; `leaf`: nothing below it),
`nlc-token-use` `{ segs }`, `nlc-token-manual`, `nlc-token-typed` `{ segment }` (where the shape is not known),
`nlc-token-active` `{ index }`.

The picker renders in its host's DOM (no shadow root of its own), so the host's combobox input can point at its
options; its style sheet (`tokenPickerStyles`) is adopted once by that shadow root or document. The panel is a
`popover` in the top layer, positioned by `showFloating`; `part="dropdown"`, `part="option"` and `part="empty"` are
parts of the host.

## `NlcTokenNode`

`key`, `kind` (color: `root`, `container`, `entity`, `field`, `value`, `system`), `label`, `value` (type: `text`,
`number`, `date`, `bool`, `choice`, `list`, `record`), `options`, `children()` (the next level, evaluated when needed),
`unknownShape` (the author types the next segment), `preview` (the value in a sample document, shown instead of the
label). The pure helpers are in `token-picker/picker-model.ts`: `childrenOf`, `nodeOf`, `isLeaf`, `pickerOptions`,
`deepSearch`.

## Requesting a new key

Set `allow-create` to offer **New key here** after the regular options when
the user types an unused segment. The host can restrict the proposed complete
path with the `canCreate(segs)` property. Arrow keys highlight the action and
Enter emits `nlc-token-create` with `{ segs }`, as does a pointer click.
The host handles persistence and updates the tree.

## Texts

`str()` keys `token*` (shared with `nlc-token-field`), plus `tokenDeepMatches` ("Further down" / "Più in profondità").
