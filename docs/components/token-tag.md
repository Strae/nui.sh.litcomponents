# `<nlc-token-tag>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/token-tag";
```

A **read-only chip** with the colors of the kinds of [`nlc-token-field`](token-field.md) (`root`, `container`,
`entity`, `field`, `value`, `system`; any other kind is a dashed, muted chip). For lists that show what a guided editor
shows as tokens, such as "where it is used" (an entity type, then its fields). With `href` the chip is a link.

| Attribute        | Description           |
| ---------------- | --------------------- |
| `kind`           | Color of the chip     |
| `href`, `target` | Makes the chip a link |
| `label`          | Tooltip (`title`)     |

Slot: the text. Part: `chip`. The colors are the shared ones of `core/segment-styles` (`--nlc-token-*` override them).

```html
<nlc-token-tag kind="entity" href="#/g/model.entity-type/contact"
  >contact</nlc-token-tag
>
<nlc-token-tag kind="field">unit</nlc-token-tag>
```
