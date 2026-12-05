# `<nlc-paper-stack>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/paper-stack";
```

A **stack of paper sheets**: the content sits on a sheet with nearly square corners (4px) above two slightly rotated
sheets (0.6°, −0.4°), and the whole stack moves as one. It is the paper of
[`nlc-modal-configurator`](modal-configurator.md): each screen slides with its own stack. The sheet is as tall as its
content, at least `--nlc-paper-stack-min-height`, and centered up to its maximum width. Colors are theme tokens (card,
muted, border). Not to be confused with [`nlc-paper`](paper.md), a plain surface.

The content can read `--nlc-sheet-card-bg`, `--nlc-sheet-card-radius`, `--nlc-sheet-card-shadow` and
`--nlc-sheet-inner-bg` (set by the stack) to look like wells on the paper.

| CSS property                                                                                  | Default                                  | Description                                                   |
| --------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------- |
| `--nlc-paper-stack-width`                                                                     | `--nlc-configurator-sheet-width`, 1240px | Maximum width.                                                |
| `--nlc-paper-stack-min-height`                                                                | 0                                        | Minimum height of the sheet.                                  |
| `--nlc-paper-stack-padding`                                                                   | `2rem 2.25rem 2.5rem` (1rem on phones)   | Padding of the sheet.                                         |
| `--nlc-paper-stack-backs`                                                                     | `block`                                  | `none` hides the two rotated sheets under the top one.        |
| `--nlc-paper-stack-radius`                                                                    | 4px                                      | Corners of the sheet.                                         |
| `--nlc-paper-stack-border`                                                                    | 1px in the border color                  | Border of the sheet.                                          |
| `--nlc-paper-stack-shadow`                                                                    | the paper shadow                         | Shadow of the sheet.                                          |
| `--nlc-paper-stack-bg`                                                                        | the card color                           | Background of the sheet.                                      |
| `--nlc-paper-stack-card-bg`, `--nlc-paper-stack-card-radius`, `--nlc-paper-stack-card-shadow` | the faint wells                          | What the stack passes to its content as `--nlc-sheet-card-*`. |

Set on an ancestor, these variables are inherited by every stack below it: the `metro` look of
[`nlc-modal-configurator`](modal-configurator.md) uses them to turn the paper into flat tiles.

Slot: default (the content). Part: `sheet`.

```html
<nlc-paper-stack style="--nlc-paper-stack-width: 36rem">…</nlc-paper-stack>
```

## Single sheet

`single` hides the two sheets under it: only the sheet remains (the default body of [`nlc-modal`](modal.md); `paper` on
the modal shows the stack). The stack is isolated (`isolation: isolate`), so a floating header or footer with a lower
`z-index` still stays above its sheets.
