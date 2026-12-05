# `<nlc-loader>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/loader";
```

Loading indicator.

Attributes: `type` (`oval|bars|dots`), `size` (`xs..xl`), `color`,
`label` (accessible text, default "Loading").

## Properties

| Property | Attribute          | Type                         | Default     | Description                                                                  |
| -------- | ------------------ | ---------------------------- | ----------- | ---------------------------------------------------------------------------- |
| `type`   | `type` (reflected) | `"oval" \| "bars" \| "dots"` | `"oval"`    |                                                                              |
| `label`  | `label`            | `string`                     | `"Loading"` | English default, translatable with `setStrings()`; set `label` to change it. |
| `role`   | —                  | `string`                     | `"status"`  |                                                                              |

## Slots

| Name      | Description                               |
| --------- | ----------------------------------------- |
| (default) | Custom loader (replaces the built-in one) |

## CSS parts

| Name     | Description |
| -------- | ----------- |
| `loader` |             |

## CSS custom properties

| Name                                | Description |
| ----------------------------------- | ----------- |
| `--nlc-loader-size`, `--nlc-accent` |             |

## Example

Adapted from `src/components/loader/loader.demo.html`, texts in English (run `npm run dev`, then `?only=loader`):

```html
<nlc-group gap="xl">
  <nlc-loader></nlc-loader>
  <nlc-loader type="bars" color="success"></nlc-loader>
  <nlc-loader type="dots" color="danger" size="lg"></nlc-loader>
  <nlc-loader size="xs"></nlc-loader>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
