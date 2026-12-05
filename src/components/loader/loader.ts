import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./loader.scss?inline";
import { str } from "../../core/strings";

/**
 * Loading indicator.
 *
 * Attributes: `type` (`oval|bars|dots`), `size` (`xs..xl`), `color`,
 * `label` (accessible text, default "Loading").
 *
 * @slot - Custom loader (replaces the built-in one)
 * @csspart loader
 * @cssprop --nlc-loader-size / --nlc-accent
 */
export class nlcLoader extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = { type: { reflect: true }, label: {} };
  declare type: "oval" | "bars" | "dots";
  declare label: string;

  #internals = this.attachInternals();

  constructor() {
    super();
    this.type = "oval";
    this.label = str("loading");
    this.#internals.role = "status";
  }

  override willUpdate() {
    this.#internals.ariaLabel = this.label;
  }

  override render() {
    const inner =
      this.type === "oval"
        ? html`<span class="oval" part="loader"></span>`
        : html`<span class=${this.type} part="loader"
            ><span></span><span></span><span></span
          ></span>`;
    return html`<slot>${inner}</slot>`;
  }
}

define("nlc-loader", nlcLoader);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-loader": nlcLoader;
  }
}
