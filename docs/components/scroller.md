# `<nlc-scroller>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/scroller";
```

Horizontal scroller for rows of cards/chips, with previous/next buttons and edge fades
that appear only when there is something to scroll. Touch users swipe natively;
`snap` enables scroll snapping on the children.

Attributes: `snap`, `step` (px per button click; default 80% of the width),
`hide-controls-on-touch` (default true).

## Properties

| Property | Attribute | Type                  | Default | Description |
| -------- | --------- | --------------------- | ------- | ----------- |
| `step`   | `step`    | `number \| undefined` |         |             |

## Methods

| Method              | Description                         |
| ------------------- | ----------------------------------- |
| `scrollByStep(dir)` | Scrolls by one step in a direction. |

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Items       |

## CSS parts

| Name                       | Description |
| -------------------------- | ----------- |
| `viewport`, `prev`, `next` |             |

## CSS custom properties

| Name                                              | Description |
| ------------------------------------------------- | ----------- |
| `--nlc-scroller-gap`, `--nlc-scroller-fade-color` |             |

## Example

Adapted from `src/components/scroller/scroller.demo.html`, texts in English (run `npm run dev`, then `?only=scroller`):

```html
<nlc-scroller snap>
  <nlc-card with-border style="width: 200px">Card 1</nlc-card>
  <nlc-card with-border style="width: 200px">Card 2</nlc-card>
  <nlc-card with-border style="width: 200px">Card 3</nlc-card>
  <nlc-card with-border style="width: 200px">Card 4</nlc-card>
  <nlc-card with-border style="width: 200px">Card 5</nlc-card>
  <nlc-card with-border style="width: 200px">Card 6</nlc-card>
  <nlc-card with-border style="width: 200px">Card 7</nlc-card>
</nlc-scroller>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
