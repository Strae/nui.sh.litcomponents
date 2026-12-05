import { html, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./list.scss?inline";
import itemStyles from "./list-item.scss?inline";

/**
 * An item of `nlc-list`. Nested `nlc-list` elements are supported.
 *
 * @slot - Content
 * @slot icon - Custom marker for this item
 * @csspart marker
 */
export class nlcListItem extends nlcElement {
  static override styles = [base, unsafeCSS(itemStyles)];
  static override properties = { marker: { attribute: false } };
  /** Marker set by the parent list (bullet, number or a cloned icon). */
  declare marker: unknown;

  #internals = this.attachInternals();

  constructor() {
    super();
    this.marker = "•";
    this.#internals.role = "listitem";
  }

  override render() {
    return html`<span part="marker" aria-hidden="true"
        ><slot name="icon">${this.marker}</slot></span
      >
      <div class="body"><slot></slot></div>`;
  }
}

/**
 * Bulleted or numbered list.
 *
 * Attributes: `type` (`unordered|ordered`), `start` (first number), `spacing` / `size`
 * (`xs..xl`), `center` (center marker and content vertically), `with-padding`.
 *
 * @slot - `nlc-list-item` elements
 * @slot icon - Marker cloned into every item without its own icon
 * @cssprop --nlc-list-spacing / --nlc-list-marker-color
 */
export class nlcList extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    type: { reflect: true },
    start: { type: Number },
    center: { type: Boolean },
  };
  declare type: "unordered" | "ordered";
  declare start: number;
  declare center: boolean;

  #internals = this.attachInternals();

  constructor() {
    super();
    this.type = "unordered";
    this.start = 1;
    this.center = false;
    this.#internals.role = "list";
  }

  /** Gives every item its marker: the number, a clone of the `icon` slot, or a bullet. */
  protected override updated(_: PropertyValues) {
    const icon = this.querySelector(":scope > [slot=icon]");
    Array.from(
      this.querySelectorAll<nlcListItem>(":scope > nlc-list-item"),
    ).forEach((item, i) => {
      item.marker =
        this.type === "ordered"
          ? `${this.start + i}.`
          : icon
            ? icon.cloneNode(true)
            : "•";
      item.setAttribute("data-type", this.type);
      item.toggleAttribute("data-center", this.center);
    });
  }

  override render() {
    return html`<slot @slotchange=${() => this.requestUpdate()}></slot
      ><slot name="icon" hidden></slot>`;
  }
}

define("nlc-list", nlcList);
define("nlc-list-item", nlcListItem);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-list": nlcList;
    "nlc-list-item": nlcListItem;
  }
}
