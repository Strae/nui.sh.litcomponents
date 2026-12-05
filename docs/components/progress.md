# `<nlc-progress>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/progress";
```

Linear progress bar, optionally split into multiple colored sections.

Attributes: `value` (0–100), `label` (text inside the bar), `sections`
(JSON `[{ value, color, label, tooltip }]`, overrides value), `size` (`xs..xl`),
`color`, `striped`, `animated`, `indeterminate`, `aria-label`.

## Properties

| Property        | Attribute                   | Type                             | Default | Description |
| --------------- | --------------------------- | -------------------------------- | ------- | ----------- |
| `value`         | `value`                     | `number`                         | `0`     |             |
| `label`         | `label`                     | `string`                         | `""`    |             |
| `sections`      | `sections`                  | `ProgressSection[] \| undefined` |         |             |
| `indeterminate` | `indeterminate` (reflected) | `boolean`                        | `false` |             |

## CSS parts

| Name              | Description |
| ----------------- | ----------- |
| `root`, `section` |             |

## CSS custom properties

| Name                                                                                   | Description |
| -------------------------------------------------------------------------------------- | ----------- |
| `--nlc-progress-size`, `--nlc-progress-radius`, `--nlc-progress-track`, `--nlc-accent` |             |

## Example

Adapted from `src/components/progress/progress.demo.html`, texts in English (run `npm run dev`, then `?only=progress`):

```html
<nlc-progress value="45" aria-label="Uploading files"></nlc-progress>
<nlc-progress
  value="70"
  size="xl"
  label="70%"
  color="success"
  striped
  animated
></nlc-progress>
<nlc-progress
  size="lg"
  sections='[{"value":35,"color":"primary","label":"Docs"},{"value":25,"color":"warning","label":"Photos"},{"value":15,"color":"danger","label":"Other"}]'
></nlc-progress>
<nlc-progress indeterminate size="sm" aria-label="In progress"></nlc-progress>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
