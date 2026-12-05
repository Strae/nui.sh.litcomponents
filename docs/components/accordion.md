# `<nlc-accordion>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/accordion";
```

Registers `<nlc-accordion>`, `<nlc-accordion-item>`.

Accordion: a list of expandable items. One open at a time unless `multiple`.
Keyboard: ↑/↓ move between headers, Home/End jump to first/last.

Attributes: `value` (open item value; with `multiple` a JSON array), `multiple`,
`variant` (`default|contained|separated|filled`), `chevron-position` (`right|left`).

## Properties

| Property          | Attribute             | Type                                                  | Default     | Description               |
| ----------------- | --------------------- | ----------------------------------------------------- | ----------- | ------------------------- |
| `value`           | `value`               | `string[]`                                            | `[]`        | Values of the open items. |
| `multiple`        | `multiple`            | `boolean`                                             | `false`     |                           |
| `variant`         | `variant` (reflected) | `"default" \| "contained" \| "separated" \| "filled"` | `"default"` |                           |
| `chevronPosition` | `chevron-position`    | `"right" \| "left"`                                   | `"right"`   |                           |

## Events

| Name     | Description                                     |
| -------- | ----------------------------------------------- |
| `change` | `detail: { value }` after the open items change |

## Slots

| Name      | Description                   |
| --------- | ----------------------------- |
| (default) | `nlc-accordion-item` elements |

## `<nlc-accordion-item>`

Accordion item. Must be a child of `nlc-accordion`.

Attributes: `value` (identifier), `label`, `disabled`, `opened` (managed by the parent).

### Properties

| Property   | Attribute              | Type      | Default | Description                                  |
| ---------- | ---------------------- | --------- | ------- | -------------------------------------------- |
| `value`    | `value` (reflected)    | `string`  |         |                                              |
| `label`    | `label`                | `string`  |         |                                              |
| `opened`   | `opened` (reflected)   | `boolean` |         |                                              |
| `disabled` | `disabled` (reflected) | `boolean` |         |                                              |
| `control`  | —                      |           |         | The header button (for keyboard navigation). |

### Slots

| Name      | Description                         |
| --------- | ----------------------------------- |
| (default) | Panel content                       |
| `label`   | Control content (overrides `label`) |
| `icon`    | Icon before the label               |
| `chevron` | Custom chevron                      |

### CSS parts

| Name                          | Description |
| ----------------------------- | ----------- |
| `control`, `chevron`, `panel` |             |

## Example

Adapted from `src/components/accordion/accordion.demo.html`, texts in English (run `npm run dev`, then `?only=accordion`):

```html
<nlc-accordion value="a">
  <nlc-accordion-item value="a" label="What is nlc?"
    >A library of lightweight web components, built on Lit and
    Sass.</nlc-accordion-item
  >
  <nlc-accordion-item value="b" label="Does it support themes?"
    >Yes: light, dark and custom themes through
    createTheme().</nlc-accordion-item
  >
  <nlc-accordion-item value="c" label="Disabled" disabled
    >Not reachable.</nlc-accordion-item
  >
</nlc-accordion>
<nlc-accordion
  variant="separated"
  multiple
  chevron-position="left"
  value='["x"]'
>
  <nlc-accordion-item value="x" label="Separated variant"
    >Several items open together (multiple).</nlc-accordion-item
  >
  <nlc-accordion-item value="y" label="Second item"
    >Chevron on the left.</nlc-accordion-item
  >
</nlc-accordion>
<nlc-accordion variant="contained">
  <nlc-accordion-item label="Contained 1">Content 1</nlc-accordion-item>
  <nlc-accordion-item label="Contained 2">Content 2</nlc-accordion-item>
</nlc-accordion>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
