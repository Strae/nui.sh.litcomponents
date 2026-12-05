# `<nlc-typography>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/typography";
```

Styles plain HTML content (headings, paragraphs, lists, code, tables...) placed inside it.
Useful for content coming from a CMS or markdown.

## Slots

| Name      | Description       |
| --------- | ----------------- |
| (default) | Rich HTML content |

## Example

Adapted from `src/components/typography/typography.demo.html`, texts in English (run `npm run dev`, then `?only=typography`):

```html
<nlc-typography>
  <h2>HTML content</h2>
  <p>Paragraph with a <a href="#">link</a> e <code>inline code</code>.</p>
  <ul>
    <li>Item one</li>
    <li>Item two</li>
  </ul>
  <blockquote>A quote from the CMS.</blockquote>
</nlc-typography>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
