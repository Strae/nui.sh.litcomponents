import { html, nothing, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { iconClose } from "../../core/icons";
import styles from "./pill.scss?inline";
import { str } from "../../core/strings";

/**
 * Small label, optionally removable (used for tags and multi-select values).
 *
 * Attributes: `with-remove-button`, `remove-label` (aria-label, default "Remove"),
 * `variant` (`default|contrast`), `size`, `disabled`.
 *
 * @slot - Label
 * @csspart label / remove
 * @cssprop --nlc-pill-bg / --nlc-pill-radius
 * @fires nlc-remove - Remove button clicked
 */
export class nlcPill extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    withRemoveButton: {
      type: Boolean,
      attribute: "with-remove-button",
      reflect: true,
    },
    removeLabel: { attribute: "remove-label" },
    disabled: { type: Boolean, reflect: true },
  };
  declare withRemoveButton: boolean;
  declare removeLabel: string;
  declare disabled: boolean;

  constructor() {
    super();
    this.withRemoveButton = this.disabled = false;
    this.removeLabel = str("remove");
  }

  override render() {
    return html`<span class="label" part="label"><slot></slot></span>${
        this.withRemoveButton && !this.disabled
          ? html`<button
              part="remove"
              type="button"
              tabindex="-1"
              aria-label=${this.removeLabel}
              @mousedown=${(e: Event) => e.preventDefault()}
              @click=${() => this.emit("nlc-remove")}
            >
              ${iconClose}
            </button>`
          : nothing
      }`;
  }
}

define("nlc-pill", nlcPill);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-pill": nlcPill;
  }
}
