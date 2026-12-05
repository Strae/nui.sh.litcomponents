import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./code.scss?inline";

/**
 * Inline code, or a code block with `block`.
 *
 * Attributes: `block`, `color` (tinted background).
 *
 * @slot - Code
 * @csspart code - The `<code>` / `<pre>` element
 * @cssprop --nlc-code-bg
 */
export class nlcCode extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = { block: { type: Boolean, reflect: true } };
  declare block: boolean;

  constructor() {
    super();
    this.block = false;
  }

  override render() {
    return this.block
      ? html`<pre part="code"><slot></slot></pre>`
      : html`<code part="code"><slot></slot></code>`;
  }
}

define("nlc-code", nlcCode);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-code": nlcCode;
  }
}
