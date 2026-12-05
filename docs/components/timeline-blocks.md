# `<nlc-timeline-blocks>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/timeline-blocks";
```

Registers `<nlc-timeline-blocks>` and `<nlc-timeline-block>`: the **blocks of a guided editor on a timeline**, as in the
workflow step editor. Each block is an outlined card colored by what it is, with a numbered
ball on a dashed vertical line at its left and a small tag with its heading.

```html
<nlc-timeline-blocks>
  <nlc-timeline-block tone="entity" heading="Entity type">…</nlc-timeline-block>
  <nlc-timeline-block tone="field" heading="Fields">…</nlc-timeline-block>
</nlc-timeline-blocks>
```

## `nlc-timeline-block`

| Attribute     | Type                                         | Description                                                                                                                                      |
| ------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tone`        | `entity \| field \| value \| rule \| system` | Color: entity type blue, field violet, value or type teal, rule or operator orange, system or page green. Empty: neutral                         |
| `number`      | `string`                                     | Text of the ball. Empty: the position in the container (1, 2, …)                                                                                 |
| `heading`     | `string`                                     | Text of the tag; the `heading` slot overrides it                                                                                                 |
| `collapsible` | `boolean`                                    | Default true: clicking the tag (a button with a chevron, `aria-expanded`) hides or shows the content; `collapsible="false"` keeps it always open |
| `collapsed`   | `boolean`                                    | The content is hidden; reflected. Event `nlc-toggle` (`detail.collapsed`)                                                                        |

Slots: default (content), `heading`. Parts: `block`, `ball`, `tag`, `content`. Override the color with `--nlc-block-color`.

## `nlc-timeline-blocks`

Container; its children are numbered in order. Part: `list`. Role `list`.

| Attribute | Description                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| `plain`   | Drops the dashed line and the balls and keeps the outlined colored blocks (about 3rem less width on the left) |

**When to use the timeline.** The line and the numbers say "do this, then that": use them where the order matters (the
steps of a workflow, the blocks of a page, the sections of a wizard). For a form whose sections are not a sequence (identity,
settings, usage) use `plain`: the color and the tag already say what each block is. Under 640px wide the container is
always plain, because the line and the balls cost more width than they tell.

## Colors of the segments (`segmentStyles`, `segmentClass`)

`nui.sh.litcomponents/core` exports `segmentStyles` (a Lit `css` with the `.seg` outlined chips and the
`--_seg-*` colors, five fixed hues mixed with the text color so they stay distinct in every theme and hold in light and dark) and
`segmentClass(kind)` (the CSS class of a path segment kind). They are the same colors as the chips of
[token-field](token-field.md); the legend of a guided editor, the blocks and the carousel cards use them so one color
always means one kind of thing. Override per instance with `--nlc-token-root`, `--nlc-token-entity`,
`--nlc-token-field`, `--nlc-token-value` and `--nlc-token-system`.

## Collapsible rows

The rows of a guided editor that start closed (legend, live diagram, JSON) are an [accordion](accordion.md) with
`variant="contained"` and no open item at first; render the content of an item only when it is open to avoid the cost of
a diagram nobody asked for. No separate component is needed.

## Accessibility

The ball is decorative (`aria-hidden`); the heading is a real `h4`. Do not rely on color alone: the tag always names the
kind of block.
