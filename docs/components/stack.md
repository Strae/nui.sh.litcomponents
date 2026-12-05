# `<nlc-stack>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/stack";
```

Vertical flex layout.

Attributes: `gap` (`0|xs..xl`, responsive `gap-sm|md|lg|xl`), `align`, `justify`,
plus Box style props.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

Style props (`p`, `m`, `bg`, `radius`, `shadow`…): see [Box style props](../Base-classes.md#box-style-props).

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## Example

Adapted from `src/components/stack/stack.demo.html`, texts in English (run `npm run dev`, then `?only=stack`):

```html
<nlc-stack gap="xs" style="max-width: 320px">
  <div class="pg-block">1</div>
  <div class="pg-block">2</div>
  <div class="pg-block">3</div>
</nlc-stack>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
