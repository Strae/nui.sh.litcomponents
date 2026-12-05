# `<nlc-background-image>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/background-image";
```

Container with a background image (hero sections, cards).

Attributes: `src`, `overlay` (darkening gradient), plus Box style props (`p`, `radius`...).

Style props (`p`, `m`, `bg`, `radius`, `shadow`…): see [Box style props](../Base-classes.md#box-style-props).

## Properties

| Property | Attribute | Type                  | Default | Description |
| -------- | --------- | --------------------- | ------- | ----------- |
| `src`    | `src`     | `string \| undefined` |         |             |

## Slots

| Name      | Description            |
| --------- | ---------------------- |
| (default) | Content over the image |

## CSS parts

| Name      | Description |
| --------- | ----------- |
| `content` |             |

## CSS custom properties

| Name                                                              | Description |
| ----------------------------------------------------------------- | ----------- |
| `--nlc-background-image-size`, `--nlc-background-image-position`  |             |
| `--nlc-background-image-overlay`, `--nlc-background-image-radius` |             |

## Example

Adapted from `src/components/background-image/background-image.demo.html`, texts in English (run `npm run dev`, then `?only=background-image`):

```html
<nlc-background-image
  src="https://picsum.photos/seed/hero/1200/500"
  overlay
  radius="md"
  style="--nlc-background-image-radius: 12px"
>
  <nlc-stack justify="end" p="xl" style="min-height: 220px; color: white">
    <nlc-title order="2" c="inherit">Title over the image</nlc-title>
    <nlc-text c="inherit">With an overlay to keep the text readable.</nlc-text>
  </nlc-stack>
</nlc-background-image>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
