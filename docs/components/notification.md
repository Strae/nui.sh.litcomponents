# `<nlc-notification>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/notification";
```

Registers `<nlc-notification>`, `<nlc-notifications>`, `<nlc-toast>`.

Notification card. Use it directly, or through the `notifications` API (toasts).

Attributes: `heading`, `color`, `loading`, `with-close-button` (default true),
`with-border`, `close-label`, `meta` (a short text at the top right, e.g. "Now"), `timed` (a bar on the
bottom edge that runs down over `--nlc-notification-duration`: the time left before the auto-close; stops while hovered
or focused). The card is a tint of the accent `color` with a thick accent edge on the left, the icon (slot `icon`) in a tinted
circle and, in the slot `footer`, actions or tags under the message on a hairline.

## Properties

| Property          | Attribute             | Type                  | Default   | Description                                                                        |
| ----------------- | --------------------- | --------------------- | --------- | ---------------------------------------------------------------------------------- |
| `heading`         | `heading` (reflected) | `string \| undefined` |           |                                                                                    |
| `loading`         | `loading` (reflected) | `boolean`             | `false`   |                                                                                    |
| `withCloseButton` | `with-close-button`   | `boolean`             | `true`    |                                                                                    |
| `closeLabel`      | `close-label`         | `string`              | `"Close"` | English default, translatable with `setStrings()`; set `close-label` to change it. |

## Events

| Name        | Description          |
| ----------- | -------------------- |
| `nlc-close` | Close button clicked |

## Slots

| Name      | Description                                           |
| --------- | ----------------------------------------------------- |
| (default) | Message                                               |
| `icon`    | Icon in a colored circle (replaces the accent stripe) |

## CSS parts

| Name                                        | Description |
| ------------------------------------------- | ----------- |
| `root`, `icon`, `title`, `message`, `close` |             |

## CSS custom properties

| Name                                                                 | Description                                                                                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `--nlc-notification-bg`, `--nlc-notification-radius`, `--nlc-accent` | Background defaults to the theme `card` color (text: `cardForeground`).                                                        |
| `--nlc-notification-text-scale`                                      | Factor of all the notification's text (default 1), see [Text size by category](../README.md#text-size-by-category-and-density) |

## `<nlc-notifications>`

Fixed-position stack of notifications (created automatically by the API, one per
position). Lives in the top layer, so it stays above page content.

## `notifications` API (toasts)

```js
import { notifications } from "nui.sh.litcomponents/notification";

notifications.configure({ position: "top-right", autoClose: 5000, limit: 5 });

const id = notifications.show({
  heading: "Saving",
  message: "Uploading the file…",
  loading: true,
});
notifications.update(id, {
  loading: false,
  color: "success",
  message: "Saved",
});
notifications.hide(id); // or notifications.clean() to close them all
```

`show(options)` creates an `<nlc-notification>` in an `<nlc-notifications>`
stack (one per position, in the top layer) and returns its id. Options: `id`,
`heading`, `meta`, `message` (text or a Node), `color`, `icon` (an Element), `footer` (an Element), `loading`
(never auto-closes), `autoClose` (ms or `false`), `withCloseButton` (default
true), `withBorder`, `position` (`top-left`, `top-right`, `top-center`,
`bottom-left`, `bottom-right`, `bottom-center`), `onClose`. Defaults
(`configure`): `top-right`, 5000 ms (the bar on the bottom edge shows what is left), at most 5 visible; the others are
queued. Auto-close pauses while the notification is hovered or focused.
`role` is `alert` for `color: "danger"`, otherwise `status`.

Two more defaults of `configure`:

- `look`: `"card"` (default, `<nlc-notification>`) or `"ding"` (`<nlc-toast>`, below). With `ding` the stack keeps
  each toast at its own width, aligned to its side, 8px apart; the neighbours slide with a spring when a toast arrives
  or leaves.
- `group` (default `false`): one toast per color and position. A message whose color is already on screen joins that
  toast: its text is shown, the count grows (`×N`, the meta of a card), the timer starts again. A loading message stays
  alone; `update(id, { color })` moves a message to the toast of its new color (alone, the toast itself changes color
  and draws its glyph again). `hide(id)` removes one message (the toast when it was the last); closing a toast (its
  button or the timer) closes all its messages and calls each `onClose`. A toast that holds a message with
  `autoClose: false` does not close by itself.

## `<nlc-toast>`

The toast of `look: "ding"`, defined by the same entry. It arrives as a round badge (`--nlc-toast-size`, 44px) with the
glyph of its status drawn stroke by stroke, then a small gesture (success: a pulse and a ripple; danger: a shake;
warning: the bar drops in; info: the dot pops), and opens into a pill with the title and the message; a new text
morphs it to its new size, a repeat gives a small kick. The motion is a spring (`SPRINGS` of `core/spring.ts`, played
by the Web Animations API with a `linear()` easing); with reduced motion it only fades.

The colors are the contrast pair of the theme: `--nlc-toast-bg` /
`--nlc-toast-color` / `--nlc-toast-border`, else the dock tokens (`--nlc-dock-bg`, `--nlc-dock-color`,
`--nlc-dock-border`), else a dark pill (`#1c1917`, text `#fafaf9`) on every scheme. The status color is mixed 70% with the text color so it reads on that background.

| Attribute / property | Description                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| `heading`            | Title (bold); without it the message is the only line                                                         |
| `color`              | `success`, `danger` (`error`, `red`), `warning`, `info` (glyph drawn), `primary` or another (the `icon` slot) |
| `count`              | `×N` after the title (default 1: hidden)                                                                      |
| `loading`            | A spinner instead of the glyph                                                                                |
| `closable`           | Close button (default true): `nlc-close`                                                                      |
| `close-label`        | Its label (default the `close` string)                                                                        |
| `duration`           | ms of the time bar on the bottom edge (0: none); it pauses while hovered or focused                           |
| `position`           | `top-*` / `bottom-*`: where it comes from and the corner it grows from                                        |

Methods: `enter()` and `leave()` play the arrival and the exit (the API calls them), `restartTimer()`. Parts: `pill`,
`icon`, `body`, `title`, `count`, `message`, `close`, `timer`.

## Spring motion for lists

`nui.sh.litcomponents/core` exports the springs of the toasts for other elements: `springIn(el, options)` (an
element arrives: it rises or drops into place, fading in), `springMove(elements, before)` (FLIP: elements slide to
their new place), `SpringList` (call `before()` before a render and `after(newKeys)` after it: new items of
`[data-key]` arrive, the others slide), `springAnimate`, `springEasing` / `springTiming` (a spring as a CSS `linear()`
easing and its duration) and `SPRINGS` (`enter`, `morph`, `stack`, `pop`).

## Example

Adapted from `src/components/notification/notification.demo.html`, texts in English (run `npm run dev`, then `?only=notification`):

```html
<nlc-stack gap="sm" style="max-width: 380px">
  <nlc-notification heading="Profile updated"
    >The changes have been saved.</nlc-notification
  >
  <nlc-notification heading="Error" color="danger" with-border>
    <svg
      slot="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="3"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
    Connection to the server failed.
  </nlc-notification>
  <nlc-notification loading heading="Loading" with-close-button="false"
    >Sending data…</nlc-notification
  >
</nlc-stack>
<nlc-group>
  <nlc-button id="toast">Show notification</nlc-button>
  <nlc-button id="toast-load" variant="light">Loading → success</nlc-button>
  <nlc-button id="toast-bottom" variant="default">Bottom center</nlc-button>
</nlc-group>
<script>
  import("/src/components/notification/notification.ts").then(
    ({ notifications }) => {
      let n = 0;
      document.getElementById("toast").addEventListener("click", () =>
        notifications.show({
          heading: "Notification " + ++n,
          message: "It closes by itself after 4 seconds.",
        }),
      );
      document.getElementById("toast-load").addEventListener("click", () => {
        const id = notifications.show({
          loading: true,
          heading: "Saving",
          message: "Please wait…",
          autoClose: false,
        });
        setTimeout(
          () =>
            notifications.update(id, {
              loading: false,
              color: "success",
              heading: "Done",
              message: "Data saved.",
              autoClose: 2500,
            }),
          1500,
        );
      });
      document.getElementById("toast-bottom").addEventListener("click", () =>
        notifications.show({
          message: "Snackbar at the bottom",
          position: "bottom-center",
          color: "info",
        }),
      );
    },
  );
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.

_Last updated: 2026-11-17_
