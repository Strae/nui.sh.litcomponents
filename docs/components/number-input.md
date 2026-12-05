# `<nlc-number-input>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/number-input";
```

Numeric field with steppers, keyboard support (↑/↓, Shift = ×10), clamping and precision.
Uses a text input with numeric keyboard on mobile (`inputmode="decimal"`).

Attributes: all field attributes plus `min`, `max`, `step` (default 1), `precision`
(decimals), `hide-controls`, `allow-negative` (default true), `clamp` (`blur|none`),
`placeholder`, `variant`, `radius`.
`value` is a string (`""` = empty); `valueAsNumber` gives the number.
By default the field is compact enough for about five digits and a decimal separator, can be resized horizontally, and uses the selected theme's monospace font. The default width, minimum and maximum can be overridden with `--nlc-number-input-width`, `--nlc-number-input-min-width` and `--nlc-number-input-max-width`.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property        | Attribute             | Type                                  | Default     | Description |
| --------------- | --------------------- | ------------------------------------- | ----------- | ----------- |
| `min`           | `min`                 | `number \| undefined`                 |             |             |
| `max`           | `max`                 | `number \| undefined`                 |             |             |
| `step`          | `step`                | `number`                              | `1`         |             |
| `precision`     | `precision`           | `number \| undefined`                 |             |             |
| `hideControls`  | `hide-controls`       | `boolean`                             | `false`     |             |
| `allowNegative` | `allow-negative`      | `boolean`                             | `true`      |             |
| `clamp`         | `clamp`               | `"blur" \| "none"`                    | `"blur"`    |             |
| `placeholder`   | `placeholder`         | `string`                              | `""`        |             |
| `variant`       | `variant` (reflected) | `"default" \| "filled" \| "unstyled"` | `"default"` |             |
| `radius`        | `radius` (reflected)  | `string \| undefined`                 |             |             |
| `valueAsNumber` | —                     |                                       |             |             |

## Methods

| Method             | Description                                 |
| ------------------ | ------------------------------------------- |
| `increment(steps)` | Adds `steps` × step to the value (clamped). |
| `decrement(steps)` |                                             |

## Events

| Name     | Description                                                                                                                       |
| -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `input`  | On every edit and step.                                                                                                           |
| `change` | After a stepper or ↑/↓ step, and on blur when the value differs from the one at focus (typed or normalized), like a native input. |

## Slots

| Name                                                        | Description                                               |
| ----------------------------------------------------------- | --------------------------------------------------------- |
| `label`, `helper`, `error`, `left-section`, `right-section` |                                                           |
| `badge`                                                     | Badge at the end of the label row (e.g. "Auto-generated") |

## CSS parts

| Name                                                                             | Description |
| -------------------------------------------------------------------------------- | ----------- |
| `root`, `label`, `wrapper`, `input`, `helper`, `error`, `increment`, `decrement` |             |

## Example

Adapted from `src/components/number-input/number-input.demo.html`, texts in English (run `npm run dev`, then `?only=number-input`):

```html
<nlc-grid cols="1" cols-md="3">
  <nlc-number-input
    label="Quantity"
    min="0"
    max="10"
    value="1"
  ></nlc-number-input>
  <nlc-number-input label="Price" precision="2" step="0.5" value="9.99">
    <span slot="left-section">€</span>
  </nlc-number-input>
  <nlc-number-input
    label="Without controls"
    hide-controls
    placeholder="0"
  ></nlc-number-input>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
