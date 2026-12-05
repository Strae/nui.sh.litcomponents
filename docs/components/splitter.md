# `<nlc-splitter>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/splitter";
```

Resizable panes separated by draggable gutters (mouse, touch and keyboard: the gutter
is a focusable `separator`; arrows resize by 1%, Shift by 10%, Home/End to the limits).
Every child element is a pane; the last pane takes the remaining space.

Attributes: `orientation` (`horizontal|vertical`), `sizes` (JSON array of percentages
for all panes but the last, e.g. `[30]` or `[25, 50]`), `min-size` (% per pane, 10).

## Properties

| Property      | Attribute                 | Type                         | Default        | Description |
| ------------- | ------------------------- | ---------------------------- | -------------- | ----------- |
| `orientation` | `orientation` (reflected) | `"horizontal" \| "vertical"` | `"horizontal"` |             |
| `sizes`       | `sizes`                   | `number[]`                   | `[]`           |             |
| `minSize`     | `min-size`                | `number`                     | `10`           |             |

## Events

| Name     | Description                         |
| -------- | ----------------------------------- |
| `change` | After a resize, `detail: { sizes }` |

## Slots

| Name      | Description          |
| --------- | -------------------- |
| (default) | Panes (any elements) |

## CSS parts

| Name             | Description |
| ---------------- | ----------- |
| `pane`, `gutter` |             |

## CSS custom properties

| Name                                                      | Description |
| --------------------------------------------------------- | ----------- |
| `--nlc-splitter-gutter-size (8px)`, `--nlc-splitter-line` |             |

## Example

Adapted from `src/components/splitter/splitter.demo.html`, texts in English (run `npm run dev`, then `?only=splitter`):

```html
<nlc-paper with-border style="height: 220px; overflow: hidden">
  <nlc-splitter sizes="[30]">
    <nlc-box p="md" bg="surface"
      >Sidebar (drag, or use the arrows on the separator)</nlc-box
    >
    <nlc-splitter orientation="vertical" sizes="[60]">
      <nlc-box p="md">Editor</nlc-box>
      <nlc-box p="md" bg="surface">Terminal</nlc-box>
    </nlc-splitter>
  </nlc-splitter>
</nlc-paper>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
