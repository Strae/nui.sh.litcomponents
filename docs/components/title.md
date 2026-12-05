# `<nlc-title>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/title";
```

Heading exposed to assistive tech as `heading` with level `order`.

Attributes: `order` (1–6, semantic level and default size), `size` (`h1..h6` or
`xs..xl`, visual only), plus text props (`c`, `fw`, `ta`, `tt`, `truncate`, `line-clamp`)
and Box style props.

Style props (`p`, `m`, `bg`, `radius`, `shadow`…): see [Box style props](../Base-classes.md#box-style-props).

## Properties

| Property | Attribute           | Type                         | Default     | Description |
| -------- | ------------------- | ---------------------------- | ----------- | ----------- |
| `order`  | `order` (reflected) | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `1`         |             |
| `role`   | —                   | `string`                     | `"heading"` |             |

## Slots

| Name      | Description  |
| --------- | ------------ |
| (default) | Heading text |

## Example

Adapted from `src/components/title/title.demo.html`, texts in English (run `npm run dev`, then `?only=title`):

```html
<nlc-title order="1">Heading h1</nlc-title>
<nlc-title order="2">Heading h2</nlc-title>
<nlc-title order="3" c="primary">Heading h3 primary</nlc-title>
<nlc-title order="2" size="h5">semantic h2, h5 size</nlc-title>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
