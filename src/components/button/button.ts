import { unsafeCSS } from "lit";
import { base, define } from "../../core/nlc-element";
import { nlcButtonBase } from "../../core/button-base";
import styles from "./button.scss?inline";

/**
 * Button. Renders a native `<button>`, or an `<a>` when `href` is set.
 * Inside a `<form>`, `type="submit"` / `type="reset"` work like native buttons.
 *
 * Attributes: `variant` (`filled|light|outline|subtle|default|transparent|white`),
 * `color`, `size` (`xs..xl`), `radius`, `disabled`, `loading`, `block` (full width),
 * `compact`, `justify` (`center|between`), `type`, `href`, `target`, `name`, `value`.
 *
 * @slot - Label
 * @slot left-section - Before the label (icon)
 * @slot right-section - After the label (icon)
 * @csspart button - The native button/anchor
 * @csspart label - Label wrapper
 * @cssprop --nlc-button-height / --nlc-button-padding-x / --nlc-button-radius
 * @cssprop --nlc-button-gap / --nlc-button-font-weight
 * @cssprop --nlc-accent / --nlc-on-accent - Custom color
 */
export class nlcButton extends nlcButtonBase {
  static override styles = [base, unsafeCSS(styles)];
}

define("nlc-button", nlcButton);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-button": nlcButton;
  }
}
