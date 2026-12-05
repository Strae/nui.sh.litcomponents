import {
  autoPosition,
  type PositionOptions,
  type PositionResult,
} from "./position";
import { runTransition, type TransitionName } from "./transitions";

/** How many times each floating element was shown: a hide that ends after a newer show leaves it open. */
const shown = new WeakMap<HTMLElement, number>();

/**
 * Shows a `[popover]` element in the top layer next to an anchor, with transition and
 * optional arrow (an `.arrow` child). Returns a function that hides it again; when the element
 * is shown again while that hide is still running its exit transition (a dropdown closed and
 * reopened quickly), the late hide leaves the new one open.
 */
export function showFloating(
  anchor: Element,
  floating: HTMLElement,
  options: PositionOptions & {
    transition?: TransitionName;
    arrowSize?: number;
  } = {},
) {
  const generation = (shown.get(floating) ?? 0) + 1;
  shown.set(floating, generation);
  if (!floating.matches(":popover-open")) floating.showPopover();
  const arrowSize = options.arrowSize ?? 8;
  const place = (r: PositionResult) => {
    const side = r.placement.split("-")[0]!;
    floating.dataset.side = side;
    // Point the arrow at the anchor's center, clamped inside the panel.
    const a = anchor.getBoundingClientRect();
    const fw = floating.offsetWidth;
    const fh = floating.offsetHeight;
    const clamp = (v: number, max: number) =>
      Math.min(Math.max(v, arrowSize), max - arrowSize * 2);
    floating.style.setProperty(
      "--_ax",
      `${clamp(a.left + a.width / 2 - r.x - arrowSize / 2, fw)}px`,
    );
    floating.style.setProperty(
      "--_ay",
      `${clamp(a.top + a.height / 2 - r.y - arrowSize / 2, fh)}px`,
    );
  };
  const stop = autoPosition(anchor, floating, options, place);
  void runTransition(floating, options.transition ?? "pop", "in");
  return async (animate = true) => {
    stop();
    if (animate)
      await runTransition(floating, options.transition ?? "pop", "out");
    if (shown.get(floating) !== generation) return;
    if (floating.matches(":popover-open")) floating.hidePopover();
  };
}
