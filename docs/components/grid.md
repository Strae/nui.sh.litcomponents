# `<nlc-grid>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/grid";
```

Registers `<nlc-grid>`, `<nlc-grid-col>`.

CSS grid with a column count (default 12). Mobile first & responsive.

- With `nlc-grid-col` children: 12-column layout using `span` / `offset`.
- With plain children: each child is a cell, e.g. `cols="1" cols-sm="2" cols-lg="4"`
  at each breakpoint.

Attributes: `cols` (1–12, responsive `cols-sm..xl`), `gap` (responsive `gap-sm..xl`),
`align`, plus Box style props.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

Style props (`p`, `m`, `bg`, `radius`, `shadow`…): see [Box style props](../Base-classes.md#box-style-props).

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Grid cells  |

## `<nlc-grid-col>`

Grid column. Attributes: `span` (1–12 | `full`) and `offset` (1–11),
each with responsive variants `span-sm..xl`, `offset-sm..xl`.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

### Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## Example

Adapted from `src/components/grid/grid.demo.html`, texts in English (run `npm run dev`, then `?only=grid`):

```html
<p>12 columns with <code>span</code> responsive:</p>
<nlc-grid gap="sm">
  <nlc-grid-col span="12" span-md="6" span-lg="3"
    ><div class="pg-block">12 / md:6 / lg:3</div></nlc-grid-col
  >
  <nlc-grid-col span="12" span-md="6" span-lg="3"
    ><div class="pg-block">12 / md:6 / lg:3</div></nlc-grid-col
  >
  <nlc-grid-col span="12" span-lg="6"
    ><div class="pg-block">12 / lg:6</div></nlc-grid-col
  >
  <nlc-grid-col span="4" offset="4"
    ><div class="pg-block">span 4 offset 4</div></nlc-grid-col
  >
</nlc-grid>
<p>Simple grid: <code>cols="1" cols-sm="2" cols-md="4"</code></p>
<nlc-grid cols="1" cols-sm="2" cols-md="4" gap="sm">
  <div class="pg-block">1</div>
  <div class="pg-block">2</div>
  <div class="pg-block">3</div>
  <div class="pg-block">4</div>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
