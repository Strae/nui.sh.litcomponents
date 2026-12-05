# `<nlc-color-swatch>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/color-swatch";
```

Color preview (shows a checkerboard behind transparent colors).

Attributes: `color` (any CSS color), `size` (`xs..xl`), `radius`, `with-shadow`.

## Properties

| Property | Attribute | Type     | Default         | Description |
| -------- | --------- | -------- | --------------- | ----------- |
| `color`  | `color`   | `string` | `"transparent"` |             |

## Slots

| Name      | Description                                     |
| --------- | ----------------------------------------------- |
| (default) | Content on top of the color (e.g. a check icon) |

## CSS custom properties

| Name                                                   | Description |
| ------------------------------------------------------ | ----------- |
| `--nlc-color-swatch-size`, `--nlc-color-swatch-radius` |             |

## Example

Adapted from `src/components/color-swatch/color-swatch.demo.html`, texts in English (run `npm run dev`, then `?only=color-swatch`):

```html
<nlc-group gap="xs">
  <nlc-color-swatch color="#fa5252"></nlc-color-swatch>
  <nlc-color-swatch color="#40c057" size="lg"></nlc-color-swatch>
  <nlc-color-swatch
    color="rgba(34, 139, 230, 0.4)"
    size="xl"
    radius="md"
  ></nlc-color-swatch>
  <nlc-color-swatch color="hsl(280, 80%, 60%)" with-shadow>✓</nlc-color-swatch>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
