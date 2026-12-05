import { html, nothing, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./badge.scss?inline";

/**
 * Small status label.
 *
 * Attributes: `variant` (`filled|light|outline|subtle|default|transparent|white|dot`),
 * `color`, `size` (`xs..xl`), `radius`, `circle`, `full-width`.
 *
 * @slot - Label
 * @slot left-section / right-section
 * @csspart label / dot
 * @cssprop --nlc-badge-height / --nlc-badge-padding-x / --nlc-badge-font-size / --nlc-badge-radius / --nlc-accent
 * @cssprop --nlc-badge-font-weight / --nlc-badge-transform - Weight (default bold) and case (default uppercase) of the text
 * @cssprop --nlc-badge-light-ink / --nlc-badge-light-border - Light variant: share of the text color in the text and of the accent in the border (default 0%)
 */
export class nlcBadge extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = { variant: { reflect: true } };
  declare variant: string | undefined;

  override render() {
    return html`${
        this.variant === "dot"
          ? html`<span class="dot" part="dot"></span>`
          : nothing
      }<slot name="left-section"></slot
      ><span class="label" part="label"><slot></slot></span
      ><slot name="right-section"></slot>`;
  }
}

define("nlc-badge", nlcBadge);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-badge": nlcBadge;
  }
}
