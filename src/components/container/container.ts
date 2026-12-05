import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./container.scss?inline";

/**
 * Centered, max-width page container with horizontal padding.
 *
 * Attributes: `size` (`xs..xl`, default `md`, from theme `container.*`), `fluid` (full width).
 * @cssprop --nlc-container-padding - Inline padding (default `space.md`)
 * @cssprop --nlc-container-max-width - Overrides the max width
 *
 * @slot - Content
 */
export class nlcContainer extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-container", nlcContainer);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-container": nlcContainer;
  }
}
