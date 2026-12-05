import { html, nothing, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./empty-state.scss?inline";

/**
 * Placeholder for empty lists, search results without matches, first-run screens.
 *
 * Attributes: `heading`, `description`, `align` (`center|start`).
 *
 * @slot icon - Illustration / icon
 * @slot title / description - Override `heading` / `description`
 * @slot actions - Buttons
 * @slot - Extra content under the description
 * @csspart root / icon / title / description / actions
 * @cssprop --nlc-empty-state-padding
 */
export class nlcEmptyState extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = { heading: {}, description: {} };
  declare heading: string;
  declare description: string;

  constructor() {
    super();
    this.heading = this.description = "";
  }

  override render() {
    return html`<div class="root" part="root">
      ${this.hasSlot("icon") ? html`<div part="icon"><slot name="icon"></slot></div>` : nothing}
      ${
        this.heading || this.hasSlot("title")
          ? html`<div part="title">
              <slot name="title">${this.heading}</slot>
            </div>`
          : nothing
      }
      ${
        this.description || this.hasSlot("description")
          ? html`<div part="description">
              <slot name="description">${this.description}</slot>
            </div>`
          : nothing
      }
      <slot></slot>
      ${
        this.hasSlot("actions")
          ? html`<div part="actions"><slot name="actions"></slot></div>`
          : nothing
      }
    </div>`;
  }
}

define("nlc-empty-state", nlcEmptyState);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-empty-state": nlcEmptyState;
  }
}
