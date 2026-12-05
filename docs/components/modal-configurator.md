# `<nlc-modal-configurator>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/modal-configurator";
```

The **modal configurator**: a large modal to configure something through a sequence of screens, each change of screen
sliding horizontally ([`nlc-slide-view`](slide-view.md)): forward from the right, back from the left. Built on
[`nlc-modal`](modal.md) (focus, Esc, resize).

Everything in the body slides: only the header (with the stepper row) and the footer stay, their content following the
screen. Header and footer are fixed rows with the edge shadows of [`nlc-modal`](modal.md#look) (the workspace header
and footer shadows); only the body between them scrolls. By default each screen sits on **paper**
([`nlc-paper-stack`](paper-stack.md)) on a darker desk: the screen is on a sheet with nearly square corners above two slightly rotated
sheets, and the whole stack moves with its screen. The sheet is as tall as its screen (at least the desk) and the desk
scrolls it, between header and footer; a new screen starts at the top. `plainView(view)` true: that screen has no paper
(an index of cards on the desk, or a screen that draws its own `nlc-paper-stack`, e.g. one per step of its own slides).
`flat` drops the paper everywhere. Colors and fonts are theme tokens.

`inline` (reflected, default false) puts the configurator in the page instead of over it: the `nlc-modal` is
[`inline`](modal.md#properties) and fills the configurator's container (which must give it a height, e.g. a workspace
tab), with no close button and no size switch; the screens slide as in the modal and the sheets take the whole width
(`--nlc-configurator-sheet-width: 100%`). In the `paper` look the page around already lies on a sheet, so an inline configurator draws itself flat on it: no desk, no shadows, no second sheet (the
screens are flat, `data-flat` on the host, and screens that draw their own `nlc-paper-stack` lose its frame); in the
`metro` look the screens are tiles on the full-width workspace.
`bleed` (reflected, default false, with `inline`) is for a page that gives the configurator its whole area, without a
sheet around it: the screens sit again on their paper, on a desk of
the workspace body color (`--nlc-shell-workspace-bg`), at most as wide as the workspace's sheet
(`--nlc-configurator-bleed-sheet-width`, else 72rem); the stepper row is the band right under the page header, on its
color (`--nlc-shell-header-bg`) and with the header's shadow, and the content scrolls under it (with no header row and
no stepper the desk starts under a shadow drawn at its top); the footer keeps its data and colors and becomes the
footer of the page, as wide as it, with its buttons above a floating command bar (bottom padding
`--nlc-configurator-bleed-footer-inset`).
`no-header` (reflected, default false) drops the header row (icon, title, badges, actions) when the page around shows
the title; the steps row, when there is one, stays.

The header has the icon, the title, badges and a line under it (slots), the host's own buttons (`header-actions`),
_Close_ and the size switch (_Full screen_ | _Resize_) of [`nlc-modal`](modal.md#look). With `steps` or `crumbs` a second row shows:

- the **stepper**, centered: a dot with its number per step, the label and the count, a line joining the dots (colored
  up to the current step); it scrolls horizontally when it does not fit (the current step is kept in view). A click
  fires `nlc-step`, the host changes `view`;
- the **breadcrumb** on the right (`crumbs`), where the user is among the sub-pages of the section, e.g. _List ›
  Detail_; a crumb with a `key` (not the last) is a link and fires `nlc-crumb`.

The modal is resizable on desktop, the size saved per `size-key` (see `nlc-modal`); full screen always wins. On a
phone (below 576px) it is always full screen (`fullscreen="mobile"` of the inner `nlc-modal`), and the header
commands wrap under the title while the line under it is cut with an ellipsis.

| Attribute / property                                                         | Default                                                | Description                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `opened`                                                                     | false                                                  | Open.                                                                                                                                                                                                                                                                   |
| `flat`                                                                       | false                                                  | No paper: the screens slide on the plain body.                                                                                                                                                                                                                          |
| `look` (reflected)                                                           | `paper` (or the saved choice)                          | `paper`: sheets of paper on a desk; `metro`: flat Material / Metro tiles (see [Looks](#looks)). Follows the user's page style.                                                                                                                                          |
| `size-key`                                                                   | `configurator`                                         | Key of the saved size (one per kind of configurator).                                                                                                                                                                                                                   |
| `view` (property)                                                            | `""`                                                   | Key of the current screen.                                                                                                                                                                                                                                              |
| `renderView` (property)                                                      | —                                                      | `(view) => template`: the content of a screen. Give a new function when the data it reads changes, so the screens re-render.                                                                                                                                            |
| `plainView` (property)                                                       | `() => false`                                          | `(view) => boolean`: true for a screen without the paper of the configurator.                                                                                                                                                                                           |
| `direction` (property)                                                       | `forward`                                              | Slide of the next change: `forward`, `back`, `none`.                                                                                                                                                                                                                    |
| `steps` (property)                                                           | —                                                      | `{ key, label, count?, disabled? }[]`: the stepper row.                                                                                                                                                                                                                 |
| `step` (property)                                                            | —                                                      | The current step.                                                                                                                                                                                                                                                       |
| `crumbs` (property)                                                          | —                                                      | `{ label, key? }[]`: the breadcrumb on the right of the stepper row.                                                                                                                                                                                                    |
| `expanded`                                                                   | false                                                  | Full screen (the size switch of the header: _Full screen_ / _Resize_).                                                                                                                                                                                                  |
| `mode`                                                                       | `full`                                                 | Read-only, reflected: the [mode](modal.md#look) of the inner modal, `light` below 460px of dialog width (no stepper row, icon-only commands, lower header and footer). A host styles its slotted header and footer content with `nlc-modal-configurator[mode="light"]`. |
| `close-label`, `expand-label`, `shrink-label`, `steps-label`, `crumbs-label` | strings `close`, `expand`, `shrink`, `steps`, `crumbs` | Texts.                                                                                                                                                                                                                                                                  |

Methods: `show()`, `close()` (closes at once), `requestClose()` (like the close button: `nlc-request-close` first).

| Slot                             |                                                                          |
| -------------------------------- | ------------------------------------------------------------------------ |
| `icon`, `title`, `badge`, `meta` | Header                                                                   |
| `header-actions`                 | Buttons before _Close_ and the size switch (e.g. a menu, icon and label) |
| `footer-start`                   | Start of the footer (counters, notes)                                    |
| `footer`                         | Actions of the footer                                                    |

Events: `nlc-step` (`{ key }`), `nlc-crumb` (`{ key }`), `nlc-request-close` (cancelable: `preventDefault()` keeps it open, e.g. unsaved
changes), `nlc-close`.

Closing follows [`nlc-modal`](modal.md): the _Close_ button, a footer action, Esc and a click on the dark
backdrop (each asks with `nlc-request-close` first); nothing inside the screens closes it. The header and the footer are
compact (header padding 0.65rem / 0.55rem, footer 0.5rem, steps 2rem high).

CSS: `--nlc-configurator-sheet-width` (max width of the sheet, default 1240px; `100%` when `inline`, so in a page the sheets fill the page area), `--nlc-configurator-desk-bg`
(background of the body under the sheets). The screens on the sheet can read `--nlc-sheet-card-bg`,
`--nlc-sheet-card-radius`, `--nlc-sheet-card-shadow` and `--nlc-sheet-inner-bg` to look like wells on the paper. Inside
the body, `--nlc-configurator-gutter` and `--nlc-configurator-pad` are the side and top padding of the desk and
`--nlc-paper-stack-min-height` the height of the desk, so a screen with its own paper slides can stretch them to the
edges. Parts: `steps`, `step`, `crumbs`.

```html
<nlc-modal-configurator opened .view="${view}" .renderView="${(v)" ="">
  screen(v)} .steps=${steps} .step=${step}>
  <span slot="icon">…</span>
  <span slot="title">Settings</span>
  <span slot="meta">Configuration</span>
  <div slot="footer-start">…counters…</div>
  <div slot="footer">…actions…</div>
</nlc-modal-configurator>
```

## Looks

The body follows the page-wide [modal look](modal.md#metro-look):

- **`paper`** (default): the sheets of paper on the desk described above.
- **`metro`**: a flat Material / Metro style. Square corners (2–4px), a 4px band in the primary color on top of the
  modal, no shadows between header, stepper row, body and footer, the body a plain grey (darker than the tiles in the
  dark scheme), each screen on a flat tile with a light elevation (no rotated sheets under it), the wells of the screens
  (`--nlc-sheet-card-*`) flat too, the steps as square tiles with uppercase labels and the current one filled with the
  primary color.

The choice is saved in `localStorage` (`nlc-modal-look`) and applies at once to every modal and configurator of the
page; the `look` attribute of a host sets it only until the next change of that choice. The configurator passes its
look to the inner modal (`paper` → `sheet`), which draws the metro frame, body and tiles; the configurator adds the
metro stepper row. Screens that draw their own [`nlc-paper-stack`](paper-stack.md) follow the look, because the modal sets the inherited `--nlc-paper-stack-*` variables. Fonts, spacing and the theme's colors stay the same in
both looks.

## Built on the look of `nlc-modal`

Header and footer on the card color, the darker desk, the floating footer (`--_foot`, `--_desk`), _Close_, the size switch and the
light / full modes are those of [`nlc-modal`](modal.md), which every modal now shares; the configurator renders its body with `sheet="false"`
(one paper stack per screen, sliding with it) and puts the stepper row in the modal's `subheader` slot.
