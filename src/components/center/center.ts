import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./center.scss?inline";

/**
 * Centers its content on both axes. `inline` makes it `inline-flex`.
 *
 * @slot - Content
 */
export class nlcCenter extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-center", nlcCenter);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-center": nlcCenter;
  }
}
