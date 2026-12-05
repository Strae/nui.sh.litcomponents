import ConfirmBarScss from "./confirm-bar.scss?inline";
import { html, nothing, unsafeCSS } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { str } from "../../core/strings";
import "../button/button";

/**
 * The confirm bar of a guided editor: a card with a large radius and shadow, stuck to the bottom of its container, with
 * the list of what is still missing as its header and a muted footer with **Cancel** (danger outline, left) and
 * **Confirm** (primary, right). While something is missing the confirm button is disabled, so a step cannot be skipped
 * until the page is complete. In `readonly` the bar only offers **Close**.
 *
 * `docked`: the bar is anchored to the bottom of the content area instead of floating over it: full width, a top
 * border, no radius and no floating shadow. It stays sticky at the bottom of the scroll container and, with
 * `margin-top: auto`, sits at the bottom of a flex-column container that fills the window even when the page is short
 * (the container decides: see the docs). Being in the flow, it never covers the last block of the page.
 *
 * Attributes and properties: `missing` (`string[]`, the messages of what is missing; empty: nothing missing),
 * `intro` (the line above the list), `confirm-label`, `cancel-label`, `close-label`, `disabled` (blocks Confirm
 * for other reasons), `readonly`, `busy`, `docked`. Texts: `str()` keys `confirmMissing`, `confirmConfirm`, `confirmCancel`,
 * `confirmClose`.
 *
 * @slot - Extra content between the list and the buttons (for example a summary)
 * @slot actions - Extra buttons, before Confirm
 * @fires nlc-confirm - when Confirm is activated (never while something is missing)
 * @fires nlc-cancel - when Cancel (or Close in `readonly`) is activated
 * @csspart bar / missing / icon / list / footer / cancel / confirm
 * @cssprop --nlc-confirm-bar-bleed - `docked`: how far the bar extends past the container padding on each side
 *   (default 0), so it can span the whole content area
 */
export class nlcConfirmBar extends nlcElement {
  static override styles = [nlcElement.styles, unsafeCSS(ConfirmBarScss)];
  static override properties = {
    missing: { attribute: false },
    intro: {},
    confirmLabel: { attribute: "confirm-label" },
    cancelLabel: { attribute: "cancel-label" },
    closeLabel: { attribute: "close-label" },
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    busy: { type: Boolean, reflect: true },
    docked: { type: Boolean, reflect: true },
  };
  declare missing: string[];
  declare intro: string;
  declare confirmLabel: string;
  declare cancelLabel: string;
  declare closeLabel: string;
  declare disabled: boolean;
  declare readonly: boolean;
  declare busy: boolean;
  /** Anchored to the bottom of the content area (full width, top border, no radius or floating shadow). */
  declare docked: boolean;

  constructor() {
    super();
    this.missing = [];
    this.intro = this.confirmLabel = this.cancelLabel = this.closeLabel = "";
    this.disabled = this.readonly = this.busy = this.docked = false;
  }

  override render() {
    const missing = !this.readonly && this.missing.length > 0;
    return html`<div part="bar">
      ${
        missing
          ? html`<div part="missing" role="status">
              <span part="icon" aria-hidden="true">!</span>
              <div>
                <div>${this.intro || str("confirmMissing")}</div>
                <ul part="list">
                  ${this.missing.map((m) => html`<li>${m}</li>`)}
                </ul>
              </div>
            </div>`
          : nothing
      }
      <slot></slot>
      <footer part="footer">
        <nlc-button
          part="cancel"
          data-action="cancel"
          color="danger"
          variant="outline"
          @click=${() => this.emit("nlc-cancel")}
          >${
            this.readonly
              ? this.closeLabel || str("confirmClose")
              : this.cancelLabel || str("confirmCancel")
          }</nlc-button
        >
        ${
          this.readonly
            ? nothing
            : html`<span class="end"
                ><slot name="actions"></slot
                ><nlc-button
                  part="confirm"
                  data-action="confirm"
                  ?disabled=${this.disabled || this.missing.length > 0}
                  ?loading=${this.busy}
                  @click=${() => this.emit("nlc-confirm")}
                  >${this.confirmLabel || str("confirmConfirm")}</nlc-button
                ></span
              >`
        }
      </footer>
    </div>`;
  }
}

define("nlc-confirm-bar", nlcConfirmBar);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-confirm-bar": nlcConfirmBar;
  }
}
