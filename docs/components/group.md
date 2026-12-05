# `<nlc-group>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/group";
```

Horizontal, wrapping flex layout.

Attributes: `gap` (`0|xs..xl`, responsive `gap-sm..xl`), `align` (default `center`),
`justify`, `nowrap`, `grow` (children share the available width), plus Box style props.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

Style props (`p`, `m`, `bg`, `radius`, `shadow`…): see [Box style props](../Base-classes.md#box-style-props).

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Content     |

## Example

Adapted from `src/components/group/group.demo.html`, texts in English (run `npm run dev`, then `?only=group`):

```html
<nlc-group gap="sm">
  <nlc-button>One</nlc-button>
  <nlc-button variant="light">Two</nlc-button>
  <nlc-button variant="outline">Three</nlc-button>
</nlc-group>
<nlc-group grow>
  <div class="pg-block">grow</div>
  <div class="pg-block">grow</div>
  <div class="pg-block">grow</div>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
