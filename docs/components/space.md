# `<nlc-space>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/space";
```

Empty spacer. Attributes: `h` (vertical) and/or `w` (horizontal) = `xs..xl`.
In flex layouts, prefer the container `gap`.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

## Example

Adapted from `src/components/space/space.demo.html`, texts in English (run `npm run dev`, then `?only=space`):

```html
<div class="pg-block">Above</div>
<nlc-space h="xl"></nlc-space>
<div class="pg-block">Below (space h=xl)</div>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
