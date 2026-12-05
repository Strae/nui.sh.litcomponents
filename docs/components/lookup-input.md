# `nlc-lookup-input`

Last updated: 2026-12-05

Free-text form control with asynchronous suggestions. Suggestions are
debounced and the previous request is aborted when a new search starts; the
user can still enter any value. Selecting a suggestion stores its `value`
while displaying its `label`.

| Attribute/property                        | Default  | Description                                        |
| ----------------------------------------- | -------- | -------------------------------------------------- |
| `value`                                   | empty    | Current free-text or selected value.               |
| `loadOptions` (property)                  | —        | `(search, signal) => Promise<{ value, label }[]>`. |
| `label`, `helper`, `error`, `placeholder` | empty    | Form-control labels and error text.                |
| `limit`                                   | `20`     | Maximum visible suggestions.                       |
| `delay`                                   | `200` ms | Debounce delay before loading suggestions.         |
| `disabled`                                | `false`  | Disables the input.                                |

The `nlc-lookup-change` event has `{ value }` and fires on typing and selection.
A failed suggestion load leaves free-text entry available. The component is
exported from `nui.sh.litcomponents/lookup-input`.
