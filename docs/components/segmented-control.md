# `<nlc-segmented-control>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/segmented-control";
```

Segmented control (toggle group): one choice among a few, with an animated indicator.
Built on native radio inputs (keyboard arrows, form submission).

Attributes: `data` (JSON array of strings or `{ value, label, disabled }`), `value`,
`name`, `color` (colored indicator), `size`, `radius`, `full-width`,
`orientation` (`horizontal|vertical`), `disabled`, `readonly`.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property      | Attribute                 | Type                         | Default        | Description |
| ------------- | ------------------------- | ---------------------------- | -------------- | ----------- |
| `data`        | `data`                    | `SegmentItem[]`              | `[]`           |             |
| `orientation` | `orientation` (reflected) | `"horizontal" \| "vertical"` | `"horizontal"` |             |
| `role`        | —                         | `string`                     | `"radiogroup"` |             |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `change`, `input` |             |

## CSS parts

| Name                          | Description |
| ----------------------------- | ----------- |
| `track`, `indicator`, `label` |             |

## CSS custom properties

| Name                                                                                                | Description |
| --------------------------------------------------------------------------------------------------- | ----------- |
| `--nlc-segmented-control-bg`, `--nlc-segmented-control-indicator`, `--nlc-segmented-control-radius` |             |

## Example

Adapted from `src/components/segmented-control/segmented-control.demo.html`, texts in English (run `npm run dev`, then `?only=segmented-control`):

```html
<nlc-segmented-control
  data='["Day", "Week", "Month", "Year"]'
  value="Week"
></nlc-segmented-control>
<nlc-segmented-control
  color="primary"
  radius="full"
  data='[{"value":"lit","label":"Lit"},{"value":"vue","label":"Vue"},{"value":"ng","label":"Angular","disabled":true}]'
></nlc-segmented-control>
<nlc-segmented-control
  full-width
  size="md"
  data='["List", "Grid"]'
></nlc-segmented-control>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
