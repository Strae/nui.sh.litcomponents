# `<nlc-textarea>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/textarea";
```

Multi-line text field, with optional auto-size and JSON mode.

Attributes: all field attributes (`label`, `helper`, `error`, `order`, `size`, `radius`,
`variant`, `required`, `disabled`, `readonly`, `placeholder`...) plus `rows`,
`autosize` (grows with content between `min-rows` and `max-rows`),
`resize` (`none|vertical|both`), `maxlength`,
`format="json"` (validates JSON and pretty-prints it on blur, indent `json-indent`).

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property      | Attribute              | Type                                  | Default     | Description |
| ------------- | ---------------------- | ------------------------------------- | ----------- | ----------- |
| `placeholder` | `placeholder`          | `string`                              | `""`        |             |
| `variant`     | `variant` (reflected)  | `"default" \| "filled" \| "unstyled"` | `"default"` |             |
| `radius`      | `radius` (reflected)   | `string \| undefined`                 |             |             |
| `rows`        | `rows`                 | `number`                              | `3`         |             |
| `autosize`    | `autosize` (reflected) | `boolean`                             | `false`     |             |
| `minRows`     | `min-rows`             | `number`                              | `2`         |             |
| `maxRows`     | `max-rows`             | `number \| undefined`                 |             |             |
| `maxlength`   | `maxlength`            | `number \| undefined`                 |             |             |
| `format`      | `format` (reflected)   | `"json" \| undefined`                 |             |             |
| `jsonIndent`  | `json-indent`          | `number`                              | `2`         |             |
| `textarea`    | —                      |                                       |             |             |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `input`, `change` |             |

## Slots

| Name                                                        | Description                                               |
| ----------------------------------------------------------- | --------------------------------------------------------- |
| `label`, `helper`, `error`, `left-section`, `right-section` |                                                           |
| `badge`                                                     | Badge at the end of the label row (e.g. "Auto-generated") |

## CSS parts

| Name                                                   | Description |
| ------------------------------------------------------ | ----------- |
| `root`, `label`, `wrapper`, `input`, `helper`, `error` |             |

## Example

Adapted from `src/components/textarea/textarea.demo.html`, texts in English (run `npm run dev`, then `?only=textarea`):

```html
<nlc-grid cols="1" cols-md="2">
  <nlc-textarea
    label="Note"
    helper="At most 200 characters"
    maxlength="200"
    placeholder="Write..."
  ></nlc-textarea>
  <nlc-textarea
    label="Autosize (2–6 rows)"
    autosize
    min-rows="2"
    max-rows="6"
    placeholder="Write on several lines"
  ></nlc-textarea>
  <nlc-textarea
    label="JSON"
    format="json"
    autosize
    value='{"a":1,"b":[1,2]}'
    helper="Formatted when leaving the field"
  ></nlc-textarea>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
