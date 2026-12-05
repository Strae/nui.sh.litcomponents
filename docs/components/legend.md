# `<nlc-legend>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/legend";
```

The **color legend** of the guided editors: the word _Legend_ followed by the five outlined chips (entity type blue, field
violet, value or type teal, rule or operator orange, system or page green). They are the colors of the path segments, the
[timeline blocks](timeline-blocks.md), the [carousel](carousel.md) and the [choice cards](choice-cards.md), so one color
always means one kind of thing.

Attributes: `label` (the word before the chips), property `labels` (overrides of the chip texts per kind), `kinds` (a comma list of `entity,field,value,rule,system` to limit the
chips). Texts: `str()` keys `legendTitle`, `legendEntity`, `legendField`, `legendValue`, `legendRule`, `legendSystem`
(English by default, Italian in `itStrings`). Parts: `chip`.
