import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./text.scss?inline";

/**
 * Text with theme typography.
 *
 * Attributes: `size` (`xs..xl`), `c` (`dimmed|inherit|<color>`), `fw` (`regular|medium|bold`),
 * `ta`, `tt`, `italic`, `truncate` (`end|start`), `line-clamp` (1–10), `inline`, `inherit`,
 * plus Box style props.
 *
 * @slot - Content
 */
export class nlcText extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-text", nlcText);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-text": nlcText;
  }
}
