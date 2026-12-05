# `<nlc-ring-progress>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/ring-progress";
```

Circular progress with one or more sections. With `half` it becomes a semi-circle gauge.

Attributes: `value` (0–100) or `sections` (JSON `[{ value, color, tooltip }]`),
`thickness` (px, default 12), `round-caps`, `half`, `color`, `aria-label`.
The size is set with `--nlc-ring-progress-size` (default 120px).

## Properties

| Property    | Attribute          | Type                             | Default | Description |
| ----------- | ------------------ | -------------------------------- | ------- | ----------- |
| `value`     | `value`            | `number`                         | `0`     |             |
| `sections`  | `sections`         | `ProgressSection[] \| undefined` |         |             |
| `thickness` | `thickness`        | `number`                         | `12`    |             |
| `roundCaps` | `round-caps`       | `boolean`                        |         |             |
| `half`      | `half` (reflected) | `boolean`                        |         |             |

## Slots

| Name      | Description         |
| --------- | ------------------- |
| (default) | Label in the center |

## CSS parts

| Name            | Description |
| --------------- | ----------- |
| `root`, `label` |             |

## CSS custom properties

| Name                                                                    | Description |
| ----------------------------------------------------------------------- | ----------- |
| `--nlc-ring-progress-size`, `--nlc-ring-progress-track`, `--nlc-accent` |             |

## Example

Adapted from `src/components/ring-progress/ring-progress.demo.html`, texts in English (run `npm run dev`, then `?only=ring-progress`):

```html
<nlc-group gap="xl">
  <nlc-ring-progress value="65" round-caps aria-label="Completion"
    >65%</nlc-ring-progress
  >
  <nlc-ring-progress
    thickness="16"
    sections='[{"value":40,"color":"success","tooltip":"Done"},{"value":25,"color":"warning","tooltip":"In progress"},{"value":10,"color":"danger","tooltip":"Bloccato"}]'
    >75%</nlc-ring-progress
  >
  <nlc-ring-progress
    half
    value="72"
    color="info"
    round-caps
    style="--nlc-ring-progress-size: 160px"
    >72°</nlc-ring-progress
  >
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
