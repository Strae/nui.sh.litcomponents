import { html, unsafeCSS } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./splitter.scss?inline";
import { str } from "../../core/strings";

/**
 * Resizable panes separated by draggable gutters (mouse, touch and keyboard: the gutter
 * is a focusable `separator`; arrows resize by 1%, Shift by 10%, Home/End to the limits).
 * Every child element is a pane; the last pane takes the remaining space.
 *
 * Attributes: `orientation` (`horizontal|vertical`), `sizes` (JSON array of percentages
 * for all panes but the last, e.g. `[30]` or `[25, 50]`), `min-size` (% per pane, 10).
 *
 * @slot - Panes (any elements)
 * @csspart pane / gutter
 * @cssprop --nlc-splitter-gutter-size (8px) / --nlc-splitter-line
 * @fires change - After a resize, `detail: { sizes }`
 */
export class nlcSplitter extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    orientation: { reflect: true },
    sizes: { type: Array },
    minSize: { type: Number, attribute: "min-size" },
    _count: { state: true },
  };
  declare orientation: "horizontal" | "vertical";
  declare sizes: number[];
  declare minSize: number;
  declare _count: number;

  #observer = new MutationObserver(() => this.#assign());
  #drag: {
    index: number;
    start: number;
    sizes: number[];
    total: number;
  } | null = null;

  constructor() {
    super();
    this.orientation = "horizontal";
    this.sizes = [];
    this.minSize = 10;
    this._count = 0;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#assign();
    this.#observer.observe(this, { childList: true });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  /** Slots each light-DOM child into its own `pane-<i>` slot. */
  #assign() {
    const panes = Array.from(this.children);
    panes.forEach((p, i) => (p.slot = `pane-${i}`));
    this._count = panes.length;
  }

  /** Sizes for all panes but the last (defaults: equal split). */
  get #sizes() {
    const n = this._count;
    return Array.from(
      { length: Math.max(0, n - 1) },
      (_, i) => this.sizes[i] ?? 100 / n,
    );
  }

  /**
   * Resizes pane `index` against its next neighbour only: the pair keeps its combined size
   * and both stay at least `min-size` (percent). Results are rounded to 2 decimals.
   */
  #setSize(index: number, value: number, base = this.#sizes) {
    const sizes = [...base];
    // The pair (index, index+1) shares its space; the last pane is implicit.
    const nextIsLast = index + 1 >= sizes.length;
    const pair =
      sizes[index]! +
      (nextIsLast ? 100 - sizes.reduce((a, b) => a + b, 0) : sizes[index + 1]!);
    const v = Math.min(pair - this.minSize, Math.max(this.minSize, value));
    if (!nextIsLast) sizes[index + 1] = pair - v;
    sizes[index] = v;
    this.sizes = sizes.map((s) => +s.toFixed(2));
  }

  /** Starts a gutter drag; the move delta is applied to the sizes captured here. */
  #down(e: PointerEvent, index: number) {
    const gutter = e.currentTarget as HTMLElement;
    gutter.setPointerCapture(e.pointerId);
    gutter.setAttribute("data-dragging", "");
    const r = this.getBoundingClientRect();
    const vertical = this.orientation === "vertical";
    this.#drag = {
      index,
      start: vertical ? e.clientY : e.clientX,
      sizes: this.#sizes,
      total: vertical ? r.height : r.width,
    };
  }

  #move(e: PointerEvent) {
    const d = this.#drag;
    if (!d) return;
    const pos = this.orientation === "vertical" ? e.clientY : e.clientX;
    const delta = ((pos - d.start) / d.total) * 100;
    this.#setSize(d.index, d.sizes[d.index]! + delta, d.sizes);
  }

  #up(e: PointerEvent) {
    if (!this.#drag) return;
    (e.currentTarget as HTMLElement).removeAttribute("data-dragging");
    this.#drag = null;
    this.emit("change", { sizes: this.sizes });
  }

  /** Gutter keyboard: arrows ±1% (Shift ±10%), Home/End to the limits; fires `change`. */
  #key(e: KeyboardEvent, index: number) {
    const step = e.shiftKey ? 10 : 1;
    const cur = this.#sizes[index]!;
    const map: Record<string, number> = {
      ArrowLeft: cur - step,
      ArrowUp: cur - step,
      ArrowRight: cur + step,
      ArrowDown: cur + step,
      Home: 0,
      End: 100,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    this.#setSize(index, map[e.key]!);
    this.emit("change", { sizes: this.sizes });
  }

  override render() {
    const sizes = this.#sizes;
    const vertical = this.orientation === "vertical";
    return html`${Array.from({ length: this._count }, (_, i) => {
      const pane = html`<div
        class="pane"
        part="pane"
        style=${styleMap({ "--_size": `${sizes[i] ?? 0}%` })}
      >
        <slot name=${`pane-${i}`}></slot>
      </div>`;
      if (i === this._count - 1) return pane;
      return html`${pane}
        <div
          class="gutter"
          part="gutter"
          role="separator"
          tabindex="0"
          aria-orientation=${vertical ? "horizontal" : "vertical"}
          aria-valuemin=${this.minSize}
          aria-valuemax=${100 - this.minSize}
          aria-valuenow=${Math.round(sizes[i]!)}
          aria-label=${str("resize")}
          @pointerdown=${(e: PointerEvent) => this.#down(e, i)}
          @pointermove=${this.#move}
          @pointerup=${this.#up}
          @pointercancel=${this.#up}
          @keydown=${(e: KeyboardEvent) => this.#key(e, i)}
        ></div>`;
    })}`;
  }
}

define("nlc-splitter", nlcSplitter);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-splitter": nlcSplitter;
  }
}
