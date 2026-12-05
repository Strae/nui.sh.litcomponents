# `<nlc-divider>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/divider";
```

Horizontal or vertical separator, optionally with a label.

Attributes: `orientation` (`horizontal|vertical`), `variant` (`solid|dashed|dotted`),
`size` (`xs..xl` thickness), `label`, `label-position` (`left|center|right`).

## Properties

| Property      | Attribute                 | Type                         | Default        | Description |
| ------------- | ------------------------- | ---------------------------- | -------------- | ----------- |
| `label`       | `label`                   | `string`                     | `""`           |             |
| `orientation` | `orientation` (reflected) | `"horizontal" \| "vertical"` | `"horizontal"` |             |
| `role`        | —                         | `string`                     | `"separator"`  |             |

## Slots

| Name    | Description                       |
| ------- | --------------------------------- |
| `label` | Label content (overrides `label`) |

## CSS parts

| Name            | Description |
| --------------- | ----------- |
| `line`, `label` |             |

## CSS custom properties

| Name                  | Description |
| --------------------- | ----------- |
| `--nlc-divider-color` |             |

## Example

Adapted from `src/components/divider/divider.demo.html`, texts in English (run `npm run dev`, then `?only=divider`):

```html
<nlc-divider></nlc-divider>
<nlc-divider label="Centered label" variant="dashed"></nlc-divider>
<nlc-divider label="On the left" label-position="left" size="sm"></nlc-divider>
<nlc-group>
  <span>One</span>
  <nlc-divider orientation="vertical"></nlc-divider>
  <span>Two</span>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
