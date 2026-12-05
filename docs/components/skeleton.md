# `<nlc-skeleton>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/skeleton";
```

Placeholder while content loads. Size it with `style` (height/width); when it wraps
content, removing `visible` reveals the content.

Attributes: `visible` (default on), `circle`, `animate="false"`.

## Properties

| Property  | Attribute             | Type      | Default | Description |
| --------- | --------------------- | --------- | ------- | ----------- |
| `visible` | `visible` (reflected) | `boolean` | `true`  |             |

## Slots

| Name      | Description                  |
| --------- | ---------------------------- |
| (default) | Content hidden while loading |

## CSS custom properties

| Name                                         | Description |
| -------------------------------------------- | ----------- |
| `--nlc-skeleton-bg`, `--nlc-skeleton-radius` |             |

## Example

Adapted from `src/components/skeleton/skeleton.demo.html`, texts in English (run `npm run dev`, then `?only=skeleton`):

```html
<nlc-group align="start" style="max-width: 420px">
  <nlc-skeleton circle style="width: 48px"></nlc-skeleton>
  <nlc-stack gap="xs" style="flex: 1">
    <nlc-skeleton style="height: 12px"></nlc-skeleton>
    <nlc-skeleton style="height: 12px"></nlc-skeleton>
    <nlc-skeleton style="height: 12px; width: 70%"></nlc-skeleton>
  </nlc-stack>
</nlc-group>
<nlc-button id="sk-toggle" variant="light" size="sm">Show content</nlc-button>
<nlc-skeleton id="sk" style="max-width: 420px">
  <nlc-text>Real content, hidden while the skeleton is visible.</nlc-text>
</nlc-skeleton>
<script>
  document.getElementById("sk-toggle").addEventListener("click", () => {
    const sk = document.getElementById("sk");
    sk.visible = !sk.visible;
  });
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
