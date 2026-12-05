# `<nlc-pill>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/pill";
```

Small label, optionally removable (used for tags and multi-select values).

Attributes: `with-remove-button`, `remove-label` (aria-label, default "Remove"),
`variant` (`default|contrast`), `size`, `disabled`.

## Properties

| Property           | Attribute                        | Type      | Default    | Description                                                                         |
| ------------------ | -------------------------------- | --------- | ---------- | ----------------------------------------------------------------------------------- |
| `withRemoveButton` | `with-remove-button` (reflected) | `boolean` |            |                                                                                     |
| `removeLabel`      | `remove-label`                   | `string`  | `"Remove"` | English default, translatable with `setStrings()`; set `remove-label` to change it. |
| `disabled`         | `disabled` (reflected)           | `boolean` |            |                                                                                     |

## Events

| Name         | Description           |
| ------------ | --------------------- |
| `nlc-remove` | Remove button clicked |

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Label       |

## CSS parts

| Name              | Description |
| ----------------- | ----------- |
| `label`, `remove` |             |

## CSS custom properties

| Name                                 | Description |
| ------------------------------------ | ----------- |
| `--nlc-pill-bg`, `--nlc-pill-radius` |             |

## Example

Adapted from `src/components/pill/pill.demo.html`, texts in English (run `npm run dev`, then `?only=pill`):

```html
<nlc-group id="pills" gap="xs">
  <nlc-pill>Simple</nlc-pill>
  <nlc-pill with-remove-button>Removable</nlc-pill>
  <nlc-pill with-remove-button variant="contrast">Contrast</nlc-pill>
  <nlc-pill size="lg" with-remove-button>Large</nlc-pill>
</nlc-group>
<script>
  document
    .getElementById("pills")
    .addEventListener("nlc-remove", (e) => e.target.remove());
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
