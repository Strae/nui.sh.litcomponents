# `<nlc-breadcrumbs>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/breadcrumbs";
```

Breadcrumb trail. Children (links or text) are separated automatically; the last one
gets `aria-current="page"`. With `max-items`, middle items collapse into an
expandable "…" (useful on mobile).

Attributes: `separator` (text, default `/`), `max-items`, `label` (nav aria-label).

## Properties

| Property    | Attribute   | Type                  | Default        | Description |
| ----------- | ----------- | --------------------- | -------------- | ----------- |
| `separator` | `separator` | `string`              | `"/"`          |             |
| `maxItems`  | `max-items` | `number \| undefined` |                |             |
| `label`     | `label`     | `string`              | `"Breadcrumb"` |             |

## Slots

| Name        | Description                              |
| ----------- | ---------------------------------------- |
| (default)   | Items (e.g. `nlc-anchor` / `a` elements) |
| `separator` | Custom separator (cloned between items)  |

## CSS parts

| Name                       | Description |
| -------------------------- | ----------- |
| `nav`, `list`, `separator` |             |

## CSS custom properties

| Name                    | Description |
| ----------------------- | ----------- |
| `--nlc-breadcrumbs-gap` |             |

## Example

Adapted from `src/components/breadcrumbs/breadcrumbs.demo.html`, texts in English (run `npm run dev`, then `?only=breadcrumbs`):

```html
<nlc-breadcrumbs>
  <nlc-anchor href="#breadcrumbs">Home</nlc-anchor>
  <nlc-anchor href="#breadcrumbs">Products</nlc-anchor>
  <span>Shoes</span>
</nlc-breadcrumbs>
<nlc-breadcrumbs separator="›" max-items="3">
  <nlc-anchor href="#breadcrumbs">Home</nlc-anchor>
  <nlc-anchor href="#breadcrumbs">Catalog</nlc-anchor>
  <nlc-anchor href="#breadcrumbs">Men</nlc-anchor>
  <nlc-anchor href="#breadcrumbs">Footwear</nlc-anchor>
  <span>Sneaker</span>
</nlc-breadcrumbs>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
