# `<nlc-native-select>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/native-select";
```

Select based on the native `<select>` (best on mobile: uses the OS picker).
Options come from `data` (property or JSON attribute) or from light-DOM
`<option>` / `<optgroup>` children.

Attributes: all field attributes plus `data`, `placeholder` (adds an empty disabled
option), `variant`, `radius`.

Without a `label`, an `aria-label` on the element is forwarded to the inner `<select>` as its accessible name.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

The selected label stays on one line: a long one is cut with an ellipsis.

## Properties

| Property      | Attribute             | Type                                  | Default     | Description |
| ------------- | --------------------- | ------------------------------------- | ----------- | ----------- |
| `data`        | `data`                | `SelectItem[] \| undefined`           |             |             |
| `placeholder` | `placeholder`         | `string`                              | `""`        |             |
| `variant`     | `variant` (reflected) | `"default" \| "filled" \| "unstyled"` | `"default"` |             |
| `radius`      | `radius` (reflected)  | `string \| undefined`                 |             |             |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `input`, `change` |             |

## Slots

| Name                                       | Description                                                |
| ------------------------------------------ | ---------------------------------------------------------- |
| (default)                                  | `<option>` / `<optgroup>` elements (alternative to `data`) |
| `label`, `helper`, `error`, `left-section` |                                                            |
| `badge`                                    | Badge at the end of the label row (e.g. "Auto-generated")  |

## CSS parts

| Name                                                              | Description |
| ----------------------------------------------------------------- | ----------- |
| `root`, `label`, `wrapper`, `input`, `helper`, `error`, `chevron` |             |

## Example

Adapted from `src/components/native-select/native-select.demo.html`, texts in English (run `npm run dev`, then `?only=native-select`):

```html
<nlc-grid cols="1" cols-md="2">
  <nlc-native-select
    label="Framework"
    placeholder="Choose..."
    data='["Lit", "React", "Vue", "Svelte"]'
    required
  ></nlc-native-select>
  <nlc-native-select
    label="From child options"
    helper="Options in the light DOM"
  >
    <optgroup label="Frontend">
      <option value="lit" selected>Lit</option>
      <option value="vue">Vue</option>
    </optgroup>
    <option value="node">Node</option>
  </nlc-native-select>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
