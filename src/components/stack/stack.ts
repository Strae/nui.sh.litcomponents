import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./stack.scss?inline";

/**
 * Vertical flex layout.
 *
 * Attributes: `gap` (`0|xs..xl`, responsive `gap-sm|md|lg|xl`), `align`, `justify`,
 * plus Box style props.
 *
 * @slot - Content
 */
export class nlcStack extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-stack", nlcStack);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-stack": nlcStack;
  }
}
