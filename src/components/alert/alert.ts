import { html, nothing, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { iconClose } from "../../core/icons";
import styles from "./alert.scss?inline";
import { str } from "../../core/strings";

/**
 * Status message with optional title, icon and close button.
 *
 * Attributes: `heading`, `variant` (`light|filled|outline|default|white|transparent`,
 * default `light`), `color`, `with-close-button`, `close-label`, `role`
 * (default `alert`; use `status` for non-urgent messages).
 *
 * @slot - Message
 * @slot title - Title (overrides `heading`)
 * @slot icon - Icon
 * @csspart root / icon / title / message / close
 * @cssprop --nlc-alert-padding / --nlc-alert-radius / --nlc-accent
 * @fires nlc-close - Close button clicked (cancelable: prevent to keep it visible)
 */
export class nlcAlert extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    heading: {},
    withCloseButton: { type: Boolean, attribute: "with-close-button" },
    closeLabel: { attribute: "close-label" },
  };
  declare heading: string;
  declare withCloseButton: boolean;
  declare closeLabel: string;

  constructor() {
    super();
    this.heading = "";
    this.withCloseButton = false;
    this.closeLabel = str("close");
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "alert");
  }

  #close() {
    if (this.emit("nlc-close", undefined, true)) this.hidden = true;
  }

  override render() {
    return html`<div class="root" part="root">
      ${
        this.hasSlot("icon")
          ? html`<span part="icon"><slot name="icon"></slot></span>`
          : nothing
      }
      <div class="body">
        ${
          this.heading || this.hasSlot("title")
            ? html`<div part="title">
                <slot name="title">${this.heading}</slot>
              </div>`
            : nothing
        }
        <div part="message"><slot></slot></div>
      </div>
      ${
        this.withCloseButton
          ? html`<button
              class="close"
              part="close"
              type="button"
              aria-label=${this.closeLabel}
              @click=${this.#close}
            >
              ${iconClose}
            </button>`
          : nothing
      }
    </div>`;
  }
}

define("nlc-alert", nlcAlert);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-alert": nlcAlert;
  }
}
