import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./flex.scss?inline";

/**
 * Flex layout with responsive direction (mobile first).
 *
 * Attributes: `direction` (`row|column|row-reverse|column-reverse`, responsive
 * `direction-sm..xl`), `wrap` (`wrap|nowrap|wrap-reverse`), `gap`, `align`, `justify`,
 * plus Box style props.
 *
 * @slot - Content
 */
export class nlcFlex extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-flex", nlcFlex);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-flex": nlcFlex;
  }
}
