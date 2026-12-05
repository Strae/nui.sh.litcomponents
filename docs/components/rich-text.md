# `<nlc-rich-text>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/rich-text";
```

A rich text editor with **variables**, made for the print templates: paragraphs, headings 1–3, bold,
italic, underline, strike, inline code, bulleted and numbered lists, quotes, alignment, links, text colour and a
horizontal rule. A variable is a `{{…}}` value of the document being printed, shown as a pill.

The editing engine is **ProseMirror** (`prosemirror-*`, MIT), imported dynamically: it is loaded only when an editor
is shown, it stays external in `dist/` and is not counted in the size report of the entry. No other editor framework
is used (no Tiptap, no CKEditor).

## Variables

- Typing `{{` (or pressing the **Value** button) opens [`nlc-token-picker`](token-picker.md) at the caret on `tree`,
  with deep search: the same drill-down selector as [`nlc-token-field`](token-field.md) and the `${` completion of
  [`nlc-json-input`](json-input.md). The text typed after `{{` filters the level, `.` or Enter goes into a relation,
  `{{iva` finds `quote › buyer_company › vatNumber` further down; Enter, Tab or `}}` insert the variable, Escape
  leaves the typed text as it is.
- A `{{path}}` typed or pasted in one go also becomes a variable once its `}}` is written.
- The pill has the font and size of the text around it (in a heading it is as big as the heading), the tone of its
  entity (`NlcTokenNode.tone` of the nearest node of the path that has one) and its label; with `show-values` it shows
  the sample value (`preview`) instead. A small "ƒ" marks a variable with a format; an unknown path is marked
  (`data-missing`).
- Clicking a pill selects it and fires `nlc-variable-select`, so the host can open its own format panel and then call
  `updateVariable(pos, attrs)` or `removeVariable(pos)`.
- Copy and paste keep variables in their text form. The host sets that form with `variableText(attrs)` and
  `findVariables(line)`, for example to round-trip `{{quote.quoteDate | date:"d MMMM yyyy"}}`.

## Commands (`/`)

Typing `/` at the start of a block or after a space opens a second `nlc-token-picker` with the commands: paragraph,
headings 1–3, bulleted and numbered list, quote, horizontal line and, when there is a `tree`, the values menu (it
writes `{{`). What follows the slash filters them, by key first (`/h2`) and then by name (`/tit` finds the headings,
`/elenco` the lists). Arrows move, Enter, Tab or a click apply the command and remove the typed `/…`, Escape closes the
menu and keeps the text. A slash inside a word or a URL (`km/h`, `https://`) or followed by a space stays text, and
Enter with no matching command is a new line.

## The document

`doc` is ProseMirror JSON with the node and mark names the print renderer reads:

- nodes: `doc`, `paragraph`, `heading` (`level` 1–3), `blockquote`, `horizontalRule`, `bulletList`, `orderedList`,
  `listItem`, `text`, `hardBreak`, `variable` (atom; attributes `path`, `format`, `fallback`); paragraphs and
  headings have `textAlign`;
- marks: `bold`, `italic`, `underline`, `strike`, `code`, `link` (`href`), `textStyle` (`color`).

`contentStyles` (CSS text, adopted by the shadow root) styles the editing area like the page it ends up on, so the
editor shows the text with the fonts and theme of the print sheet.

## API

| Member                                                                       | Description                                                                                                  |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `doc`                                                                        | the document (ProseMirror JSON); setting it replaces the content                                             |
| `tree`                                                                       | `NlcTokenNode[]`: the values that can be inserted                                                            |
| `label`, `placeholder`                                                       | accessible name, text shown when empty                                                                       |
| `readonly`                                                                   | no editing, no toolbar actions                                                                               |
| `show-values`                                                                | pills show the sample values                                                                                 |
| `toolbar`                                                                    | `full` (default), `compact`, `none`                                                                          |
| `contentStyles`                                                              | CSS text for the editing area                                                                                |
| `variableText(attrs)`, `findVariables(line)`                                 | text form of a variable, for the clipboard and typed `{{…}}`                                                 |
| `variableLabel(attrs, node)`                                                 | the text of a pill                                                                                           |
| `variableValue(attrs, node)`                                                 | the value a pill shows with `show-values` (e.g. formatted as printed); `undefined` uses the node's `preview` |
| `variableDefaults(path, node)`                                               | the format and fallback a variable picked from the menu starts with                                          |
| `focus()`, `openVariables()`                                                 | focus the text; open the picker at the caret                                                                 |
| `insertVariable(attrs)`, `updateVariable(pos, attrs)`, `removeVariable(pos)` | edit variables from the host                                                                                 |

Events (bubbling, composed): `input` `{ doc }` on every change, `change` `{ doc }` when the editor loses the focus after
a change, `nlc-variable-select` `{ pos, attrs, node, rect }` when a pill is clicked. The native `input` and `change`
events of the editable area and of the picker stay inside the element, so an `input` listener always gets `detail.doc`.

Parts: `toolbar`, `content`, `pill`.

## Keyboard

The usual shortcuts: Ctrl/Cmd + B, I, U, E (code), Shift+X (strike), Z, Shift+Z (or Y); Enter splits, Shift+Enter is a line break; Tab and
Shift+Tab indent list items. With the `{{` or `/` menu open, the arrows, Enter, Tab and Escape go to the menu. The toolbar is a `role="toolbar"`; its buttons show their pressed state.

## Texts

`str()` keys `richText*` (toolbar buttons, block names, link prompt, loading, `richTextCommands` for the `/` menu), in English and Italian.
