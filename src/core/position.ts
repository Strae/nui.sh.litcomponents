/**
 * Minimal floating-element positioning (the "Popper" primitive).
 * Decision: our own ~1 kB JS instead of floating-ui (weight) or CSS anchor positioning
 * (not yet reliable across all evergreen browsers). Floating elements should live in the
 * top layer (`popover` attribute) so they use viewport coordinates and are never clipped.
 */
export type Side = "top" | "bottom" | "left" | "right";
export type Align = "start" | "center" | "end";
export type Placement = Side | `${Side}-${Exclude<Align, "center">}`;

export interface PositionOptions {
  placement?: Placement;
  /** Distance from the anchor, px. */
  offset?: number;
  /** Flip to the opposite side when there is not enough room. Default true. */
  flip?: boolean;
  /** Keep inside the viewport along the cross axis. Default true. */
  shift?: boolean;
  /** Viewport padding used by flip/shift, px. */
  padding?: number;
  /** Make the floating element at least as wide as the anchor (dropdowns). */
  matchWidth?: boolean;
}

export interface PositionResult {
  x: number;
  y: number;
  placement: Placement;
}

const opposite: Record<Side, Side> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

/** Top-left viewport coordinates of the floating rect `f` placed on `side` of the anchor `a`. */
function coords(a: DOMRect, f: DOMRect, side: Side, align: Align, gap: number) {
  const vertical = side === "top" || side === "bottom";
  let x = 0;
  let y = 0;
  if (vertical) {
    y = side === "top" ? a.top - f.height - gap : a.bottom + gap;
    x =
      align === "start"
        ? a.left
        : align === "end"
          ? a.right - f.width
          : a.left + (a.width - f.width) / 2;
  } else {
    x = side === "left" ? a.left - f.width - gap : a.right + gap;
    y =
      align === "start"
        ? a.top
        : align === "end"
          ? a.bottom - f.height
          : a.top + (a.height - f.height) / 2;
  }
  return { x, y };
}

/**
 * The CSS zoom in effect on `el` (its own and its ancestors'). Lengths set on a zoomed element are multiplied by it,
 * while `getBoundingClientRect()` reports viewport pixels: divide viewport lengths by it before writing them.
 */
export function cssZoom(el: Element): number {
  const z = (el as Element & { currentCSSZoom?: number }).currentCSSZoom;
  return z && z > 0 ? z : 1;
}

/**
 * Computes viewport coordinates for `floating` next to `anchor` (no DOM writes except the
 * `matchWidth` min-width). Flips to the opposite side only if that side actually fits,
 * then shifts along both axes to stay inside the viewport padding. The returned
 * `placement` reports the side really used.
 */
export function computePosition(
  anchor: Element,
  floating: HTMLElement,
  o: PositionOptions = {},
): PositionResult {
  const { offset = 8, flip = true, shift = true, padding = 8 } = o;
  if (o.matchWidth)
    floating.style.minWidth = `${anchor.getBoundingClientRect().width / cssZoom(floating)}px`;
  const a = anchor.getBoundingClientRect();
  const f = floating.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const [s, al] = (o.placement ?? "bottom").split("-") as [Side, Align?];
  let side = s;
  const align = al ?? "center";

  let { x, y } = coords(a, f, side, align, offset);
  if (flip) {
    const overflow =
      (side === "top" && y < padding) ||
      (side === "bottom" && y + f.height > vh - padding) ||
      (side === "left" && x < padding) ||
      (side === "right" && x + f.width > vw - padding);
    if (overflow) {
      const alt = coords(a, f, opposite[side], align, offset);
      const fits =
        side === "top" || side === "bottom"
          ? alt.y >= padding && alt.y + f.height <= vh - padding
          : alt.x >= padding && alt.x + f.width <= vw - padding;
      if (fits) {
        side = opposite[side];
        ({ x, y } = alt);
      }
    }
  }
  if (shift) {
    x = Math.min(
      Math.max(x, padding),
      Math.max(padding, vw - f.width - padding),
    );
    y = Math.min(
      Math.max(y, padding),
      Math.max(padding, vh - f.height - padding),
    );
  }
  return {
    x: Math.round(x),
    y: Math.round(y),
    placement: (al ? `${side}-${al}` : side) as Placement,
  };
}

/**
 * Positions `floating` next to `anchor` and keeps it there on scroll (any scroll container,
 * captured), viewport resize and size changes of either element. Updates are batched per
 * animation frame; `data-placement` reflects the final placement. Returns a cleanup function.
 */
export function autoPosition(
  anchor: Element,
  floating: HTMLElement,
  options: PositionOptions = {},
  onUpdate?: (r: PositionResult) => void,
) {
  let frame = 0;
  const update = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const r = computePosition(anchor, floating, options);
      const z = cssZoom(floating);
      Object.assign(floating.style, {
        position: "fixed",
        inset: "auto",
        margin: "0",
        left: `${r.x / z}px`,
        top: `${r.y / z}px`,
      });
      floating.dataset.placement = r.placement;
      onUpdate?.(r);
    });
  };
  update();
  const ro = new ResizeObserver(update);
  ro.observe(anchor);
  ro.observe(floating);
  addEventListener("scroll", update, { capture: true, passive: true });
  addEventListener("resize", update, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    removeEventListener("scroll", update, { capture: true });
    removeEventListener("resize", update);
  };
}
