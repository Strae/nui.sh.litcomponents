# `<nlc-text-input>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/text-input";
```

Text field. Parts (label / input / helper / error) are rendered in the order given by
`order`, so DOM, tab and screen-reader order follow what is visible; each part can be
replaced through its slot.

Attributes: `label`, `helper`, `error`, `order`, `type` (`text|email|password|search|tel|url`),
`placeholder`, `value`, `name`, `required`, `disabled`, `readonly`, `size`, `radius`,
`variant` (`default|filled|unstyled|underline`), `clearable`, `mask`, `autocomplete`, `inputmode`,
`minlength`, `maxlength`, `pattern`, `visibility-toggle` (password, default on).

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property           | Attribute             | Type                                  | Default     | Description                                                     |
| ------------------ | --------------------- | ------------------------------------- | ----------- | --------------------------------------------------------------- |
| `type`             | `type`                | `string`                              | `"text"`    |                                                                 |
| `placeholder`      | `placeholder`         | `string`                              | `""`        |                                                                 |
| `variant`          | `variant` (reflected) | `"default" \| "filled" \| "unstyled"` | `"default"` |                                                                 |
| `radius`           | `radius` (reflected)  | `string \| undefined`                 |             |                                                                 |
| `clearable`        | `clearable`           | `boolean`                             | `false`     |                                                                 |
| `mask`             | `mask`                | `string \| undefined`                 |             |                                                                 |
| `autocomplete`     | `autocomplete`        | `string \| undefined`                 |             |                                                                 |
| `inputmode`        | `inputmode`           | `string \| undefined`                 |             |                                                                 |
| `minlength`        | `minlength`           | `number \| undefined`                 |             |                                                                 |
| `maxlength`        | `maxlength`           | `number \| undefined`                 |             |                                                                 |
| `pattern`          | `pattern`             | `string \| undefined`                 |             |                                                                 |
| `visibilityToggle` | `visibility-toggle`   | `boolean`                             | `true`      |                                                                 |
| `input`            | —                     |                                       |             | The native input, e.g. for `select()` or `setSelectionRange()`. |

## Events

| Name              | Description        |
| ----------------- | ------------------ |
| `input`, `change` | Like native inputs |

## Slots

| Name                            | Description                                               |
| ------------------------------- | --------------------------------------------------------- |
| `label`, `helper`, `error`      | Replace the corresponding text                            |
| `left-section`, `right-section` | Content inside the input box (leading icon, units...)     |
| `badge`                         | Badge at the end of the label row (e.g. "Auto-generated") |

## CSS parts

| Name                                                                                   | Description |
| -------------------------------------------------------------------------------------- | ----------- |
| `root`, `label`, `label-row`, `wrapper`, `input`, `helper`, `error`, `clear`, `toggle` |             |

## CSS custom properties

| Name                                                                                   | Description                                                                |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `--nlc-input-bg`, `--nlc-input-color`, `--nlc-input-border-color`                      | The border defaults to the theme `input` color.                            |
| `--nlc-input-radius`, `--nlc-input-height`, `--nlc-input-padding-x`, `--nlc-input-gap` |                                                                            |
| `--nlc-input-border-width`                                                             | border width shorthand (default `1px`; `0 0 1px` gives the underline look) |
| `--nlc-input-label-transform`, `-tracking`, `-size`                                    | label style (default none / normal / small)                                |

## Example

Adapted from `src/components/text-input/text-input.demo.html`, texts in English (run `npm run dev`, then `?only=text-input`):

```html
<nlc-grid cols="1" cols-md="2" gap="md">
  <nlc-text-input
    label="Email"
    type="email"
    helper="We do not share it"
    placeholder="you@example.com"
    required
  ></nlc-text-input>
  <nlc-text-input
    order="helper label input"
    label="Custom order"
    helper="Helper before the label"
  ></nlc-text-input>
  <nlc-text-input
    label="Error"
    error="Invalid value"
    value="abc"
  ></nlc-text-input>
  <nlc-text-input
    label="Password"
    type="password"
    value="secret"
  ></nlc-text-input>
  <nlc-text-input
    label="Phone mask"
    mask="(999) 999-9999"
    placeholder="(000) 000-0000"
    inputmode="tel"
  ></nlc-text-input>
  <nlc-text-input label="Clearable + sections" clearable value="Clear me">
    <span slot="left-section">🔍</span>
  </nlc-text-input>
  <nlc-text-input
    label="Filled variant"
    variant="filled"
    placeholder="filled"
  ></nlc-text-input>
  <nlc-text-input
    label="Size lg, radius xl"
    size="lg"
    radius="xl"
  ></nlc-text-input>
  <nlc-text-input disabled label="Disabled" value="Read-only"></nlc-text-input>
  <nlc-text-input placeholder="Label via slot">
    <span slot="label">Label <b>custom</b> via slot</span>
  </nlc-text-input>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.

### Document forms (underline, leading icon, badge, disabled)

```html
<nlc-text-input
  variant="underline"
  label="Invoice number"
  value="INV-2026-001"
  disabled
>
  <nlc-badge slot="badge" size="xs" variant="light" color="success"
    >Auto-generated</nlc-badge
  >
</nlc-text-input>
<nlc-text-input
  variant="underline"
  label="Customer"
  placeholder="Search customer"
>
  <span slot="left-section" aria-hidden="true">🔍</span>
</nlc-text-input>
```
