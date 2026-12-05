import { LitElement, css, html, type PropertyValues } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { define } from "../../core/nlc-element";

/** Direction of a change of view: `forward` slides the new view in from the right, `back` from the left. */
export type NlcSlideDirection = "forward" | "back" | "none";

interface Layer {
  id: number;
  view: string;
}

const EASING = "cubic-bezier(0.16, 1, 0.3, 1)";
const DURATION = 600;

/**
 * A viewport that shows one view at a time and **slides** horizontally from one to the next (the screens of `nlc-modal-configurator`):
 * when `view` changes, the old view leaves to the left and the new one comes in from the right, side by side (`direction` `forward`),
 * or the other way round (`back`). Each view is a layer that scrolls vertically by itself (never horizontally) and
 * starts at the top. The content of a view is `renderView(view)`, so a leaving view keeps showing what it showed: the
 * element of a view is kept while the view stays (keyed by the view). Reduced motion: no slide.
 *
 * With `flow` the views are not scrolling layers: they take the height of their content (both in the same grid cell
 * while they slide) and the element around scrolls them.
 *
 * Properties: `view` (string key of the current view), `renderView` (`(view) => template`), `direction`, `flow`.
 * Subclasses can wrap the content of each layer by overriding `renderLayer(view)`.
 * CSS: `--nlc-slide-padding` (padding of a layer), `--nlc-slide-bg` (background of a layer, so the views do not show
 * through each other while they move), `--nlc-slide-duration`, `--nlc-slide-distance` (a CSS length or percentage, default 100%),
 * `--nlc-slide-fade` (0 or 1). Part: `layer`.
 */
export class nlcSlideView extends LitElement {
  static override styles = css`
    :host {
      position: relative;
      display: block;
      overflow: hidden;
      min-height: 0;
    }
    .layer {
      position: absolute;
      inset: 0;
      overflow-x: hidden;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: var(--nlc-slide-padding, 0);
      box-sizing: border-box;
      background: var(--nlc-slide-bg, transparent);
      will-change: transform;
    }
    .layer[inert] {
      pointer-events: none;
    }
    /* flow: the views take the height of their content and an outer element scrolls (the paper of the modal) */
    :host([flow]) {
      display: grid;
      overflow: clip;
    }
    :host([flow]) .layer {
      position: relative;
      inset: auto;
      grid-area: 1 / 1;
      overflow: visible;
      min-width: 0;
    }
  `;

  static override properties = {
    view: {},
    renderView: { attribute: false },
    direction: {},
    flow: { type: Boolean, reflect: true },
  };
  declare view: string;
  declare renderView: (view: string) => unknown;
  declare direction: NlcSlideDirection;
  /** The views take the height of their content (no scroll of their own): the page around them scrolls. */
  declare flow: boolean;

  #layers: Layer[] = [];
  #seq = 0;
  #pending:
    { from: Layer; to: Layer; direction: NlcSlideDirection } | undefined;
  #animations: Animation[] = [];

  constructor() {
    super();
    this.view = "";
    this.renderView = () => "";
    this.direction = "forward";
    this.flow = false;
  }

  protected override willUpdate(changed: PropertyValues) {
    if (!changed.has("view")) return;
    const top = this.#layers.at(-1);
    if (top?.view === this.view) return;
    this.#finish();
    const next: Layer = { id: ++this.#seq, view: this.view };
    const reduced =
      typeof matchMedia === "function" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (top && this.direction !== "none" && !reduced) {
      this.#layers = [top, next];
      this.#pending = { from: top, to: next, direction: this.direction };
    } else this.#layers = [next];
  }

  protected override updated() {
    const p = this.#pending;
    if (!p) return;
    this.#pending = undefined;
    const from = this.renderRoot.querySelector<HTMLElement>(
      `[data-layer="${p.from.id}"]`,
    );
    const to = this.renderRoot.querySelector<HTMLElement>(
      `[data-layer="${p.to.id}"]`,
    );
    if (!from || !to || typeof to.animate !== "function") {
      this.#drop(p.from);
      return;
    }
    const sign = p.direction === "back" ? -1 : 1;
    const style = getComputedStyle(this);
    const duration =
      Number.parseFloat(style.getPropertyValue("--nlc-slide-duration")) ||
      DURATION;
    const distance =
      style.getPropertyValue("--nlc-slide-distance").trim() || "100%";
    const fade = style.getPropertyValue("--nlc-slide-fade").trim() === "1";
    const offset = (direction: number) =>
      `translateX(calc(${direction} * (${distance})))`;
    const rest = "translateX(0)";
    const opts: KeyframeAnimationOptions = {
      duration,
      easing: EASING,
      fill: "both",
    };
    const a = to.animate(
      [
        { transform: offset(sign), ...(fade ? { opacity: 0 } : {}) },
        { transform: rest, opacity: 1 },
      ],
      opts,
    );
    const b = from.animate(
      [
        { transform: rest, opacity: 1 },
        { transform: offset(-sign), ...(fade ? { opacity: 0 } : {}) },
      ],
      opts,
    );
    this.#animations = [a, b];
    void a.finished
      .then(() => {
        if (this.#animations.includes(a)) this.#finish();
      })
      .catch(() => undefined);
  }

  /** Ends a running slide at once (a new view arrived): only the newest layer stays. */
  #finish() {
    for (const a of this.#animations) a.cancel();
    this.#animations = [];
    if (this.#layers.length > 1) {
      this.#layers = this.#layers.slice(-1);
      this.requestUpdate();
    }
  }

  /** The content of a layer (subclasses wrap it, e.g. in paper): `renderView(view)`. */
  protected renderLayer(view: string): unknown {
    return this.renderView(view);
  }

  #drop(layer: Layer) {
    this.#layers = this.#layers.filter((l) => l !== layer);
    this.requestUpdate();
  }

  override render() {
    const top = this.#layers.at(-1);
    return html`${repeat(
      this.#layers,
      (l) => l.id,
      (l) =>
        html`<div
          class="layer"
          part="layer"
          data-layer=${l.id}
          data-view=${l.view}
          ?inert=${l !== top}
          aria-hidden=${l !== top ? "true" : "false"}
        >
          ${this.renderLayer(l.view)}
        </div>`,
    )}`;
  }
}

define("nlc-slide-view", nlcSlideView);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-slide-view": nlcSlideView;
  }
}
