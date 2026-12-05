# `<nlc-pin-input>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/pin-input";
```

PIN / OTP code input: one box per character, with paste distribution, auto-advance,
Backspace/arrow navigation and SMS autofill (`otp`).

Attributes: `length` (4), `type` (`number|alphanumeric`), `mask` (hide characters),
`otp` (`autocomplete="one-time-code"`), `placeholder` (default ○), plus field
attributes (`label`, `helper`, `error`, `order`, `required`, `disabled`, `size`,
`radius`, `variant`, `name`).

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property      | Attribute             | Type                         | Default     | Description |
| ------------- | --------------------- | ---------------------------- | ----------- | ----------- |
| `length`      | `length`              | `number`                     | `4`         |             |
| `type`        | `type`                | `"number" \| "alphanumeric"` | `"number"`  |             |
| `mask`        | `mask`                | `boolean`                    |             |             |
| `otp`         | `otp`                 | `boolean`                    |             |             |
| `placeholder` | `placeholder`         | `string`                     | `"○"`       |             |
| `variant`     | `variant` (reflected) | `"default" \| "filled"`      | `"default"` |             |
| `radius`      | `radius` (reflected)  | `string \| undefined`        |             |             |

## Methods

| Method            | Description |
| ----------------- | ----------- |
| `focus(options?)` |             |

## Events

| Name              | Description                                    |
| ----------------- | ---------------------------------------------- |
| `input`, `change` |                                                |
| `nlc-complete`    | When all boxes are filled, `detail: { value }` |

## CSS parts

| Name                                              | Description |
| ------------------------------------------------- | ----------- |
| `root`, `label`, `pins`, `pin`, `helper`, `error` |             |

## CSS custom properties

| Name                  | Description |
| --------------------- | ----------- |
| `--nlc-pin-input-gap` |             |

## Example

Adapted from `src/components/pin-input/pin-input.demo.html`, texts in English (run `npm run dev`, then `?only=pin-input`):

```html
<nlc-group align="start" gap="xl">
  <nlc-pin-input
    label="OTP code"
    otp
    length="6"
    helper="Sent by SMS"
  ></nlc-pin-input>
  <nlc-pin-input label="Masked PIN" mask variant="filled"></nlc-pin-input>
  <nlc-pin-input
    label="Alphanumeric"
    type="alphanumeric"
    length="5"
    size="sm"
  ></nlc-pin-input>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
