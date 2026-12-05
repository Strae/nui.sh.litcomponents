import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./theme-icon.scss?inline";

/**
 * Icon wrapper with themed background.
 *
 * Attributes: `variant` (`filled|light|outline|subtle|default|transparent|white`),
 * `color`, `size` (`xs..xl`), `radius`.
 * @cssprop --nlc-theme-icon-size / --nlc-theme-icon-radius / --nlc-accent
 *
 * @slot - Content
 */
export class nlcThemeIcon extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-theme-icon", nlcThemeIcon);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-theme-icon": nlcThemeIcon;
  }
}
