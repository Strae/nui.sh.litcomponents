# `<nlc-color-picker>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/color-picker";
```

Inline color picker: saturation/brightness area, hue and alpha sliders, swatches and
eyedropper (where the browser supports the EyeDropper API). Every part is keyboard
operable (arrows, Shift = ×10).

Attributes: `value` (any CSS color; emitted in `format`), `format`
(`hex|hexa|rgb|rgba|hsl|hsla`, default `hex`; alpha slider for the `*a` formats),
`swatches` (JSON array of colors), `swatches-per-row` (7), `with-picker`
(default true; `false` = swatches only), `with-eye-dropper` (default true),
`full-width`, `name`, `disabled`.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property         | Attribute          | Type          | Default     | Description |
| ---------------- | ------------------ | ------------- | ----------- | ----------- |
| `format`         | `format`           | `ColorFormat` | `"hex"`     |             |
| `swatches`       | `swatches`         | `string[]`    | `[]`        |             |
| `swatchesPerRow` | `swatches-per-row` | `number`      | `7`         |             |
| `withPicker`     | `with-picker`      | `boolean`     |             |             |
| `withEyeDropper` | `with-eye-dropper` | `boolean`     |             |             |
| `value`          | —                  | `string`      | `"#228be6"` |             |

## Events

| Name     | Description               |
| -------- | ------------------------- |
| `input`  | While dragging            |
| `change` | When a color is committed |

## CSS parts

| Name                                                                        | Description |
| --------------------------------------------------------------------------- | ----------- |
| `saturation`, `hue`, `alpha`, `swatches`, `swatch`, `eyedropper`, `preview` |             |

## CSS custom properties

| Name                                                                    | Description |
| ----------------------------------------------------------------------- | ----------- |
| `--nlc-color-picker-width (240px)`, `--nlc-color-picker-height (140px)` |             |

## Example

Adapted from `src/components/color-picker/color-picker.demo.html`, texts in English (run `npm run dev`, then `?only=color-picker`):

```html
<nlc-group align="start" gap="xl">
  <nlc-stack gap="xs">
    <nlc-color-picker
      id="cp"
      value="#7950f2"
      swatches='["#fa5252","#e64980","#be4bdb","#7950f2","#4c6ef5","#228be6","#15aabf","#12b886","#40c057","#82c91e","#fab005","#fd7e14","#868e96","#212529"]'
    ></nlc-color-picker>
    <nlc-code id="cp-out">#7950f2</nlc-code>
  </nlc-stack>
  <nlc-color-picker
    format="rgba"
    value="rgba(18, 184, 134, 0.6)"
  ></nlc-color-picker>
  <nlc-color-picker
    with-picker="false"
    swatches-per-row="5"
    swatches='["#fa5252","#fd7e14","#fab005","#40c057","#228be6","#7950f2","#e64980","#868e96","#000000","#ffffff"]'
    style="--nlc-color-picker-width: 180px"
  ></nlc-color-picker>
</nlc-group>
<script>
  const cp = document.getElementById("cp");
  cp.addEventListener(
    "input",
    () => (document.getElementById("cp-out").textContent = cp.value),
  );
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
