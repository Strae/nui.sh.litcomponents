import { html, unsafeCSS } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import styles from "./space.scss?inline";

/**
 * Empty spacer. Attributes: `h` (vertical) and/or `w` (horizontal) = `xs..xl`.
 * In flex layouts, prefer the container `gap`.
 */
export class nlcSpace extends nlcElement {
  static override styles = unsafeCSS(styles);

  override render() {
    return html``;
  }
}

define("nlc-space", nlcSpace);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-space": nlcSpace;
  }
}
