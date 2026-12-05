# `<nlc-color-input>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/color-input";
```

Text field for colors with a preview swatch and a picker in a dropdown.
Typed values are validated and normalized to `format` on blur.

Attributes: all field attributes plus `value`, `format` (`hex|hexa|rgb|rgba|hsl|hsla`),
`swatches` (JSON array), `swatches-per-row`, `with-picker` (default true),
`disallow-input` (only the picker can set it), `close-on-swatch-click`,
`with-preview` (default true), `placeholder`, `variant`, `radius`.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property             | Attribute                     | Type                  | Default     | Description |
| -------------------- | ----------------------------- | --------------------- | ----------- | ----------- |
| `format`             | `format`                      | `ColorFormat`         | `"hex"`     |             |
| `swatches`           | `swatches`                    | `string[]`            | `[]`        |             |
| `swatchesPerRow`     | `swatches-per-row`            | `number`              | `7`         |             |
| `withPicker`         | `with-picker`                 | `boolean`             |             |             |
| `withPreview`        | `with-preview`                | `boolean`             |             |             |
| `disallowInput`      | `disallow-input`              | `boolean`             |             |             |
| `closeOnSwatchClick` | `close-on-swatch-click`       | `boolean`             |             |             |
| `placeholder`        | `placeholder`                 | `string`              | `""`        |             |
| `variant`            | `variant` (reflected)         | `string`              | `"default"` |             |
| `radius`             | `radius` (reflected)          | `string \| undefined` |             |             |
| `dropdownOpened`     | `dropdown-opened` (reflected) | `boolean`             |             |             |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `input`, `change` |             |

## Slots

| Name                                        | Description |
| ------------------------------------------- | ----------- |
| `label`, `helper`, `error`, `right-section` |             |

## CSS parts

| Name                                                                          | Description |
| ----------------------------------------------------------------------------- | ----------- |
| `root`, `label`, `wrapper`, `input`, `preview`, `helper`, `error`, `dropdown` |             |

## Example

Adapted from `src/components/color-input/color-input.demo.html`, texts in English (run `npm run dev`, then `?only=color-input`):

```html
<nlc-grid cols="1" cols-md="2">
  <nlc-color-input
    label="Brand color"
    value="#228be6"
    swatches='["#fa5252","#40c057","#228be6","#7950f2","#fab005","#212529","#868e96"]'
    close-on-swatch-click
  ></nlc-color-input>
  <nlc-color-input
    label="With transparency (rgba)"
    format="rgba"
    value="rgba(250, 82, 82, 0.5)"
  ></nlc-color-input>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
