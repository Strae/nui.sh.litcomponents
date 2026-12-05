# `<nlc-timeline>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/timeline";
```

Registers `<nlc-timeline>`, `<nlc-timeline-item>`.

Vertical list of events. Items up to `active` are highlighted.

Attributes: `active` (index, -1 = none), `align` (`left|right`), `reverse-active`
(highlight from the bottom), `color`.

## Properties

| Property        | Attribute        | Type                | Default  | Description |
| --------------- | ---------------- | ------------------- | -------- | ----------- |
| `active`        | `active`         | `number`            | `-1`     |             |
| `align`         | `align`          | `"left" \| "right"` | `"left"` |             |
| `reverseActive` | `reverse-active` | `boolean`           | `false`  |             |
| `role`          | —                | `string`            | `"list"` |             |

## Slots

| Name      | Description                  |
| --------- | ---------------------------- |
| (default) | `nlc-timeline-item` elements |

## CSS custom properties

| Name                                                                   | Description |
| ---------------------------------------------------------------------- | ----------- |
| `--nlc-timeline-bullet-size (20px)`, `--nlc-timeline-line-width (2px)` |             |

## `<nlc-timeline-item>`

An event of `nlc-timeline`.

Attributes: `heading`, `line-variant` (`solid|dashed|dotted`), `color`.

### Properties

| Property  | Attribute | Type     | Default      | Description |
| --------- | --------- | -------- | ------------ | ----------- |
| `heading` | `heading` | `string` | `""`         |             |
| `role`    | —         | `string` | `"listitem"` |             |

### Slots

| Name      | Description                          |
| --------- | ------------------------------------ |
| (default) | Description                          |
| `bullet`  | Content of the bullet (icon, avatar) |
| `title`   | Title content (overrides `heading`)  |

### CSS parts

| Name                         | Description |
| ---------------------------- | ----------- |
| `bullet`, `title`, `content` |             |

## Example

Adapted from `src/components/timeline/timeline.demo.html`, texts in English (run `npm run dev`, then `?only=timeline`):

```html
<nlc-grid cols="1" cols-sm="2">
  <nlc-timeline active="1">
    <nlc-timeline-item heading="Order received"
      >March 12, 10:24</nlc-timeline-item
    >
    <nlc-timeline-item heading="Shipped"
      >March 13, express courier</nlc-timeline-item
    >
    <nlc-timeline-item heading="Out for delivery" line-variant="dashed"
      >Expected on March 15</nlc-timeline-item
    >
    <nlc-timeline-item heading="Delivered">—</nlc-timeline-item>
  </nlc-timeline>
  <nlc-timeline
    active="2"
    align="right"
    color="success"
    style="--nlc-timeline-bullet-size: 26px"
  >
    <nlc-timeline-item heading="Commit"
      ><span slot="bullet">✓</span>Layout fix</nlc-timeline-item
    >
    <nlc-timeline-item heading="Review"
      ><span slot="bullet">✓</span>Approved</nlc-timeline-item
    >
    <nlc-timeline-item heading="Deploy"
      ><span slot="bullet">🚀</span>In production</nlc-timeline-item
    >
  </nlc-timeline>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
