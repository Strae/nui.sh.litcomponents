import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./box.scss?inline";

/**
 * Generic container with theme-aware style props (no JS cost: pure attribute selectors).
 *
 * Attributes: `p px py pt pb pl pr m mx my mt mb ml mr` = `0|xs|sm|md|lg|xl`,
 * `bg` = `surface|bg|<color>|<color>-light`, `radius` and `shadow` = `xs..xl`, `inline`.
 * Arbitrary values: use the normal `style` attribute.
 *
 * @slot - Content
 */
export class nlcBox extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-box", nlcBox);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-box": nlcBox;
  }
}
