import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./card.scss?inline";
import sectionStyles from "./card-section.scss?inline";

/**
 * Card container. Direct `nlc-card-section` children bleed to the card edges
 * (e.g. images), the rest keeps the card padding.
 *
 * Attributes: `padding` (`0|xs..xl`, default `lg`), `radius` (default `xl`, as shadcn's
 * `rounded-xl` card), `shadow`, `with-border`.
 *
 * @slot - Content and sections
 * @cssprop --nlc-card-bg / --nlc-card-radius / --nlc-card-border-color
 * @cssprop --nlc-card-padding - Resolved padding, read by sections
 */
export class nlcCard extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

/**
 * Edge-to-edge card section. Attributes: `with-border`, `inherit-padding`.
 *
 * @slot - Content
 */
export class nlcCardSection extends nlcElement {
  static override styles = [base, unsafeCSS(sectionStyles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-card", nlcCard);
define("nlc-card-section", nlcCardSection);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-card": nlcCard;
    "nlc-card-section": nlcCardSection;
  }
}
