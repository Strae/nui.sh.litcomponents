import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./group.scss?inline";

/**
 * Horizontal, wrapping flex layout.
 *
 * Attributes: `gap` (`0|xs..xl`, responsive `gap-sm..xl`), `align` (default `center`),
 * `justify`, `nowrap`, `grow` (children share the available width), plus Box style props.
 *
 * @slot - Content
 */
export class nlcGroup extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-group", nlcGroup);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-group": nlcGroup;
  }
}
