# `<nlc-theme-icon>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/theme-icon";
```

Icon wrapper with themed background.

Attributes: `variant` (`filled|light|outline|subtle|default|transparent|white`),
`color`, `size` (`xs..xl`), `radius`.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## CSS custom properties

| Name                                                               | Description |
| ------------------------------------------------------------------ | ----------- |
| `--nlc-theme-icon-size`, `--nlc-theme-icon-radius`, `--nlc-accent` |             |

## Example

Adapted from `src/components/theme-icon/theme-icon.demo.html`, texts in English (run `npm run dev`, then `?only=theme-icon`):

```html
<nlc-group>
  <nlc-theme-icon
    ><svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    >
      <path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z" /></svg
  ></nlc-theme-icon>
  <nlc-theme-icon variant="light" color="success" size="lg"
    ><svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    >
      <path d="M5 12l5 5L20 7" /></svg
  ></nlc-theme-icon>
  <nlc-theme-icon variant="outline" color="danger" radius="full" size="xl"
    ><svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    >
      <path d="M6 6l12 12M18 6L6 18" /></svg
  ></nlc-theme-icon>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
