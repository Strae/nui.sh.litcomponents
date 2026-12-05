import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./skeleton.scss?inline";

/**
 * Placeholder while content loads. Size it with `style` (height/width); when it wraps
 * content, removing `visible` reveals the content.
 *
 * Attributes: `visible` (default on), `circle`, `animate="false"`.
 *
 * @slot - Content hidden while loading
 * @cssprop --nlc-skeleton-bg / --nlc-skeleton-radius
 */
export class nlcSkeleton extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = { visible: { type: Boolean, reflect: true } };
  declare visible: boolean;

  #internals = this.attachInternals();

  constructor() {
    super();
    this.visible = true;
  }

  override willUpdate() {
    this.#internals.ariaBusy = String(this.visible);
  }

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-skeleton", nlcSkeleton);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-skeleton": nlcSkeleton;
  }
}
