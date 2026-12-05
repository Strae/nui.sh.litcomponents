# `<nlc-sentence-field>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/sentence-field";
```

A **sentence whose words are picked**: fixed text between pieces, each piece a value chosen from its suggestions, for
rules that read as a sentence — "Can **[action]** on **[entity type]** if **[condition]** **[values]**". Every piece is an
[`nlc-token-field`](token-field.md) in the `list` mode (`max-items="1"`, or several values with `multiple`), so values
are colored chips by kind, the menu filters as the author types and, where the piece allows it, **Manual text** adds a
value that is not suggested.

## Properties and attributes

| Property / attribute   | Default | Description                                                                                        |
| ---------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `slots` (property)     | `[]`    | The pieces, `NlcSentenceSlot[]` (below), in reading order                                          |
| `value` (property)     | `{}`    | `Record<string, string>`: one entry per slot key; a `multiple` slot holds its values joined by `,` |
| `size`                 | `md`    | `sm`, `md`, `lg`, `xl` (`xl`: a large, headline-like sentence)                                     |
| `align`                | `start` | `start` or `center`                                                                                |
| `disabled`, `readonly` | `false` | For every piece                                                                                    |

### `NlcSentenceSlot`

| Key               | Description                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------- |
| `key`             | Key of the value in `value`                                                                                     |
| `label`           | Accessible name of the piece (visually hidden: the sentence is its visible label); also the default placeholder |
| `before`, `after` | Fixed text before / after the piece                                                                             |
| `options`         | Suggestions, `NlcTokenNode[]` (colored by `kind`)                                                               |
| `allowCustom`     | The author may type a value that is not suggested (default `false`: fixed values only)                          |
| `multiple`        | Several values instead of one                                                                                   |
| `placeholder`     | Placeholder of the empty piece                                                                                  |
| `hidden`          | The piece is not shown (its value is kept), e.g. values that only some conditions need                          |
| `disabled`        | The piece is disabled                                                                                           |

## Events

`input` and `change`, both with `detail: { key, value, values }` (the slot that changed, its value, all values). The
page usually rebuilds `slots` on `change` (for example to show the values piece only for "field with value").

Parts: `sentence`, `text` (fixed text), `slot` (each token field). CSS custom property: `--nlc-sentence-gap`.

## Example

```js
el.slots = [
  {
    key: "action",
    label: "Action",
    before: "Can",
    allowCustom: true,
    options: [{ key: "view", kind: "system" }],
  },
  {
    key: "on",
    label: "Entity type",
    before: "on",
    allowCustom: true,
    options: [{ key: "invoice", kind: "entity" }],
  },
  {
    key: "condition",
    label: "Condition",
    before: "if",
    options: [{ key: "own_company", kind: "root" }],
  },
];
el.value = { action: "view", on: "invoice", condition: "own_company" };
```

See `sentence-field.demo.html`.
