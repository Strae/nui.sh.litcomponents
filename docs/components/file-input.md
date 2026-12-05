# `<nlc-file-input>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/file-input";
```

Registers `<nlc-file-input>`, `<nlc-file-button>`.

File picker styled as a field. Supports drag & drop on the field.
`value` is the `File[]` selection; files are submitted with the form under `name`.

Attributes: all field attributes plus `accept`, `multiple`, `capture`, `clearable`,
`placeholder`, `variant`, `radius`.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property      | Attribute             | Type                                  | Default     | Description |
| ------------- | --------------------- | ------------------------------------- | ----------- | ----------- |
| `accept`      | `accept`              | `string \| undefined`                 |             |             |
| `multiple`    | `multiple`            | `boolean`                             |             |             |
| `capture`     | `capture`             | `string \| undefined`                 |             |             |
| `clearable`   | `clearable`           | `boolean`                             |             |             |
| `placeholder` | `placeholder`         | `string`                              | `""`        |             |
| `variant`     | `variant` (reflected) | `"default" \| "filled" \| "unstyled"` | `"default"` |             |
| `radius`      | `radius` (reflected)  | `string \| undefined`                 |             |             |
| `value`       | —                     | `array`                               | `[]`        |             |

## Methods

| Method   | Description                   |
| -------- | ----------------------------- |
| `open()` | Opens the system file picker. |

## Events

| Name     | Description       |
| -------- | ----------------- |
| `change` | Selection changed |

## Slots

| Name                                                        | Description |
| ----------------------------------------------------------- | ----------- |
| `label`, `helper`, `error`, `left-section`, `right-section` |             |

## CSS parts

| Name                                                            | Description |
| --------------------------------------------------------------- | ----------- |
| `root`, `label`, `wrapper`, `input`, `helper`, `error`, `clear` |             |

## `<nlc-file-button>`

Turns any slotted element (usually a button) into a file picker trigger.
Not a form field: listen to `change` and read `files`.

Attributes: `accept`, `multiple`, `capture`, `disabled`.

### Properties

| Property   | Attribute              | Type                  | Default | Description          |
| ---------- | ---------------------- | --------------------- | ------- | -------------------- |
| `accept`   | `accept`               | `string \| undefined` |         |                      |
| `multiple` | `multiple`             | `boolean`             |         |                      |
| `capture`  | `capture`              | `string \| undefined` |         |                      |
| `disabled` | `disabled` (reflected) | `boolean`             |         |                      |
| `files`    | —                      | `File[]`              | `[]`    | Last selected files. |

### Methods

| Method   | Description |
| -------- | ----------- |
| `open()` |             |

### Events

| Name     | Description         |
| -------- | ------------------- |
| `change` | `detail: { files }` |

### Slots

| Name      | Description |
| --------- | ----------- |
| (default) | The trigger |

## Example

Adapted from `src/components/file-input/file-input.demo.html`, texts in English (run `npm run dev`, then `?only=file-input`):

```html
<nlc-grid cols="1" cols-md="2">
  <nlc-file-input
    label="Résumé"
    placeholder="Choose or drop a file"
    accept=".pdf"
    clearable
    helper="PDF only"
  ></nlc-file-input>
  <nlc-file-input
    label="Photos"
    placeholder="Several files"
    multiple
    accept="image/*"
    clearable
  ></nlc-file-input>
</nlc-grid>
<nlc-group>
  <nlc-file-button id="fb" accept="image/*">
    <nlc-button variant="light">Upload image</nlc-button>
  </nlc-file-button>
  <nlc-text id="fb-out" size="sm" c="dimmed">No file</nlc-text>
</nlc-group>
<script>
  document.getElementById("fb").addEventListener("change", (e) => {
    document.getElementById("fb-out").textContent =
      e.detail.files.map((f) => f.name).join(", ") || "No file";
  });
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
