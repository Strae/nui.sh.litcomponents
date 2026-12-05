import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./divider.scss?inline";

/**
 * Horizontal or vertical separator, optionally with a label.
 *
 * Attributes: `orientation` (`horizontal|vertical`), `variant` (`solid|dashed|dotted`),
 * `size` (`xs..xl` thickness), `label`, `label-position` (`left|center|right`).
 *
 * @slot label - Label content (overrides `label`)
 * @csspart line / label
 * @cssprop --nlc-divider-color
 */
export class nlcDivider extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    label: {},
    orientation: { reflect: true },
  };
  declare label: string;
  declare orientation: "horizontal" | "vertical";

  #internals = this.attachInternals();

  constructor() {
    super();
    this.label = "";
    this.orientation = "horizontal";
    this.#internals.role = "separator";
  }

  override willUpdate() {
    this.#internals.ariaOrientation = this.orientation;
  }

  override render() {
    if (this.orientation === "vertical") return html``;
    return this.label || this.hasSlot("label")
      ? html`<div class="labeled" part="line">
          <span part="label"><slot name="label">${this.label}</slot></span>
        </div>`
      : html`<div class="line" part="line"></div>`;
  }
}

define("nlc-divider", nlcDivider);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-divider": nlcDivider;
  }
}
