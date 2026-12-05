# `<nlc-slide-view>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/slide-view";
```

A viewport that shows one view at a time and **slides** horizontally from one to the next: when `view` changes, the
old view leaves to the left and the new one comes in from the right, side by side (`direction="forward"`), or the other
way round (`back`); `none` switches at once. 600 ms `cubic-bezier(0.16, 1, 0.3, 1)`; no slide with reduced motion. The
content of a view is `renderView(view)`; the element of a view is kept while the view stays (keyed by the view), so a
leaving view keeps showing what it showed. Used by [`nlc-modal-configurator`](modal-configurator.md) and by screens
with steps.

By default each view is a layer that scrolls vertically by itself (never horizontally) and starts at the top. With
`flow` the views take the height of their content (both in the same grid cell while they slide) and the element around
scrolls them.

| Attribute / property    | Default   | Description                                                                                                                                                                                                                                                           |
| ----------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `view`                  | `""`      | Key of the current view.                                                                                                                                                                                                                                              |
| `renderView` (property) | —         | `(view) => template`. The views render in the shadow root of the slide view: styles of the host do not reach them. Return `<slot name=${view}>` and put the panels as light-DOM children (`slot="<view>"`) to keep the host's styles, or subclass and add the styles. |
| `direction`             | `forward` | `forward`, `back`, `none`.                                                                                                                                                                                                                                            |
| `flow`                  | false     | Views as tall as their content.                                                                                                                                                                                                                                       |

CSS: `--nlc-slide-padding` (padding of a layer), `--nlc-slide-bg` (background of a layer, so the views do not show
through each other while they move), `--nlc-slide-duration` in milliseconds, `--nlc-slide-distance` (a CSS length or percentage, default `100%`) and `--nlc-slide-fade` (`1` crossfades the layers). Part: `layer`.

Subclasses can wrap the content of each layer by overriding the protected `renderLayer(view)` (default
`renderView(view)`). For example, wrap each view in its own
[`nlc-paper-stack`](paper-stack.md).
