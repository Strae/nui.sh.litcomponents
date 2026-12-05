# `<nlc-modal>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/modal";
```

Modal dialog built on the native `<dialog>` (top layer, inert background, focus
management, Esc). Locks page scroll while open.

Attributes: `opened`, `heading`, `subheading` (after the title, separated by "·"), `size` (`wide` (default), `xl`, `lg`, `md`, `sm`, `xs`,
`auto`, or `--nlc-modal-size`), `centered`, `fullscreen` (`""` always, `"mobile"` only below 576px),
`with-close-button` (default true), `close-label`, `close-on-escape` (true),
`close-on-click-outside` (true), `lock-scroll` (true), `transition` (default `pop`),
`resizable` (true), `look` (`sheet` | `metro`), `paper`, `sheet`, `expandable`, `inline`.

**Resize.** With `resizable` (default), the _Resize_ segment of the size switch is the handle. Press and hold it (desktop mouse, not in full screen) and drag: the dialog stays centered, so the corner under the pointer moves both edges (width and height
grow together on both sides, within the viewport minus a 16px gutter, never narrower than 320px or shorter than 160px).
The size is saved in `localStorage` under `nlc-modal-sizes` (`{ "<size>": { "width", "height" } }`): **one custom size
per `size`** (`wide`, `xl`, `lg`, `md`, `sm`, `xs`), applied to every modal of that size when it opens; a saved size larger
than the screen is clamped. A double click on the icon forgets the saved size of that `size`. The focused icon also
answers the arrow keys (right/up grow, left/down shrink, 16px, Shift 64px) and saves. The icon is not shown in full
screen (`fullscreen=""`, `fullscreen="mobile"` below 576px), for `size="auto"` and on touch screens; `resizable="false"`
removes it.

**Closing.** The close button, Esc (`close-on-escape`) and a click on the backdrop (`close-on-click-outside`) request
the close (`nlc-request-close`, cancelable). The backdrop closes only when the press **started** on the backdrop as
well: selecting text or dragging in the dialog and releasing outside it never closes the modal. The modal never closes on
pointer leave. Esc is read on `keydown` (its default prevented), never through the browser's own close request: a
listener that keeps the modal open (unsaved changes) is asked again at every Esc, also when no click came in between
(Chrome would otherwise close a `<dialog>` on the second Esc). An Esc already used inside the modal (a menu, a nested
modal: `defaultPrevented`) does not close it.

**Nothing else closes a modal.** The only ways are the _Close_ button of the header, an action of the footer (the host
closes it when the action is done), Esc and a click on the dark backdrop. Components inside it (popovers, menus, alerts,
selects, nested modals) fire their own `nlc-open`, `nlc-close` and `nlc-request-close`, which bubble and are composed:
the modal stops them at its host (a listener registered in its constructor stops every such event whose
`composedPath()[0]` is not the modal itself), so a host listening `@nlc-close` on the modal sees only the modal's own and
never closes it because an inner element closed. A host that wants to keep the modal open (unsaved changes) prevents
`nlc-request-close`.

Below 576px the header wraps: the heading keeps the line beside the icon, the commands and header actions go under
it, and the meta line is cut with an ellipsis.

Sizes: `xs` 320px, `sm` 380px, `md` 440px, `lg` 620px, `xl` 780px and `wide`, the
default: from 992px up it is the viewport minus 200px of margin on every side
(width and maximum height; set the margin with `--nlc-modal-wide-margin`), below
992px the whole width minus the gutter. A modal taller than its maximum height
scrolls its body. `fullscreen="mobile"` only fills the screen below 576px; on
larger screens the modal keeps its `size`.

Document layout: `icon` + title + `badge` + `meta` in the header, a scrollable body,
and a footer with `footer-start` (totals, notes) and the actions.

## Look

Every modal has the look of [`nlc-modal-configurator`](modal-configurator.md) by default:

- **Header and footer** are compact (about one button high: header padding 0.6rem, footer 0.5rem, _Close_ 2.25rem,
  the round commands 2.125rem; the stepper row 0.3rem), with type a little smaller than the body (the
  `--nlc-font-size-*` tokens scaled by `--nlc-modal-chrome-font-scale`, 0.92, from the values the modal inherits, so
  the title, the slotted buttons and the counters follow and the user's text size still applies), on the theme's card
  color. Both are **fixed rows**: only the body between them scrolls. They cast edge shadows on the body: the header `0 6px 14px -8px rgb(0 0 0 / 0.35)` (also the second row;
  `--nlc-modal-header-shadow`), the footer the same mirrored upward, `0 -6px 14px -8px rgb(0 0 0 / 0.35)`
  (`--nlc-modal-footer-shadow`), in both looks. `--_desk` on the `dialog` part is the height of the body (a host can make
  its sheet at least that tall) and `--_foot` the height of the footer.
- **The body holds a sheet** ([`nlc-paper-stack`](paper-stack.md), part `sheet`), drawn by the user's page style:
  - **Paper** (`look="sheet"`, the default): the body is a **desk** (`--nlc-modal-desk-bg`, else the workspace body
    color `--nlc-shell-workspace-bg`, the desk of the paper style, else darker than the paper in light and dark
    schemes) with the current margins (body padding 1.5rem 2rem), and the sheet lies on it with **the two slightly
    rotated sheets under it**, padding 32/36/40px (20/22/22px in the `xs`, `sm`, `md` sizes).
  - **Material** (`look="metro"`): the sheet **fills the body**, 100% of its width and height (the body is a column, the
    sheet grows), with no border, no radius, no shadow and no sheets under it, on the card color; padding 22/26/30px
    (`--nlc-modal-material-padding`; about 14/18/19px in the small sizes).
- **Header commands**, the same in every modal (each one only where it applies): the host's `header-actions` (for
  example a menu, icon and label), _Close_ (icon and label), a vertical line, then the **size switch** (part
  `size-switch`): _Full screen_ on the left (`expandable`, part `expand`), _Resize_ on the right (`resizable`, part
  `resize`). The current one is filled: _Resize_ is pressed when the dialog is not full screen; a click on it leaves
  full screen, and held and dragged it resizes the dialog (see _Resize_). Both fire `nlc-expand` (`{ expanded }`) when
  full screen changes. Without a resize (`resizable="false"`, `size="auto"`, phones and touch screens) _Full screen_
  alone toggles.
- **Second row**: the `subheader` slot (a stepper, the document and deadline of a workflow form) stays while the body
  scrolls.
- **Modes** (`mode`, read-only, reflected; `nlc-mode-change` `{ mode }`): `full`, and `light` when the dialog is narrower
  than 460px (`nlcModal.lightWidth`: the `xs`, `sm` and `md` sizes, a narrow window, a dialog resized small). In `light` the
  second row is hidden, _Close_ shows its icon only, the commands stay on one line, the header and footer are lower and
  use a slightly smaller font; the host's `nlc-button`s slotted in the header and footer get lower too (the modal sets
  the inherited `--nlc-button-height` / `--nlc-button-padding-x`). A host styles its own slotted header and footer content from the event or the attribute
  (`nlc-modal-configurator` reflects it as well).
- **`paper`**: kept for compatibility; the stack of sheets is always drawn in the Paper look (and never in Material).
- **`sheet="false"`**: no sheet, for a host that draws its own (the configurator: one stack per screen).

### Metro look

`look="metro"` is a flat Material / Metro style for any modal: square corners (2–4px, `--nlc-modal-metro-radius`), a
4px band in the primary color on top, header and footer fixed with their edge shadows, the modal's own sheet filling the
whole body (see above). Without the modal's sheet (`sheet="false"`) the body is a plain grey (darker than the tiles in
the dark scheme) and the modal sets the inherited `--nlc-paper-stack-*` variables, so content that draws its own
[`nlc-paper-stack`](paper-stack.md) is a flat
tile with a light elevation and no rotated sheets under it.
Fonts, spacing and theme colors do not change.

The page-wide look is saved in `localStorage` (`nlc-modal-look`: `paper` or `metro`), applies at once to every modal and configurator of the page
(the window event `MODAL_LOOK_EVENT`, `nlc-modal-look`), open ones included, and is the starting look of every modal. A
`look` attribute only sets the look until the next change of that choice; there is no switch in the modal. Helpers
exported by the module: `storedModalLook()`, `setModalLook(look)`.

The small sizes (`md`, `sm`, `xs`) have narrower gutters (`--nlc-modal-gutter`). Content that is added to a slot after the
first render (a footer that appears with the data) is picked up: the modal watches its children.

## Properties

| Property                     | Attribute                      | Type                 | Default                          | Description                                                                                                                                                                                                                                                                                                                       |
| ---------------------------- | ------------------------------ | -------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `opened`                     | `opened` (reflected)           | `boolean`            | `false`                          |                                                                                                                                                                                                                                                                                                                                   |
| `heading`                    | `heading`                      | `string`             | `""`                             |                                                                                                                                                                                                                                                                                                                                   |
| `subheading`                 | `subheading`                   | `string`             | `""`                             | Subtitle after the title, separated by "·" and muted                                                                                                                                                                                                                                                                              |
| `withCloseButton`            | `with-close-button`            | `boolean`            |                                  |                                                                                                                                                                                                                                                                                                                                   |
| `closeLabel`                 | `close-label`                  | `string`             | `"Close"`                        | English default, translatable with `setStrings()`; set `close-label` to change it.                                                                                                                                                                                                                                                |
| `closeOnEscape`              | `close-on-escape`              | `boolean`            |                                  |                                                                                                                                                                                                                                                                                                                                   |
| `closeOnClickOutside`        | `close-on-click-outside`       | `boolean`            |                                  |                                                                                                                                                                                                                                                                                                                                   |
| `lockScroll`                 | `lock-scroll`                  | `boolean`            |                                  |                                                                                                                                                                                                                                                                                                                                   |
| `resizable`                  | `resizable`                    | `boolean`            | `true`                           | Header icon: hold and drag to resize live (saved per `size` in `localStorage`)                                                                                                                                                                                                                                                    |
| `transition`                 | `transition`                   | `TransitionName`     | `"pop"`                          |                                                                                                                                                                                                                                                                                                                                   |
| `look`                       | `look` (reflected)             | `"sheet" \| "metro"` | the saved choice, else `"sheet"` | Paper sheets or flat metro tiles (follows the user's page style)                                                                                                                                                                                                                                                                  |
| `paper`                      | `paper` (reflected)            | `boolean`            | `false`                          | Kept for compatibility: the Paper look always draws the sheets under the sheet                                                                                                                                                                                                                                                    |
| `sheet`                      | `sheet`                        | `boolean`            | `true`                           | `false`: the body has no sheet (the host draws its own)                                                                                                                                                                                                                                                                           |
| `expandable`                 | `expandable`                   | `boolean`            | `true`                           | The _Full screen_ segment of the size switch                                                                                                                                                                                                                                                                                      |
| `expanded`                   | `expanded` (reflected)         | `boolean`            | `false`                          | Full screen from the size switch; reset when the modal closes                                                                                                                                                                                                                                                                     |
| `mode`                       | `mode` (reflected, read-only)  | `"full" \| "light"`  | `"full"`                         | `light` below 460px of dialog width (see _Modes_)                                                                                                                                                                                                                                                                                 |
| `expandLabel`, `shrinkLabel` | `expand-label`, `shrink-label` | `string`             | `str("expand")`, `str("shrink")` | Accessible name and tooltip of the _Full screen_ segment                                                                                                                                                                                                                                                                          |
| `inline`                     | `inline` (reflected)           | `boolean`            | `false`                          | In the page instead of over it: the dialog opens with `show()` (no top layer, no backdrop, no scroll lock, no Alt hotkeys) and fills its container (the host is a block with `height: 100%`), whatever size was dragged or expanded; no resize and no _Full screen_. For a container that gives it a height, e.g. a workspace tab |
| `dialog`                     | —                              |                      |                                  |                                                                                                                                                                                                                                                                                                                                   |

## Methods

| Method    | Description |
| --------- | ----------- |
| `open()`  |             |
| `close()` |             |

## Events

| Name                    | Description                                                     |
| ----------------------- | --------------------------------------------------------------- |
| `nlc-request-close`     | Before closing from Esc/outside click/close button (cancelable) |
| `nlc-open`, `nlc-close` |                                                                 |
| `nlc-expand`            | The size switch changed full screen (`{ expanded }`)            |
| `nlc-mode-change`       | The dialog went from `full` to `light` or back (`{ mode }`)     |

## Slots

| Name             | Description                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| (default)        | Body (scrolls)                                                                                     |
| `title`          | Title content (overrides `heading`)                                                                |
| `icon`           | Icon before the title                                                                              |
| `badge`          | Badge after the title (e.g. a status)                                                              |
| `meta`           | Line under the title (number, date, customer…)                                                     |
| `footer`         | Actions                                                                                            |
| `footer-start`   | Start of the footer (totals, notes), before the actions                                            |
| `header-actions` | Buttons at the end of the header, before the resize and close buttons (they take the free space)   |
| `subheader`      | Second row of the header (a stepper, a document and deadline bar); it stays while the body scrolls |

## CSS parts

| Name                                                                                                     | Description |
| -------------------------------------------------------------------------------------------------------- | ----------- |
| `dialog`, `header`, `icon`, `heading`, `title`, `subheading`, `badge`, `meta`, `close`, `body`, `footer` |             |
| `size-switch` (the group), `expand` (_Full screen_), `resize` (_Resize_)                                 |             |
| `subheader`, `sheet` (the `nlc-paper-stack` of the body)                                                 |             |
| `footer-start`, `actions`, `header-actions`                                                              |             |

## CSS custom properties

| Name                                                                                                 | Description                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `--nlc-modal-size`, `--nlc-modal-radius`, `--nlc-modal-bg`, `--nlc-modal-footer-bg`                  |                                                                                                                                              |
| `--nlc-modal-overlay`, `--nlc-modal-overlay-blur`, `--nlc-modal-y-offset`, `--nlc-modal-wide-margin` |                                                                                                                                              |
| `--nlc-modal-desk-bg`, `--nlc-modal-gutter`, `--nlc-modal-header-bg`                                 | Desk under the sheet (default `--nlc-shell-workspace-bg`, else darker than the paper), side padding of header, desk and footer, header color |
| `--nlc-modal-header-shadow`, `--nlc-modal-footer-shadow`                                             | Edge shadows of the fixed header (and second row) and footer (default `0 6px 14px -8px rgb(0 0 0 / 0.35)` and its upward mirror)             |
| `--nlc-modal-icon-align`                                                                             | Header icon alignment. Defaults to `flex-start`.                                                                                             |
| `--nlc-modal-section-divider-style`                                                                  | Divider style inherited by sections in the modal body. Paper uses `dashed`. Material uses `solid`.                                           |
| `--nlc-modal-material-padding`                                                                       | Padding of the sheet in the Material look (default `1.375rem 1.625rem 1.875rem`, 22/26/30px)                                                 |
| `--nlc-modal-text-scale`                                                                             | Factor of all the modal's text (default 1), see [Text size by category](../README.md#text-size-by-category-and-density)                      |
| `--nlc-modal-chrome-font-scale`                                                                      | Extra factor of the header, subheader and footer text (default `0.92`), on top of `--nlc-modal-text-scale`                                   |

## Example

Adapted from `src/components/modal/modal.demo.html`, texts in English (run `npm run dev`, then `?only=modal`):

```html
<nlc-group>
  <nlc-button id="modal-open">Open modal</nlc-button>
  <nlc-button id="modal2-open" variant="light">Fullscreen on mobile</nlc-button>
</nlc-group>
<nlc-modal id="modal" heading="Confirm" centered>
  <nlc-text
    >Are you sure you want to proceed? The action cannot be undone.</nlc-text
  >
  <nlc-button slot="footer" variant="default" data-close>Undo</nlc-button>
  <nlc-button slot="footer" color="danger" data-close>Delete</nlc-button>
</nlc-modal>
<nlc-modal id="modal2" heading="Form" fullscreen="mobile" size="lg">
  <nlc-stack>
    <nlc-text-input label="Name" data-autofocus></nlc-text-input>
    <nlc-textarea label="Message" autosize></nlc-textarea>
  </nlc-stack>
  <nlc-button slot="footer" data-close>Send</nlc-button>
</nlc-modal>
<script>
  for (const [btn, id] of [
    ["modal-open", "modal"],
    ["modal2-open", "modal2"],
  ]) {
    const m = document.getElementById(id);
    document.getElementById(btn).addEventListener("click", () => m.open());
    m.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", () => m.close()),
    );
  }
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.

### Document / conversion layout

```html
<nlc-modal heading="Convert to invoice" size="lg" centered>
  <nlc-theme-icon slot="icon" variant="light" size="lg">📄</nlc-theme-icon>
  <nlc-badge slot="badge" variant="light" color="warning">Draft</nlc-badge>
  <span slot="meta">Quote QU-2026-014 · Acme Ltd · 12/10/2026</span>
  <nlc-text size="sm">The selected rows become the new invoice.</nlc-text>
  <nlc-text slot="footer-start" size="sm">Total <b>€ 12,450.00</b></nlc-text>
  <nlc-button slot="footer" variant="default">Cancel</nlc-button>
  <nlc-button slot="footer">Create invoice</nlc-button>
</nlc-modal>
```

## Alt hotkeys

While a modal is open, every visible, enabled `nlc-button` inside it (also those of the components it hosts, such as a
form or a workflow step) gets an Alt + letter (`⌥` on a Mac), hinted in the shared style of the hotkeys (`[alt+s]`:
square brackets, small capitals in the theme's mono font, a small chip of the card color; `hotkeyText()` and
`HOTKEY_HINT_STYLE` of `core`, for any other button that shows a hotkey). The hints are overlays: they take no room
(absolute, over the top-right corner of the button) and show only while Alt is held (`trackHotkeyHints()` of `core`
sets `--nlc-hotkey-hint-display` on `<html>` from the Alt keydown to its keyup; a component may set the variable to show
its own hints). The key is the first letter of its
label that is free, else a digit. The key clicks the button; the keys are by position (`event.code`) so they do not
depend on the layout, and while the modal is open nothing behind it (such as the page docks) receives them. The buttons
are scanned again while the modal is open (the buttons of a form or of a workflow step change). `hotkeys="false"` turns them
off.

Colors of the frame: the border, the header and the footer come from the theme's `border` and `surface` tokens (no accent tint, so they stay neutral in every theme and scheme); `--nlc-modal-header-bg` and `--nlc-modal-footer-bg` override them. Colors of the frame are only theme tokens.
