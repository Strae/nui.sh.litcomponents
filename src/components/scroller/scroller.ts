import ScrollerScss from "./scroller.scss?inline";
import { html, unsafeCSS } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { iconChevronLeft, iconChevronRight } from "../../core/icons";
import { str } from "../../core/strings";

/**
 * Horizontal scroller for rows of cards/chips, with previous/next buttons and edge fades
 * that appear only when there is something to scroll. Touch users swipe natively;
 * `snap` enables scroll snapping on the children.
 *
 * Attributes: `snap`, `step` (px per button click; default 80% of the width),
 * `hide-controls-on-touch` (default true).
 *
 * @slot - Items
 * @csspart viewport / prev / next
 * @cssprop --nlc-scroller-gap / --nlc-scroller-fade-color
 */
export class nlcScroller extends nlcElement {
  static override styles = unsafeCSS(ScrollerScss);
  static override properties = {
    step: { type: Number },
    _start: { state: true },
    _end: { state: true },
  };
  declare step: number | undefined;
  declare _start: boolean;
  declare _end: boolean;

  #ro = new ResizeObserver(() => this.#check());

  constructor() {
    super();
    this._start = this._end = false;
  }

  get #viewport() {
    return this.renderRoot.querySelector<HTMLElement>("[part=viewport]");
  }

  override firstUpdated() {
    const v = this.#viewport;
    if (v) this.#ro.observe(v);
    this.#ro.observe(this);
    // Children may upgrade/lay out after the first render.
    requestAnimationFrame(() => this.#check());
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#ro.disconnect();
  }

  #check() {
    const v = this.#viewport;
    if (!v) return;
    this._start = v.scrollLeft > 1;
    this._end = v.scrollLeft + v.clientWidth < v.scrollWidth - 1;
  }

  /** Scrolls by one step in a direction. */
  scrollByStep(dir: 1 | -1) {
    const v = this.#viewport;
    if (v) v.scrollBy({ left: dir * (this.step ?? v.clientWidth * 0.8) });
  }

  override render() {
    return html`<div part="viewport" @scroll=${this.#check}>
        <slot @slotchange=${this.#check}></slot>
      </div>
      ${
        this._start
          ? html`<div class="control start">
              <button
                part="prev"
                type="button"
                aria-label=${str("scrollBackward")}
                @click=${() => this.scrollByStep(-1)}
              >
                ${iconChevronLeft}
              </button>
            </div>`
          : ""
      }
      ${
        this._end
          ? html`<div class="control end">
              <button
                part="next"
                type="button"
                aria-label=${str("scrollForward")}
                @click=${() => this.scrollByStep(1)}
              >
                ${iconChevronRight}
              </button>
            </div>`
          : ""
      }`;
  }
}

define("nlc-scroller", nlcScroller);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-scroller": nlcScroller;
  }
}
