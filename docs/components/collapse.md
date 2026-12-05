# `<nlc-collapse>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/collapse";
```

Animates its content's height open/closed. Pure CSS (`grid-template-rows` 0fr → 1fr),
so content of any height animates without measuring.

Attributes: `opened`, `duration` (ms, default theme `motion.duration`),
`keep-mounted` (closed content stays in the accessibility tree as hidden).

## Properties

| Property   | Attribute            | Type                  | Default | Description |
| ---------- | -------------------- | --------------------- | ------- | ----------- |
| `opened`   | `opened` (reflected) | `boolean`             | `false` |             |
| `duration` | `duration`           | `number \| undefined` |         |             |

## Methods

| Method     | Description       |
| ---------- | ----------------- |
| `toggle()` | Toggles `opened`. |

## Events

| Name                 | Description          |
| -------------------- | -------------------- |
| `nlc-transition-end` | `detail: { opened }` |

## Slots

| Name      | Description         |
| --------- | ------------------- |
| (default) | Collapsible content |

## CSS parts

| Name      | Description |
| --------- | ----------- |
| `content` |             |

## Example

Adapted from `src/components/collapse/collapse.demo.html`, texts in English (run `npm run dev`, then `?only=collapse`):

```html
<nlc-button id="col-toggle" variant="light" size="sm">Open / close</nlc-button>
<nlc-collapse id="col">
  <nlc-paper bg="surface" p="md">
    Collapsible content of any height. The animation uses only CSS
    (grid-template-rows), without measuring the height in JavaScript.
  </nlc-paper>
</nlc-collapse>
<script>
  document
    .getElementById("col-toggle")
    .addEventListener("click", () => document.getElementById("col").toggle());
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
