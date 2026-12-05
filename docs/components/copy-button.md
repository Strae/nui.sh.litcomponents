# `<nlc-copy-button>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/copy-button";
```

Copies `value` to the clipboard when its content is clicked, and reflects `copied`
for `timeout` ms (style with `[copied]` or use the `copied` slot).
Without slotted content it renders a small icon button.

Attributes: `value`, `timeout` (ms, default 1500), `label` / `copied-label`
(accessible names / visible texts).

## Properties

| Property      | Attribute            | Type      | Default    | Description                                                                         |
| ------------- | -------------------- | --------- | ---------- | ----------------------------------------------------------------------------------- |
| `value`       | `value`              | `string`  | `""`       |                                                                                     |
| `timeout`     | `timeout`            | `number`  | `1500`     |                                                                                     |
| `label`       | `label`              | `string`  | `"Copy"`   | English default, translatable with `setStrings()`; set `label` to change it.        |
| `copiedLabel` | `copied-label`       | `string`  | `"Copied"` | English default, translatable with `setStrings()`; set `copied-label` to change it. |
| `copied`      | `copied` (reflected) | `boolean` | `false`    |                                                                                     |

## Methods

| Method   | Description         |
| -------- | ------------------- |
| `copy()` | Copies `value` now. |

## Events

| Name       | Description             |
| ---------- | ----------------------- |
| `nlc-copy` | `detail: { value, ok }` |

## Slots

| Name      | Description                                                   |
| --------- | ------------------------------------------------------------- |
| (default) | Trigger (e.g. a `nlc-button`); shown while not copied         |
| `copied`  | Trigger content while copied (falls back to the default slot) |

## CSS parts

| Name     | Description |
| -------- | ----------- |
| `button` |             |

## Example

Adapted from `src/components/copy-button/copy-button.demo.html`, texts in English (run `npm run dev`, then `?only=copy-button`):

```html
<nlc-group>
  <nlc-code>npm install nui.sh.litcomponents</nlc-code>
  <nlc-copy-button value="npm install nui.sh.litcomponents"></nlc-copy-button>
</nlc-group>
<nlc-copy-button value="https://example.com/invite/abc123" id="copy-link">
  <nlc-button variant="light">Copy invitation link</nlc-button>
  <nlc-button slot="copied" color="success">Link copied ✓</nlc-button>
</nlc-copy-button>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
