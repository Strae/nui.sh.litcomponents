# `<nlc-slider>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/slider";
```

Slider for a single value, or a range with `range` (two thumbs, `value="20,80"`).
Pointer (mouse/touch) and keyboard (arrows, PageUp/Down, Home/End) support.

Attributes: `value`, `min` (0), `max` (100), `step` (1), `range`, `min-range`
(range: minimum distance), `marks` (JSON `[{ value, label }]`), `restrict-to-marks`,
`label-always-on`, `name`, `disabled`, `color`, `size` (track thickness `xs..xl`).
Property `labelFormatter: (v) => string` customizes the thumb label.

Form value: the number, or two entries under `name` for a range.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property          | Attribute           | Type                    | Default | Description |
| ----------------- | ------------------- | ----------------------- | ------- | ----------- |
| `min`             | `min`               | `number`                | `0`     |             |
| `max`             | `max`               | `number`                | `100`   |             |
| `step`            | `step`              | `number`                | `1`     |             |
| `range`           | `range` (reflected) | `boolean`               | `false` |             |
| `minRange`        | `min-range`         | `number`                | `0`     |             |
| `marks`           | `marks`             | `SliderMark[]`          | `[]`    |             |
| `restrictToMarks` | `restrict-to-marks` | `boolean`               | `false` |             |
| `labelFormatter`  | —                   | `(v: number) => string` |         |             |
| `value`           | `value`             | `number`                | `0`     |             |

## Events

| Name     | Description               |
| -------- | ------------------------- |
| `input`  | While dragging            |
| `change` | When the interaction ends |

## CSS parts

| Name                                                           | Description |
| -------------------------------------------------------------- | ----------- |
| `root`, `track`, `bar`, `thumb`, `label`, `mark`, `mark-label` |             |

## CSS custom properties

| Name                                                          | Description |
| ------------------------------------------------------------- | ----------- |
| `--nlc-slider-track`, `--nlc-slider-thumb-bg`, `--nlc-accent` |             |

## Example

Adapted from `src/components/slider/slider.demo.html`, texts in English (run `npm run dev`, then `?only=slider`):

```html
<nlc-slider value="40" aria-label="Volume"></nlc-slider>
<nlc-slider
  range
  value="20,70"
  min-range="10"
  color="success"
  aria-label="Price"
></nlc-slider>
<nlc-slider
  value="50"
  step="25"
  size="lg"
  restrict-to-marks
  marks='[{"value":0,"label":"0%"},{"value":25,"label":"25%"},{"value":50,"label":"50%"},{"value":75,"label":"75%"},{"value":100,"label":"100%"}]'
  aria-label="Percent"
></nlc-slider>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
