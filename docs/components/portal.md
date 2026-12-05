# `<nlc-portal>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/portal";
```

Moves its children into another container (default `document.body`) while connected,
to escape `overflow: hidden` / stacking contexts.
Note: nlc overlays (modal, popover, tooltip...) already use the native top layer
and don't need a portal.

Attributes: `target` = CSS selector of the destination container.

## Properties

| Property    | Attribute | Type     | Default | Description                                           |
| ----------- | --------- | -------- | ------- | ----------------------------------------------------- |
| `target`    | `target`  | `string` |         |                                                       |
| `container` | —         |          |         | The element that actually holds the portaled content. |

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
