# `<nlc-text>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/text";
```

Text with theme typography.

Attributes: `size` (`xs..xl`), `c` (`dimmed|inherit|<color>`), `fw` (`regular|medium|bold`),
`ta`, `tt`, `italic`, `truncate` (`end|start`), `line-clamp` (1–10), `inline`, `inherit`,
plus Box style props.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

Style props (`p`, `m`, `bg`, `radius`, `shadow`…): see [Box style props](../Base-classes.md#box-style-props).

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## Example

Adapted from `src/components/text/text.demo.html`, texts in English (run `npm run dev`, then `?only=text`):

```html
<nlc-text size="xs">Text xs</nlc-text>
<nlc-text size="xl" fw="bold">Text xl bold</nlc-text>
<nlc-text c="dimmed">Dimmed text</nlc-text>
<nlc-text c="danger" tt="uppercase">Danger uppercase</nlc-text>
<nlc-text truncate style="max-width: 220px">
  This very long text is truncated with an ellipsis
</nlc-text>
<nlc-text line-clamp="2" style="max-width: 320px">
  Two-line clamp: lorem ipsum dolor sit amet, consectetur adipiscing elit, sed
  do eiusmod tempor incididunt ut labore et dolore magna aliqua.
</nlc-text>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
