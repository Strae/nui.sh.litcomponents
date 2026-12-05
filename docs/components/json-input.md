# `nlc-json-input`

Last updated: 2026-12-05

JSON editor with two modes:

- **Code editor** (default): CodeMirror 6, loaded on demand (`import()`), so
  a page that keeps the textarea never downloads it. It adds syntax colors,
  line numbers, folding, bracket matching and closing, undo history, parse
  errors underlined at their position, and completion lists in a popover.
- **Textarea**: the plain monospace `nlc-textarea format="json"`, the editor
  used before 2026-11-12, with its own completion list under the caret.

A **toggle** in the actions (`Plain text` / `Code editor`) switches between
the two. The choice is saved in `localStorage` (`nlc-json-input-editor`:
`code` or `plain`) and applies to every JSON editor of the browser.
`advanced="false"` starts in the textarea, and `toggle="false"` hides the
toggle.

In both modes the editor keeps the user's draft while the JSON is invalid,
and every edit emits the raw text and whether it is valid.

```js
import "nui.sh.litcomponents/json-input";
```

| Attribute/property                                                                          | Default          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shape`                                                                                     | `object`         | Accepted value: `object`, `array` or `any`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `jsonValue` (property)                                                                      | `null`           | Initial JSON value; `null` displays an empty object or array.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `nullable`                                                                                  | `false`          | Accepts JSON `null` when enabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `optional`                                                                                  | `false`          | An empty text is valid and means "no value" (`value` undefined in the event); an undefined `jsonValue` shows an empty editor.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `label`, `helper`, `error`                                                                  | empty            | Form-control labels and host error text (the parse or shape message wins while the draft is invalid).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `rows`                                                                                      | `10`             | Textarea height; the code editor's minimum height.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `max-rows`                                                                                  | `24`             | Code editor: it grows with the text up to this height, then scrolls.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `advanced`                                                                                  | `true`           | `true`: the code editor; `advanced="false"`: the textarea. Set from the saved choice when there is one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `toggle`                                                                                    | `true`           | Shows the toggle between the two editors; `toggle="false"` hides it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `disabled`                                                                                  | `false`          | Disables editing and formatting (the code editor becomes read-only).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `suggestions` (property)                                                                    | `[]`             | `{ key, value?, label? }[]`: chips `+ key` that add the property (with `value`, default empty text) to a valid object draft that does not have it yet, so a guided editor can offer the known keys and the result stays valid JSON.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `completions` (property)                                                                    | —                | `(ctx: JsonCaretContext) => JsonCompletion[]`: contextual completion at the caret, like `nlc-token-field`. `ctx` says whether the caret is where a key or a value goes, the path of the object or array (`["optionLabels", "draft"]`), the key or index of the value, what is typed and the keys the object already has; the function returns what fits there (`{ insert, label?, detail?, value? }`: a key name with its default value, or a JSON literal). The list opens once a name or a value is started, or with Ctrl+Space, and after a key with an empty value (`""`, `[]`, `{}`, the caret goes inside it); it hides the keys already present. ↑/↓ move, Enter or Tab accept, Esc closes the list only (not the dialog around). Both modes use it. |
| `variables` (property)                                                                      | `[]`             | `NlcTokenNode[]`, the same tree as `nlc-token-field` `tree` (exported as `JsonVariable`): the variables that the `${ … }` expressions of string values may read. The `${` completion is in the code editor; the **Insert value** button works in both modes. See [Variables](#variables).                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `schema` (property)                                                                         | —                | `JsonAssistSchema`: a JSON Schema of the value. Keys, values, drill-down values and problems come from it. See [Schema](#schema).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `trees` (property)                                                                          | `{}`             | `Record<string, NlcTokenNode[]>`: the trees that the `x-tree` values of `schema` are chosen from (entity types, fields, roles…).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `format-label`, `invalid-label`, `object-label`, `array-label`, `plain-label`, `code-label` | strings registry | Override action and validation text (`setStrings`, `itStrings`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

The `nlc-json-change` event has `{ raw, valid, value? }`. `value` is present
only for a valid draft. The `format` action prettifies valid JSON. `focus()`
focuses the editing area of the current mode.

A host that writes `jsonValue` back on every valid edit does not reset the
text: when the new value equals what the draft already parses to, the
draft keeps its formatting and caret.

## Variables

Inside a string value, after an open `${` (not the `$${` escape), the code
editor opens [`nlc-token-picker`](token-picker.md) at the caret, the drill-down
selector shared with `nlc-token-field`:

- right after `${ ` it offers the roots (`input`, `context`, `steps`,
  `trigger`, …);
- after a path followed by a dot it offers the children of that path:
  `${ context.quote.` lists the children of `context` › `quote`;
- what is typed filters the level, and from two characters the matches
  further down are offered too (`${ quote.total` finds
  `fields › totalAmount`);
- arrows move, Enter or Tab pick, Escape closes: a variable that has
  children is written with a trailing `.` and its children open at once
  (drill down); a leaf is written as is and the panel closes.

Each choice shows its readable label (or sample value) and its type. Where
the shape under a node is not known (`unknownShape`), the author types the
rest. Quoted literals of the expression (`'text'`) and indexed paths
(`list[0].`) are not completed. The keys and values of `completions` keep
CodeMirror's own completion list, outside the expressions.

### Insert value

With `variables`, the actions show **Insert value** (`+ Inserisci dato`). It
opens a small panel with an `nlc-token-field` in `path` mode over the same
tree (drill-down, no free text). **Insert** writes `${ path }` at the caret:
inside a string value it goes into the text; in an empty value position
(after `:`, in an array) it is written as a new string. With the caret on a key
or between members the panel says where to put it and inserts nothing.

## Schema

`schema` is a JSON Schema of the value (the subset in
`src/core/json-schema-assist.ts`: `type`, `properties`, `required`,
`additionalProperties`, `items`, `enum`, `const`, `oneOf`/`anyOf`,
`default`, `examples`, `title`), with three extensions. Local references
(`$ref: "#/$defs/…"`, resolved against the root, sibling keys merged) and
`allOf` are followed too; an `allOf` of `if`/`then` pairs (the shape of a
workflow step, chosen by its `type`) is checked branch by branch: the
`then` of every `if` the value matches applies. Completion inside such an
object does not know which branch holds yet, so it offers the keys of all
of them. The extensions:

| Keyword        | Meaning                                                                                                                                                                                                                                                                                            |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `x-tree`       | The name of a tree in `trees` that a string value is chosen from. In the code editor the drill-down picker opens inside that string (typing filters it, a dot goes down a level); in the textarea its paths (three levels) are offered as completions. On an array schema it applies to the items. |
| `x-expression` | The string may hold `${ … }` expressions.                                                                                                                                                                                                                                                          |
| `x-labels`     | Labels of the `enum` values, shown next to them.                                                                                                                                                                                                                                                   |

From the schema the editor offers:

- **keys:** in an object, the keys it accepts that are not there yet,
  required ones first (marked `*`), each written with an empty value of its
  type (or its `default`), so the caret lands inside a new object or array
  where its own keys are offered;
- **values:** the `enum` values (with their labels), `const` values of the
  variants, `true`/`false`, the `examples`;
- **problems:** for a value that parses, a "To check" list under the editor:
  keys not expected (`additionalProperties: false`), wrong types, missing
  required keys, values outside the `enum`. A string with `${ … }` is never
  a type problem (it resolves at run time). The list does not make the value
  invalid: `nlc-json-change` still reports `valid: true`.

The host's `completions` come first; the schema adds what they do not
already propose.

## Themes

The editor's surfaces use the theme tokens (`--nlc-input-*`,
`--nlc-color-*`), so they follow light and dark with the rest of the page.
The syntax colors come in one light and one dark palette, chosen with CSS
`light-dark()` from the inherited `color-scheme` that `createTheme` sets
(the operating-system preference or `data-nlc-scheme`). Each color can be
overridden: `--nlc-json-key`, `--nlc-json-string`, `--nlc-json-number`,
`--nlc-json-literal`, `--nlc-json-punctuation`. Theme presets do not
define syntax colors yet.

## Pure helpers

`src/core/json-context.ts` (unit-tested in `test/unit/`) is exported from
the component entry: `jsonCaretContext` (key or value position at the
caret), `applyJsonCompletion` (the text after accepting a completion) and
`jsonExpressionAt` (the path and partial segment inside an open `${ … }`),
`insertJsonExpression` (the text after inserting `${ path }` at the caret).
`src/core/json-schema-assist.ts` exports `schemaAt`, `schemaCompletions`,
`schemaTreeAt` and `schemaIssues` (the same entry re-exports them).

## Dependencies

The CodeMirror packages (`@codemirror/state`, `view`, `commands`,
`language`, `autocomplete`, `lint`, `lang-json`, `@lezer/highlight`) are
runtime dependencies of the package, external in the build (one copy per
application). Only the `json-input` entry imports them, and only when the
code editor is shown.
