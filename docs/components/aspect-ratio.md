# `<nlc-aspect-ratio>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/aspect-ratio";
```

Keeps its content at a fixed aspect ratio. Slotted media (img, video, iframe)
fill the box with `object-fit: cover`.

## Properties

| Property | Attribute | Type     | Default | Description                                       |
| -------- | --------- | -------- | ------- | ------------------------------------------------- |
| `ratio`  | `ratio`   | `string` | `"1"`   | Any CSS aspect-ratio value: `16/9`, `1`, `4 / 3`. |

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## CSS parts

| Name   | Description   |
| ------ | ------------- |
| `root` | The sized box |

## Example

Adapted from `src/components/aspect-ratio/aspect-ratio.demo.html`, texts in English (run `npm run dev`, then `?only=aspect-ratio`):

```html
<nlc-aspect-ratio ratio="16/9" style="max-width: 360px">
  <img src="https://picsum.photos/seed/nlc/640/480" alt="Sample image" />
</nlc-aspect-ratio>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
