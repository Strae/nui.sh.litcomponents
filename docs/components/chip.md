# `<nlc-chip>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/chip";
```

Registers `<nlc-chip>`, `<nlc-chip-group>`.

Toggleable chip (a checkbox with a pill look). Same API as `nlc-checkbox`.

Attributes: `checked`, `value`, `name`, `disabled`, `variant` (`outline|filled|light`),
`color`, `size`, `radius` (default `full`).

Extends `nlcCheckboxBase`: it also has the [inherited properties](../Base-classes.md#checkbox-base).

## Properties

| Property  | Attribute             | Type                               | Default     | Description |
| --------- | --------------------- | ---------------------------------- | ----------- | ----------- |
| `variant` | `variant` (reflected) | `"outline" \| "filled" \| "light"` | `"outline"` |             |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `change`, `input` |             |

## Slots

| Name      | Description                                   |
| --------- | --------------------------------------------- |
| (default) | Chip label                                    |
| `icon`    | Icon shown when checked (default: check mark) |

## CSS parts

| Name                     | Description |
| ------------------------ | ----------- |
| `input`, `label`, `icon` |             |

## CSS custom properties

| Name                                                                             | Description                                                                         |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `--nlc-chip-height`, `--nlc-chip-padding-x`, `--nlc-chip-radius`, `--nlc-accent` | Height defaults to 85% of the control height of `size`; padding follows the height. |

## `<nlc-chip-group>`

Group of chips. Single selection by default; add `multiple` for many.
`value` is always an array of selected values (at most one without `multiple`).

Attributes: everything from `nlc-checkbox-group` plus `multiple`.

Extends `nlcCheckboxGroupBase`: it also has the [inherited properties](../Base-classes.md#checkbox-group-base).

### Properties

| Property      | Attribute  | Type      | Default        | Description |
| ------------- | ---------- | --------- | -------------- | ----------- |
| `multiple`    | `multiple` | `boolean` | `false`        |             |
| `orientation` | —          | `string`  | `"horizontal"` |             |

### Slots

| Name      | Description         |
| --------- | ------------------- |
| (default) | `nlc-chip` elements |

## Example

Adapted from `src/components/chip/chip.demo.html`, texts in English (run `npm run dev`, then `?only=chip`):

```html
<nlc-group>
  <nlc-chip checked>Outline</nlc-chip>
  <nlc-chip checked variant="filled">Filled</nlc-chip>
  <nlc-chip checked variant="light" color="success">Light</nlc-chip>
  <nlc-chip>Not selected</nlc-chip>
</nlc-group>
<nlc-chip-group label="Single choice" name="single" value='["react"]'>
  <nlc-chip value="react">React</nlc-chip>
  <nlc-chip value="lit">Lit</nlc-chip>
  <nlc-chip value="vue">Vue</nlc-chip>
</nlc-chip-group>
<nlc-chip-group label="Multiple choice" name="multi" multiple value='["a","c"]'>
  <nlc-chip value="a" variant="filled">A</nlc-chip>
  <nlc-chip value="b" variant="filled">B</nlc-chip>
  <nlc-chip value="c" variant="filled">C</nlc-chip>
</nlc-chip-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
