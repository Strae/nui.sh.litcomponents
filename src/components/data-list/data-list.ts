import { html, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./data-list.scss?inline";
import itemStyles from "./data-list-item.scss?inline";

/**
 * A label/value pair of `nlc-data-list`.
 *
 * Attributes: `label`.
 *
 * @slot - Value
 * @slot label - Label content (overrides `label`)
 * @csspart label / value
 */
export class nlcDataListItem extends nlcElement {
  static override styles = [base, unsafeCSS(itemStyles)];
  static override properties = { label: {} };
  declare label: string;

  constructor() {
    super();
    this.label = "";
  }

  override render() {
    return html`<div part="label" role="term">
        <slot name="label">${this.label}</slot>
      </div>
      <div part="value" role="definition"><slot></slot></div>`;
  }
}

/**
 * Description list (label/value pairs), e.g. for detail pages.
 * Mobile first: labels above values on small screens, side by side from 576px.
 *
 * Attributes: `orientation` (`responsive|horizontal|vertical`), `with-dividers`.
 *
 * @slot - `nlc-data-list-item` elements
 * @cssprop --nlc-data-list-label-width / --nlc-data-list-spacing
 */
export class nlcDataList extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    orientation: {},
    withDividers: { type: Boolean, attribute: "with-dividers" },
  };
  declare orientation: "responsive" | "horizontal" | "vertical";
  declare withDividers: boolean;

  constructor() {
    super();
    this.orientation = "responsive";
    this.withDividers = false;
  }

  protected override updated(_: PropertyValues) {
    this.querySelectorAll(":scope > nlc-data-list-item").forEach((item) => {
      item.setAttribute("data-orientation", this.orientation);
      item.toggleAttribute("data-dividers", this.withDividers);
    });
  }

  override render() {
    return html`<slot @slotchange=${() => this.requestUpdate()}></slot>`;
  }
}

define("nlc-data-list", nlcDataList);
define("nlc-data-list-item", nlcDataListItem);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-data-list": nlcDataList;
    "nlc-data-list-item": nlcDataListItem;
  }
}
