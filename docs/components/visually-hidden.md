# `<nlc-visually-hidden>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/visually-hidden";
```

Hides content visually while keeping it available to screen readers.
In SCSS use the `visually-hidden` mixin instead.

## Slots

| Name      | Description                                 |
| --------- | ------------------------------------------- |
| (default) | Content announced to assistive technologies |

## Example

Adapted from `src/components/visually-hidden/visually-hidden.demo.html`, texts in English (run `npm run dev`, then `?only=visually-hidden`):

```html
<p>
  The following text is visible to screen readers only:
  <nlc-visually-hidden>hidden text</nlc-visually-hidden>
</p>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
