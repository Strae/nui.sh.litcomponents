import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./timeline.scss?inline";
import itemStyles from "./timeline-item.scss?inline";

/**
 * An event of `nlc-timeline`.
 *
 * Attributes: `heading`, `line-variant` (`solid|dashed|dotted`), `color`.
 *
 * @slot - Description
 * @slot bullet - Content of the bullet (icon, avatar)
 * @slot title - Title content (overrides `heading`)
 * @csspart bullet / title / content
 */
export class nlcTimelineItem extends nlcElement {
  static override styles = [base, unsafeCSS(itemStyles)];
  static override properties = { heading: {} };
  declare heading: string;

  #internals = this.attachInternals();

  constructor() {
    super();
    this.heading = "";
    this.#internals.role = "listitem";
  }

  override render() {
    return html`<span part="bullet"><slot name="bullet"></slot></span>
      ${
        this.heading || this.hasSlot("title")
          ? html`<div part="title">
              <slot name="title">${this.heading}</slot>
            </div>`
          : nothing
      }
      <div part="content"><slot></slot></div>`;
  }
}

/**
 * Vertical list of events. Items up to `active` are highlighted.
 *
 * Attributes: `active` (index, -1 = none), `align` (`left|right`), `reverse-active`
 * (highlight from the bottom), `color`.
 *
 * @slot - `nlc-timeline-item` elements
 * @cssprop --nlc-timeline-bullet-size (20px) / --nlc-timeline-line-width (2px)
 */
export class nlcTimeline extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    active: { type: Number },
    align: {},
    reverseActive: { type: Boolean, attribute: "reverse-active" },
  };
  declare active: number;
  declare align: "left" | "right";
  declare reverseActive: boolean;

  #internals = this.attachInternals();

  constructor() {
    super();
    this.active = -1;
    this.align = "left";
    this.reverseActive = false;
    this.#internals.role = "list";
  }

  /**
   * Marks the items up to `active` (counted from the end with `reverse-active`) and their
   * connecting lines, and passes `align` and the timeline `color` down to the items.
   */
  protected override updated(_: PropertyValues) {
    const items = Array.from(
      this.querySelectorAll(":scope > nlc-timeline-item"),
    );
    const color = this.getAttribute("color");
    items.forEach((item, i) => {
      const idx = this.reverseActive ? items.length - 1 - i : i;
      item.toggleAttribute("data-active", idx <= this.active);
      // The line below an item is active when the next item is active too.
      const nextIdx = this.reverseActive ? idx - 1 : idx + 1;
      item.toggleAttribute(
        "data-line-active",
        this.reverseActive
          ? idx <= this.active && nextIdx <= this.active
          : nextIdx <= this.active,
      );
      item.setAttribute("data-align", this.align);
      if (color && !item.hasAttribute("color"))
        item.setAttribute("color", color);
    });
  }

  override render() {
    return html`<slot @slotchange=${() => this.requestUpdate()}></slot>`;
  }
}

define("nlc-timeline", nlcTimeline);
define("nlc-timeline-item", nlcTimelineItem);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-timeline": nlcTimeline;
    "nlc-timeline-item": nlcTimelineItem;
  }
}
