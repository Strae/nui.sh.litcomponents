import { html, nothing, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./customer-information.scss?inline";

/**
 * Themed section for customer data forms, summaries or other supplied content.
 * Properties: `heading`, `description`.
 * @slot - Form or summary content
 * @slot icon - Decorative section icon
 * @slot actions - Controls aligned with the heading
 * @csspart root / header / icon / titles / heading / description / actions / content
 */
export class nlcCustomerInformation extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    heading: {},
    description: {},
  };

  declare heading: string;
  declare description: string;

  constructor() {
    super();
    this.heading = "";
    this.description = "";
  }

  override render() {
    const bare = !this.heading && !this.description;
    return html`<section part="root" aria-label=${this.heading || nothing}>
      <header part="header" ?hidden=${bare}>
        <span part="icon"><slot name="icon"></slot></span>
        <div part="titles">
          ${this.heading ? html`<h2 part="heading">${this.heading}</h2>` : nothing}
          ${
            this.description
              ? html`<p part="description">${this.description}</p>`
              : nothing
          }
        </div>
        <div part="actions"><slot name="actions"></slot></div>
      </header>
      <div part="content"><slot></slot></div>
    </section>`;
  }
}

define("nlc-customer-information", nlcCustomerInformation);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-customer-information": nlcCustomerInformation;
  }
}
