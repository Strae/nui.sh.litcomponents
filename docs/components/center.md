# `<nlc-center>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/center";
```

Centers its content on both axes. `inline` makes it `inline-flex`.

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## Example

Adapted from `src/components/center/center.demo.html`, texts in English (run `npm run dev`, then `?only=center`):

```html
<nlc-center style="height: 100px" bg="surface" radius="md">Centered</nlc-center>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
