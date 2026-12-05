import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./scroll-area.scss?inline";

/**
 * Scrollable area with thin, themed native scrollbars (no JS scrollbar emulation).
 * Size it with `style="height: …"` or `max-height`.
 *
 * Attributes: `type` (`auto|always|hover|never`), `scrollbars` (`x|y|xy`),
 * `offset-scrollbars` (reserve the gutter so content does not shift).
 *
 * @slot - Scrollable content
 * @csspart viewport - The scrolling element
 * @fires nlc-scroll - On scroll, `detail: { x, y }`
 * @cssprop --nlc-scroll-area-thumb - Thumb color
 */
export class nlcScrollArea extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  /** The scrolling element, for `scrollTo()` and friends. */
  get viewport() {
    return this.renderRoot.querySelector<HTMLElement>("[part=viewport]");
  }

  #onScroll(e: Event) {
    const t = e.currentTarget as HTMLElement;
    this.emit("nlc-scroll", { x: t.scrollLeft, y: t.scrollTop });
  }

  override render() {
    return html`<div part="viewport" tabindex="0" @scroll=${this.#onScroll}>
      <slot></slot>
    </div>`;
  }
}

define("nlc-scroll-area", nlcScrollArea);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-scroll-area": nlcScrollArea;
  }
}
