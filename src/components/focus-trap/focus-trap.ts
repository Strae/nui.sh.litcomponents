import { css, html } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { FocusTrapController } from "../../core/focus";

/**
 * Keeps keyboard focus inside its content while `active`. On deactivation focus returns
 * to the previously focused element. Mark the initial target with `data-autofocus`.
 *
 * @slot - Content that traps focus
 */
export class nlcFocusTrap extends nlcElement {
  static override styles = css`
    :host {
      display: contents;
    }
  `;
  static override properties = { active: { type: Boolean, reflect: true } };
  declare active: boolean;

  #trap = new FocusTrapController(this);

  constructor() {
    super();
    this.active = false;
  }

  override render() {
    return html`<slot></slot>`;
  }

  override updated(changed: Map<string, unknown>) {
    if (!changed.has("active")) return;
    if (this.active) this.#trap.activate();
    else this.#trap.deactivate();
  }
}

define("nlc-focus-trap", nlcFocusTrap);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-focus-trap": nlcFocusTrap;
  }
}
