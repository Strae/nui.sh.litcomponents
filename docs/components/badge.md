# `<nlc-badge>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/badge";
```

Small status label.

Attributes: `variant` (`filled|light|outline|subtle|default|transparent|white|dot`),
`color`, `size` (`xs..xl`), `radius`, `circle`, `full-width`.

## Properties

| Property  | Attribute             | Type                  | Default | Description |
| --------- | --------------------- | --------------------- | ------- | ----------- |
| `variant` | `variant` (reflected) | `string \| undefined` |         |             |

## Slots

| Name                            | Description |
| ------------------------------- | ----------- |
| (default)                       | Label       |
| `left-section`, `right-section` |             |

## CSS parts

| Name           | Description |
| -------------- | ----------- |
| `label`, `dot` |             |

## CSS custom properties

| Name                                                                                                         | Description                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--nlc-badge-height`, `--nlc-badge-padding-x`, `--nlc-badge-font-size`, `--nlc-badge-radius`, `--nlc-accent` | Height defaults to half the control height of `size`; padding and font size follow the height.                                                           |
| `--nlc-badge-font-weight`, `--nlc-badge-transform`                                                           | weight (default bold) and case (default uppercase) of the text                                                                                           |
| `--nlc-badge-light-ink`, `--nlc-badge-light-border`                                                          | `light` variant: share of the text color mixed into the text (darker, more readable) and of the accent in the border, e.g. `45%` and `30%`; default `0%` |

## Example

Adapted from `src/components/badge/badge.demo.html`, texts in English (run `npm run dev`, then `?only=badge`):

```html
<nlc-group>
  <nlc-badge>Filled</nlc-badge>
  <nlc-badge variant="light" color="success">Light</nlc-badge>
  <nlc-badge variant="outline" color="danger">Outline</nlc-badge>
  <nlc-badge variant="dot" color="warning">Dot</nlc-badge>
  <nlc-badge size="lg" radius="sm" color="info">Large</nlc-badge>
  <nlc-badge circle color="danger">3</nlc-badge>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
