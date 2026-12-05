# `<nlc-flex>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/flex";
```

Flex layout with responsive direction (mobile first).

Attributes: `direction` (`row|column|row-reverse|column-reverse`, responsive
`direction-sm..xl`), `wrap` (`wrap|nowrap|wrap-reverse`), `gap`, `align`, `justify`,
plus Box style props.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

Style props (`p`, `m`, `bg`, `radius`, `shadow`…): see [Box style props](../Base-classes.md#box-style-props).

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## Example

Adapted from `src/components/flex/flex.demo.html`, texts in English (run `npm run dev`, then `?only=flex`):

```html
<p>Column on mobile, row from <code>md</code> up:</p>
<nlc-flex direction="column" direction-md="row" gap="sm" gap-md="xl">
  <div class="pg-block" style="flex: 1">A</div>
  <div class="pg-block" style="flex: 1">B</div>
  <div class="pg-block" style="flex: 1">C</div>
</nlc-flex>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
