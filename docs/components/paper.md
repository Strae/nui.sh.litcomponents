# `<nlc-paper>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/paper";
```

Surface with theme background, radius and optional border/shadow.

Attributes: `with-border`, `radius` (default `md`), `shadow` (`xs..xl`), plus Box
style props (`p`, `bg`...).

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

Style props (`p`, `m`, `bg`, `radius`, `shadow`…): see [Box style props](../Base-classes.md#box-style-props).

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## CSS custom properties

| Name                                                               | Description                                                             |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `--nlc-paper-bg`, `--nlc-paper-radius`, `--nlc-paper-border-color` | Background defaults to the theme `card` color (text: `cardForeground`). |

## Example

Adapted from `src/components/paper/paper.demo.html`, texts in English (run `npm run dev`, then `?only=paper`):

```html
<div class="pg-row">
  <nlc-paper p="md" with-border>Paper with border</nlc-paper>
  <nlc-paper p="md" shadow="md">Paper with shadow=md</nlc-paper>
  <nlc-paper p="md" bg="surface" radius="lg">bg=surface radius=lg</nlc-paper>
</div>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
