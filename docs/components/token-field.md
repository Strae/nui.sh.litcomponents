# `<nlc-token-field>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/token-field";
```

A field whose text may hold **values picked from a tree** (`context › quote › fields › totalAmount`). The text is typed
normally and every value is an outlined chip, colored by what it is. A value is picked one level at a time from a menu
that lists only what is valid at that point, with its label and type, and the list is filtered as the author types, like
the completion of an editor. The menu is [`nlc-token-picker`](token-picker.md), the drill-down selector shared with
the code editor of `nlc-json-input` and the rich text of the print templates.

Where the choices are free (the beginning of a text, a part of the tree whose shape is not known) the menu offers
**Manual text**: the author writes what they want. What is not a plain path (`${ $count(rows) }`) is kept as a dashed
chip and written back unchanged, so nothing is lost or rewritten.

The component is form-associated like the other fields (`name`, `required`, `disabled`, `readonly`, reset, validity) and
its `value` is always a string.

## Modes

| `mode`            | Value                                                                                                                                | Use                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `mixed` (default) | Text with values in it; a value is written `${ path }`                                                                               | Fields of a workflow step, email subjects, messages |
| `path`            | Exactly one path, written bare (`quote.fields.totalAmount`)                                                                          | "Data to check" of a condition, a single binding    |
| `expression`      | A bare expression; the words that start with a root of the tree become chips and are written bare                                    | Conditions written as text                          |
| `list`            | A list of values without text between them, joined by `separator` (`admin,accounting`); `values` reads and writes them as `string[]` | Roles, the fields of a panel, sibling entity types  |

**Choosing the mode.** Use `mixed` for text with interpolated values, `path` for a single key, and `expression` for an expression with references. Use `list` for a delimited list of values.

In the `list` mode typing filters the menu at once; Enter, Tab or `,` picks the highlighted choice, or, when nothing
matches and `manual-text` is on, adds the typed text as a free item (a dashed chip; a typed path becomes a normal chip).
An item already in the list is not offered again. `max-items` limits how many items are kept: a new item beyond the limit
replaces the oldest (`max-items="1"` is a single choice with suggestions and manual text, as used by
[`nlc-sentence-field`](sentence-field.md)). Leaving the field with typed text adds it as an item when `manual-text` is on.
A chip of the `list` mode shows the `label` of its node when the tree gives one (the value stays the key: a
condition `fieldValue` reads «solo se un campo ha un valore»); paths of the other modes keep their names.

In the `list` mode the menu opens as soon as the field is entered (Tab or a click), before anything is typed, so the
choices are always in view; a focus the field gives itself after a pick does not reopen it. When there is nothing to
pick, the menu says so in a highlighted box (_No options available_, _No other options available_ when every choice
is already in the list, or _No suggestions: type the value_ when `manual-text` is on); a list without manual text and without choices also shows _No options available_ as its
placeholder (attribute `data-no-options` on the host, warning color), so an author sees it before opening the field.

## Attributes and properties

| Attribute/property                                                                        | Default     | Description                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tree` (property)                                                                         | `[]`        | The choices, `NlcTokenNode[]` (below)                                                                                                                                                                                                                         |
| `mode`                                                                                    | `mixed`     | `mixed`, `path`, `expression` or `list`                                                                                                                                                                                                                       |
| `value`                                                                                   | empty       | The string the field stands for                                                                                                                                                                                                                               |
| `placeholder`                                                                             | empty       | Shown while the field is empty                                                                                                                                                                                                                                |
| `manual-text`                                                                             | `true`      | `false` removes the **Manual text** entry                                                                                                                                                                                                                     |
| `token-start`, `token-end`                                                                | `${ `, ` }` | Delimiters of a value in the `mixed` mode                                                                                                                                                                                                                     |
| `separator`                                                                               | `,`         | `list` mode: separator of the items in `value`                                                                                                                                                                                                                |
| `max-items`                                                                               | `0`         | `list` mode: most items kept (0: no limit); a new one replaces the oldest                                                                                                                                                                                     |
| `strict`                                                                                  | `false`     | A value whose path the tree does not know (`knownPath` of `picker-model.ts`: any name is accepted below an `unknownShape` node) gets a dashed warning chip and is listed under the field ("Data not found: …"); it is kept, never refused. Not in `list` mode |
| `unknownPaths` (property, read)                                                           |             | With `strict`: the unknown paths of the value                                                                                                                                                                                                                 |
| `values` (property)                                                                       |             | `list` mode: the items as `string[]` (read and write)                                                                                                                                                                                                         |
| `label`, `helper`, `error`, `required`, `disabled`, `readonly`, `name`, `variant`, `size` |             | As in every field                                                                                                                                                                                                                                             |

In `path` mode, `allow-create` enables the picker’s **New key here** option.
The optional `canCreate(segs)` property limits eligible paths. The composed
`nlc-token-create` event carries the proposed path as `{ segs }`. The field
retains its current value while the host saves the new key.

### `NlcTokenNode`

| Key            | Description                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `key`          | Segment name (`quote`, `totalAmount`); written in the path                                                             |
| `kind`         | Color: `root`, `container`, `entity`, `field`, `value`, `system`; any other value is neutral                           |
| `label`        | Readable name shown next to the key                                                                                    |
| `value`        | Type of the value the node holds: `text`, `number`, `date`, `bool`, `choice`, `list`, `record` (shown as a small chip) |
| `options`      | Values of a `choice` (available to the page that builds the tree)                                                      |
| `children`     | `() => NlcTokenNode[] \| undefined`: the next level, evaluated when it is opened                                       |
| `unknownShape` | The shape under the node is not known: the author types the next segment (a valid name) and presses Enter              |

A node without `children` and without `unknownShape` is a value: picking it completes the path.

## Keyboard

- In the list mode, entering the field opens the menu.
- In the text: typing `${` (mixed mode), `Ctrl+Space`, the arrow down or the **+** button opens the menu at the caret; in the
  expression mode, starting a word that begins like a root of the tree opens it with what was typed.
- In the menu: arrows move, Enter or Tab picks, `.` picks when something is typed (with `manual-text`, a name the
  menu does not offer at that level, e.g. a key the workflow writes itself, is taken as typed instead of being dropped), Escape closes keeping the path built so
  far, Backspace on an empty filter goes up a level.
- Clicking a segment of a chip cuts the path there and reopens the menu; Backspace at the start of a text removes the chip
  before it; the arrows move between the texts.

## Colors

Each kind has a fixed hue mixed with the text color, so the contrast holds in light and dark themes and the five kinds
stay distinct in every theme: `root`/`container` orange, `entity` blue, `field` violet, `value` teal, `system` green. Override per instance with `--nlc-token-root`, `--nlc-token-entity`,
`--nlc-token-field`, `--nlc-token-value` and `--nlc-token-system`.

## Texts

The default texts are `str()` keys named `token*` (`tokenInsert`, `tokenManualText`, `tokenUse`, `tokenUnknown`,
`tokenNoMatch`, `tokenNextLevel`, `tokenCut`, `tokenRemove`, `tokenEditRaw`, `tokenText`, `tokenPick`, `tokenFilter`,
`tokenMenuOpen`, `tokenType*`), in English with the Italian set in `itStrings`; translate them once with `setStrings()`.

## Methods

`insert(text)` writes an expression typed elsewhere (a function picked from a palette, a path clicked in a legend) where
the caret was when a text of the field last lost focus, or at the end: as a value (`${ text }`) in the `mixed` mode, as
text in the `expression` mode. It returns `false`, and does nothing, in the `path` and `list` modes and when the field is
disabled or read-only. The result is parsed like a typed value: a plain path becomes a chip, anything else a dashed chip
that can be edited. It fires `input` and `change`.

## Events

`input` on every change of the `value`, `change` after a value is picked or removed and when a text loses focus (as the
native fields).

## Accessibility

The field is a `group` named by its label; each text is an input, each chip segment a button (`Cut the path at …`) and each
remove button names the path. The menu is a `listbox` driven from the filter input (`combobox`, `aria-activedescendant`),
the type of each choice is text and not only color, and a live region says when suggestions are available.

Part names: `root`, `label`, `wrapper`, `parts`, `input`, `token`, `segment`, `remove`, `add`, `dropdown`, `option`,
`helper`, `error`.

## Read-only chips

To show tokens outside a field (for example "where it is used": an entity type, then its fields) use
[`nlc-token-tag`](token-tag.md): the same colors by kind, optionally a link.
