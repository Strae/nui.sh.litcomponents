# `<nlc-transition>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/transition";
```

Animates its content in/out when `mounted` changes (Web Animations API).
Respects `prefers-reduced-motion`.

## Properties

| Property      | Attribute             | Type                  | Default  | Description                                                                        |
| ------------- | --------------------- | --------------------- | -------- | ---------------------------------------------------------------------------------- |
| `mounted`     | `mounted` (reflected) | `boolean`             | `false`  |                                                                                    |
| `transition`  | `transition`          | `TransitionName`      | `"fade"` | One of: fade, scale, pop, slide-up, slide-down, slide-left, slide-right, drawer-*. |
| `duration`    | `duration`            | `number \| undefined` |          | Duration in ms (default: theme `motion.duration`).                                 |
| `keepMounted` | `keep-mounted`        | `boolean`             | `false`  |                                                                                    |

## Events

| Name                 | Description                                                     |
| -------------------- | --------------------------------------------------------------- |
| `nlc-transition-end` | After an enter/exit transition completes, `detail: { mounted }` |

## Slots

| Name      | Description        |
| --------- | ------------------ |
| (default) | Content to animate |

## CSS custom properties

| Name                    | Description                                 |
| ----------------------- | ------------------------------------------- |
| `--nlc-motion-duration` | Default duration (overridden by `duration`) |

## Example

Adapted from `src/components/transition/transition.demo.html`, texts in English (run `npm run dev`, then `?only=transition`):

```html
<div class="pg-row">
  <nlc-button id="tr-toggle">Toggle</nlc-button>
  <nlc-transition id="tr" transition="pop" mounted>
    <nlc-box p="md" bg="primary-light" radius="md">Animated content</nlc-box>
  </nlc-transition>
</div>
<script>
  const tr = document.getElementById("tr");
  document
    .getElementById("tr-toggle")
    .addEventListener("click", () => (tr.mounted = !tr.mounted));
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
