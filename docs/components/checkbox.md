# `<nlc-checkbox>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/checkbox";
```

Registers `<nlc-checkbox>`, `<nlc-checkbox-group>`.

Checkbox built on a native `<input type="checkbox">` (native semantics and keyboard).
Submits `value` (default `"on"`) when checked.

Attributes: `checked`, `indeterminate`, `value`, `name`, `label`, `helper`, `error`,
`required`, `disabled`, `color`, `size` (`xs..xl`), `label-position` (`right|left`).

Extends `nlcCheckboxBase`: it also has the [inherited properties](../Base-classes.md#checkbox-base).

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

## Events

| Name              | Description |
| ----------------- | ----------- |
| `change`, `input` |             |

## Slots

| Name                       | Description                    |
| -------------------------- | ------------------------------ |
| `label`, `helper`, `error` | Replace the corresponding text |
| `icon`                     | Custom check icon              |

## CSS parts

| Name                                                | Description |
| --------------------------------------------------- | ----------- |
| `root`, `input`, `icon`, `label`, `helper`, `error` |             |

## CSS custom properties

| Name                                                                   | Description |
| ---------------------------------------------------------------------- | ----------- |
| `--nlc-checkbox-radius`, `--nlc-checkbox-border-color`, `--nlc-accent` |             |

## `<nlc-checkbox-group>`

Groups checkboxes (or switches) with a shared label/helper/error. Its `value` is the
array of checked children's values; it submits one form entry per value under `name`.
Children should not have their own `name`.

Attributes: `name`, `label`, `helper`, `error`, `order`, `required` (at least one),
`disabled`, `orientation` (`vertical|horizontal`), `value` (JSON array).

Extends `nlcCheckboxGroupBase`: it also has the [inherited properties](../Base-classes.md#checkbox-group-base).

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

### Events

| Name     | Description                |
| -------- | -------------------------- |
| `change` | When the selection changes |

### Slots

| Name                       | Description           |
| -------------------------- | --------------------- |
| (default)                  | Checkboxes / switches |
| `label`, `helper`, `error` |                       |

### CSS parts

| Name                                        | Description |
| ------------------------------------------- | ----------- |
| `root`, `label`, `items`, `helper`, `error` |             |

## Example

Adapted from `src/components/checkbox/checkbox.demo.html`, texts in English (run `npm run dev`, then `?only=checkbox`):

```html
<nlc-checkbox
  label="I accept the terms"
  helper="Required to continue"
  required
></nlc-checkbox>
<nlc-group>
  <nlc-checkbox checked label="Checked"></nlc-checkbox>
  <nlc-checkbox indeterminate label="Indeterminate"></nlc-checkbox>
  <nlc-checkbox
    checked
    color="success"
    size="lg"
    label="Success lg"
  ></nlc-checkbox>
  <nlc-checkbox disabled label="Disabled"></nlc-checkbox>
  <nlc-checkbox label-position="left" label="Label on the left"></nlc-checkbox>
</nlc-group>
<nlc-checkbox-group
  label="Favourite frameworks"
  helper="Choose at least one"
  name="fw"
  value='["lit"]'
  orientation="horizontal"
>
  <nlc-checkbox value="lit" label="Lit"></nlc-checkbox>
  <nlc-checkbox value="vue" label="Vue"></nlc-checkbox>
  <nlc-checkbox value="svelte" label="Svelte"></nlc-checkbox>
</nlc-checkbox-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
