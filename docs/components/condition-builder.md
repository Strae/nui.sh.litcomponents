# `<nlc-condition-builder>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/condition-builder";
```

Guided editor of a **bare condition** written in JSONata (`quote.fields.totalAmount > 5000 and input.urgent = true`).
A condition is a list of rows (_data to check_, _operator_, _value_) joined by "all" or "any". Every part is chosen from
a list, so a row cannot be written wrong, and the generated text is shown below the rows.

- The **data** is picked from `tree` (an `nlc-token-field` in `path` mode: level by level, with label, type and color) or
  from `fields` (a list of known paths with a free typed path allowed when it is valid).
- The **operators** follow the type of the chosen data: number → comparisons and `is one of`; date → comparisons; yes/no →
  equals; choice → equals and `is one of` with the values of the field; record or list → present/empty; text → equals,
  `is one of`, contains.
- The **value** input follows the operator (text, number, yes/no, a list). A number operator takes a number.
- **Groups:** _Add group_ adds a nested "all"/"any" inside a group (written in parentheses,
  `a > 1 and (b = 'x' or c = true)`), up to three levels; a new group is joined the other way round from its parent.
  _Remove group_ removes it with its rows.
- **Other data on the right:** with a `tree`, the ⇄ button next to the value of a comparison (equals, greater than…,
  contains) switches to other data picked from the tree (`total >= context.threshold`); `abc` switches back to a typed
  value.
- **A function on the left:** with a `tree`, the _Function_ select applies a common function to the data before the
  comparison (how many, length, sum, highest, lowest, as a number, as text, lower case, upper case, without spaces:
  `$count(rows) > 0`); the operators then follow its result and only comparisons are offered.
- An incomplete row (or an empty group) emits an **empty value** (`undefined`), so the host field reads as missing and the page cannot be
  confirmed.
- A text the builder does not know (written by hand) **stays as text** until the author restarts with the builder; the
  author may also switch to the text at any time. The text mode is an expression `nlc-token-field` when a `tree` is set
  and a text input otherwise.

## Attributes and properties

| Property   | Attribute  | Type                  | Default | Description                                                                              |
| ---------- | ---------- | --------------------- | ------- | ---------------------------------------------------------------------------------------- |
| `label`    | `label`    | `string`              | `""`    | Heading of the builder                                                                   |
| `helper`   | `helper`   | `string`              | `""`    | Help text below the heading                                                              |
| `error`    | `error`    | `string`              | `""`    | Error shown while the condition is empty or incomplete                                   |
| `value`    | `value`    | `string`              | —       | The condition text                                                                       |
| `fields`   | —          | `NlcConditionField[]` | `[]`    | `{ path, label? }`: known paths (used without a `tree`)                                  |
| `tree`     | —          | `NlcTokenNode[]`      | `[]`    | The data as a tree of segments with type and choices (see [token-field](token-field.md)) |
| `labels`   | —          | `NlcConditionLabels`  | `{}`    | Overrides of the `cond*` texts for this instance                                         |
| `readonly` | `readonly` | `boolean`             | `false` |                                                                                          |
| `required` | `required` | `boolean`             | `false` | Adds `*` to the heading                                                                  |

## Events

`nlc-value-change` — `detail: { value }`, the condition text or `undefined` when empty or incomplete.

## Subclassing

`renderTextMode()` (protected) returns the editor shown when the condition is kept as text, `emitValue(text)` announces
a new value and `text(key)` returns a text (so a host can map it to its own dictionary).

## The condition model (`nui.sh.litcomponents/core`)

The reading and writing of the text is a pure module, usable without the component:

| Export                                                                | Use                                                                                                                                                                                                               |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CONDITION_OPS`, `OPS_WITHOUT_VALUE`, `OPS_WITH_LIST`, `OPS_WITH_REF` | The operators (`eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `contains`, `exists`, `empty`); those that may compare with other data                                                                        |
| `CONDITION_FNS`, `NUMBER_FNS`                                         | The functions a row may apply (`count`, `length`, `sum`, `max`, `min`, `number`, `string`, `lowercase`, `uppercase`, `trim`); those that give a number                                                            |
| `ConditionGroup`, `ConditionRow`, `ConditionNode`                     | A group holds rows and groups (`rows: ConditionNode[]`); a row has `path`, `op`, `value` or `ref` (a path), and `fn`                                                                                              |
| `buildCondition(group)`                                               | The JSONata of a group, nested groups in parentheses; `""` when a group is empty or a row is incomplete (`groupComplete`)                                                                                         |
| `parseCondition(text)`                                                | Reads back only the text `buildCondition` writes (and the same shapes typed by hand: one join per level, parentheses for the others, at most `CONDITION_MAX_DEPTH` = 3 levels); anything else returns `undefined` |
| `checkRow(row)`                                                       | What is wrong with a row (`path`, `value`, `values`, `number`, `ref`, `fn`) or `""`                                                                                                                               |
| `newRow`, `newGroup`, `withOp`, `isPath`, `isGroup`                   | Helpers                                                                                                                                                                                                           |

## Texts

`str()` keys named `cond*` (`condAddRow`, `condVariable`, `condOperator`, `condValue`, `condJoin`, `condOp*`,
`condErr*`, …), English by default with the Italian set in `itStrings`; translate once with `setStrings()` or per
instance with `labels`.

## Accessibility

Every control is a labeled `nlc-*` field; removing a row has an accessible name; errors are `role="alert"`. Keyboard
behavior is that of the fields used (token field, select, number and text inputs).

Part names: none (the structure is native `nlc-*` components in the shadow root).
