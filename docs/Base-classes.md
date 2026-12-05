# nlc base classes and shared attributes

Last updated: 2026-12-05

Several components share their behaviour through base classes in
`src/core/` (exported by `nui.sh.litcomponents/core`, also for writing
new components). Each component page links here for the properties it
inherits.

## nlcElement

Base of every component (`LitElement`). Theming goes through CSS custom
properties, which cross shadow boundaries; if the app never called
`createTheme().apply()`, the default theme is applied lazily on first use.
`define(tag, ctor)` registers a tag once (safe with several bundles and HMR);
`nextId(prefix)` gives unique ids for ARIA wiring inside a shadow root.

## form-control

`nlcFormControl` is the base of the form fields (text-input, textarea,
number-input, native-select, slider, pin-input, file-input, color-input,
date-input, tree-select, cascader…). The control
is form-associated (`ElementInternals`): it takes part in a `<form>`
(`FormData`, submit, reset, `fieldset[disabled]`, native validation) like a
native input.

| Property   | Attribute              | Type                                   | Default                      | Description                                                                       |
| ---------- | ---------------------- | -------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------- |
| `name`     | `name` (reflected)     | `string`                               | `""`                         | form field name                                                                   |
| `value`    | `value`                | depends on the control                 | `""`                         | current value; the `value` attribute is also the reset value                      |
| `disabled` | `disabled` (reflected) | `boolean`                              | `false`                      | also set by a disabled `<fieldset>`                                               |
| `required` | `required` (reflected) | `boolean`                              | `false`                      | native validation                                                                 |
| `readonly` | `readonly` (reflected) | `boolean`                              | `false`                      |                                                                                   |
| `label`    | `label`                | `string`                               | `""`                         | label text (or the `label` slot)                                                  |
| `helper`   | `helper`               | `string`                               | `""`                         | description under the field (or the `helper` slot)                                |
| `error`    | `error`                | `string`                               | `""`                         | error message: marks the control invalid (style and ARIA) without blocking submit |
| `order`    | `order`                | `string`                               | `"label input helper error"` | order of the parts                                                                |
| `size`     | `size` (reflected)     | `"xs" \| "sm" \| "md" \| "lg" \| "xl"` | `"md"`                       |                                                                                   |

Read-only: `form`, `validity`, `validationMessage`, `willValidate`,
`invalid`. Methods: `checkValidity()`, `reportValidity()`,
`setCustomValidity(message)`. User input fires native-like `input` and
`change` events (bubbling and composed), so `@input` and `@change` work as on
native fields. After a failed submit the native validation message is shown
in the `error` part, and only the first invalid control takes focus. Enter in
a single-line field submits the owning form.

Field look (shared by the field-like controls): `variant` `default`, `filled`,
`unstyled` or `underline` (bottom border only, flush with the text, for dense
document forms); a leading icon or unit goes in the `left-section` /
`right-section` slots; a `badge` slot (e.g. "Auto-generated") sits at the end
of the label row (`label-row` part); disabled values are muted and italic.

```html
<form id="profile">
  <nlc-text-input
    name="email"
    type="email"
    label="Email"
    required
  ></nlc-text-input>
  <nlc-select
    name="plan"
    label="Plan"
    data='["basic","pro"]'
    required
  ></nlc-select>
  <nlc-button type="submit">Save</nlc-button>
</form>
<script type="module">
  document.getElementById("profile").addEventListener("submit", (event) => {
    event.preventDefault();
    console.log(Object.fromEntries(new FormData(event.target))); // { email, plan }
  });
</script>
```

## combobox

`nlcComboboxBase` (extends form-control) is the base of `nlc-select` and
`nlc-autocomplete`: option data, filtering, a listbox dropdown in the top
layer, keyboard navigation and ARIA wiring (`combobox` + `listbox` +
`aria-activedescendant`, all inside one shadow root).

Autocomplete and searchable or creatable selects show a clear button when
there is a value. The action restores focus to the input after clearing.
Set `clearable="false"` to disable the button. Disabled and read-only
controls hide it.

The dropdown is shown with `showFloating` (`src/core/floating.ts`). Closing it plays an exit transition before the
popover is hidden; when the dropdown opens again during that transition (an option picked and the field reopened at
once, or typing right after a pick), the late hide is dropped and the new dropdown stays visible.

| Property            | Attribute                     | Type                                                 | Description                                                                                        |
| ------------------- | ----------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `data`              | `data` (JSON)                 | `SelectItem[]`                                       | strings, `{ value, label, disabled }` or `{ group, items }`; or `<option>` / `<optgroup>` children |
| `placeholder`       | `placeholder`                 | `string`                                             |                                                                                                    |
| `limit`             | `limit`                       | `number`                                             | max rendered options                                                                               |
| `nothingFound`      | `nothing-found`               | `string`                                             | text when no option matches                                                                        |
| `maxDropdownHeight` | `max-dropdown-height`         | `number`                                             | px                                                                                                 |
| `variant`           | `variant` (reflected)         | `"default" \| "filled" \| "unstyled" \| "underline"` |                                                                                                    |
| `radius`            | `radius` (reflected)          | `string`                                             |                                                                                                    |
| `dropdownOpened`    | `dropdown-opened` (reflected) | `boolean`                                            | the dropdown is open                                                                               |
| `filter`            | —                             | `(option, search) => boolean`                        | replaces the default case-insensitive filter                                                       |

```js
const select = document.querySelector("nlc-select");
select.data = [
  {
    group: "Customers",
    items: [
      { value: "c1", label: "Acme" },
      { value: "c2", label: "Globex" },
    ],
  },
  { value: "none", label: "No customer", disabled: true },
];
select.filter = (option, search) =>
  option.label.toLowerCase().startsWith(search.toLowerCase());
select.addEventListener("change", () => console.log(select.value));
```

## checkbox-base

`nlcCheckboxBase` (extends form-control) is the behaviour of `nlc-checkbox`,
`nlc-switch` and `nlc-chip`: `checked` (reflected) and `indeterminate`
(reflected), both `boolean`. The control submits `value` (default `"on"`)
when checked.

## checkbox-group-base

`nlcCheckboxGroupBase` (extends form-control, value `string[]`) is the
behaviour of `nlc-checkbox-group` and `nlc-chip-group`: its `value` is the
array of the checked children's values (`value` attribute as a JSON array),
it submits one form entry per value under `name`, and `required` means at
least one. Children should not have their own `name`.

## button-base

`nlcButtonBase` is the behaviour of `nlc-button` and `nlc-icon-button`.
Inside a `<form>`, `type="submit"` and `type="reset"` work like native
buttons; with `href` the control renders an `<a>`.

| Property   | Attribute              | Type                              |
| ---------- | ---------------------- | --------------------------------- |
| `variant`  | `variant` (reflected)  | `string`                          |
| `disabled` | `disabled` (reflected) | `boolean`                         |
| `loading`  | `loading` (reflected)  | `boolean`                         |
| `type`     | `type`                 | `"button" \| "submit" \| "reset"` |
| `href`     | `href`                 | `string`                          |
| `target`   | `target`               | `string`                          |
| `name`     | `name`                 | `string`                          |
| `value`    | `value`                | `string`                          |

## Common attributes

Most components accept `color` (`primary`, `neutral`, `success`, `warning`,
`danger`, `info`), `size` (`xs`…`xl`), `radius` and `variant`. Titles use
`heading` (never `title`); boolean attributes that default to true are turned
off with `="false"` (`with-close-button="false"`). User-facing default texts
(labels, `aria-label`s) are English, translatable app-wide with `setStrings()`
(see [Strings](README.md#strings-i18n)), and can be replaced per instance
through attributes or slots.

## Box style props

`nlc-box` and the layout components (`stack`, `group`, `flex`, `grid`,
`center`, `container`, `paper`, `text`…) accept style props, implemented as
CSS attribute selectors (no JavaScript cost):

| Attributes                              | Values                                                                                                    | CSS                                      |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `p`, `px`, `py`, `pt`, `pb`, `pl`, `pr` | `0`, `xs`, `sm`, `md`, `lg`, `xl`                                                                         | padding (`--nlc-space-*`)                |
| `m`, `mx`, `my`, `mt`, `mb`, `ml`, `mr` | `0`, `xs`, `sm`, `md`, `lg`, `xl`                                                                         | margin                                   |
| `bg`                                    | `surface`, `bg`, `<color>`, `<color>-light`                                                               | background (and readable text on colors) |
| `radius`, `shadow`                      | `xs`…`xl`                                                                                                 | `--nlc-radius-*`, `--nlc-shadow-*`       |
| `gap` (layouts)                         | `0`, `xs`…`xl`                                                                                            | flex/grid gap                            |
| `align`, `justify` (flex layouts)       | `start`, `center`, `end`, `stretch`, `baseline` / `start`, `center`, `end`, `between`, `around`, `evenly` | alignment                                |

Responsive variants are mobile first, with the breakpoints `sm` 576px, `md`
768px, `lg` 992px, `xl` 1200px: `gap-md="xl"`, `cols-md="3"`,
`direction-md="row"`. Arbitrary values go in the normal `style` attribute.

```html
<nlc-stack gap="sm" gap-md="lg" p="md" bg="surface" radius="md">
  <nlc-group justify="between">
    <nlc-title order="3">Quotes</nlc-title>
    <nlc-button size="sm">New</nlc-button>
  </nlc-group>
  <nlc-grid cols="1" cols-md="3">…</nlc-grid>
</nlc-stack>
```
