import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./title.scss?inline";

/**
 * Heading exposed to assistive tech as `heading` with level `order`.
 *
 * Attributes: `order` (1–6, semantic level and default size), `size` (`h1..h6` or
 * `xs..xl`, visual only), plus text props (`c`, `fw`, `ta`, `tt`, `truncate`, `line-clamp`)
 * and Box style props.
 *
 * @slot - Heading text
 */
export class nlcTitle extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = { order: { type: Number, reflect: true } };
  declare order: 1 | 2 | 3 | 4 | 5 | 6;

  #internals = this.attachInternals();

  constructor() {
    super();
    this.order = 1;
    this.#internals.role = "heading";
  }

  override willUpdate() {
    this.#internals.ariaLevel = String(this.order);
  }

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-title", nlcTitle);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-title": nlcTitle;
  }
}
