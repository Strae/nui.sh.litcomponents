# `<nlc-card>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/card";
```

Registers `<nlc-card>`, `<nlc-card-section>`.

Card container. Direct `nlc-card-section` children bleed to the card edges
(e.g. images), the rest keeps the card padding.

Attributes: `padding` (`0|xs..xl`, default `lg`), `radius` (default `xl`, as shadcn's
`rounded-xl` card), `shadow`, `with-border`.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

## Slots

| Name      | Description          |
| --------- | -------------------- |
| (default) | Content and sections |

## CSS custom properties

| Name                                                            | Description                                                             |
| --------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `--nlc-card-bg`, `--nlc-card-radius`, `--nlc-card-border-color` | Background defaults to the theme `card` color (text: `cardForeground`). |
| `--nlc-card-padding`                                            | Resolved padding, read by sections                                      |

## `<nlc-card-section>`

Edge-to-edge card section. Attributes: `with-border`, `inherit-padding`.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

### Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## Example

Adapted from `src/components/card/card.demo.html`, texts in English (run `npm run dev`, then `?only=card`):

```html
<nlc-card with-border shadow="sm" style="max-width: 320px">
  <nlc-card-section>
    <nlc-aspect-ratio ratio="16/9">
      <img src="https://picsum.photos/seed/card/640/360" alt="" />
    </nlc-aspect-ratio>
  </nlc-card-section>
  <nlc-group justify="between" mt="md" mb="xs">
    <nlc-text fw="bold">Card title</nlc-text>
    <nlc-badge variant="light" color="success">New</nlc-badge>
  </nlc-group>
  <nlc-text size="sm" c="dimmed">
    Sections reach the edges, the rest keeps the card padding.
  </nlc-text>
  <nlc-button block style="margin-top: 12px">Action</nlc-button>
</nlc-card>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
