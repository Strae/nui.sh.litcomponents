# `<nlc-box>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/box";
```

Generic container with theme-aware style props (no JS cost: pure attribute selectors).

Attributes: `p px py pt pb pl pr m mx my mt mb ml mr` = `0|xs|sm|md|lg|xl`,
`bg` = `surface|bg|<color>|<color>-light`, `radius` and `shadow` = `xs..xl`, `inline`.
Arbitrary values: use the normal `style` attribute.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

Style props (`p`, `m`, `bg`, `radius`, `shadow`…): see [Box style props](../Base-classes.md#box-style-props).

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## Example

Adapted from `src/components/box/box.demo.html`, texts in English (run `npm run dev`, then `?only=box`):

```html
<div class="pg-row">
  <nlc-box p="md" bg="surface" radius="md">p=md bg=surface</nlc-box>
  <nlc-box p="lg" bg="primary-light" radius="lg" shadow="sm"
    >p=lg bg=primary-light shadow=sm</nlc-box
  >
  <nlc-box px="xl" py="xs" bg="success" radius="full">bg=success</nlc-box>
</div>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
