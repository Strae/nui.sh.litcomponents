import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./paper.scss?inline";

/**
 * Surface with theme background, radius and optional border/shadow.
 *
 * Attributes: `with-border`, `radius` (default `md`), `shadow` (`xs..xl`), plus Box
 * style props (`p`, `bg`...).
 * @cssprop --nlc-paper-bg / --nlc-paper-radius / --nlc-paper-border-color
 *
 * @slot - Content
 */
export class nlcPaper extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-paper", nlcPaper);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-paper": nlcPaper;
  }
}
