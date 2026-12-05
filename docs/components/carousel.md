# `<nlc-carousel>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/carousel";
```

Registers `<nlc-carousel>` and `<nlc-carousel-item>`: a row of cards that **scrolls sideways** (the sections of a
guided editor, or the elements of the same type). Arrows on both sides scroll by about one card; the track also scrolls
with the wheel and by touch and snaps to the cards.

```html
<nlc-carousel>
  <nlc-carousel-item
    tone="field"
    value="2"
    heading="2 · Field"
    label="totalAmount"
    description="…"
    current
  ></nlc-carousel-item>
</nlc-carousel>
```

## `nlc-carousel`

| Attribute                      | Description                                                                              |
| ------------------------------ | ---------------------------------------------------------------------------------------- |
| `previous-label`, `next-label` | Accessible names of the arrows (default `str()` keys `carouselPrevious`, `carouselNext`) |

Slot: `nlc-carousel-item` elements. Parts: `track`, `arrow`. `--nlc-carousel-item-width` (11rem) sets the card width.

## `nlc-carousel-item`

| Attribute     | Description                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| `tone`        | `entity \| field \| value \| rule \| system`: outline color (same as [timeline-blocks](timeline-blocks.md)) |
| `heading`     | Small caps line (for example `2 · Create record`)                                                           |
| `label`       | Name of the card (the default slot overrides it)                                                            |
| `description` | Up to two lines                                                                                             |
| `value`       | Identifier sent by the event; the position when empty                                                       |
| `current`     | The open card: a ring                                                                                       |

Event: `nlc-select` (`detail: { value }`) when the card is activated. Parts: `card`, `heading`, `label`, `description`.

## Accessibility

The track has role `list` and each card is a real `button` (`aria-current` marks the open one) with a visible focus ring.
The arrows have accessible names and are not the only way to scroll (keyboard Tab reaches every card, which scrolls into view).
