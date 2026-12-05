# `<nlc-container>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/container";
```

Centered, max-width page container with horizontal padding.

Attributes: `size` (`xs..xl`, default `md`, from theme `container.*`), `fluid` (full width).

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## CSS custom properties

| Name                        | Description                         |
| --------------------------- | ----------------------------------- |
| `--nlc-container-padding`   | Inline padding (default `space.md`) |
| `--nlc-container-max-width` | Overrides the max width             |

## Example

Adapted from `src/components/container/container.demo.html`, texts in English (run `npm run dev`, then `?only=container`):

```html
<nlc-container size="xs" bg="surface" py="md">Container size=xs</nlc-container>
<nlc-container size="sm" bg="surface" py="md">Container size=sm</nlc-container>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
