import MissingScss from "./missing.scss?inline";
import { html, unsafeCSS } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { str } from "../../core/strings";

/**
 * What still blocks a save or a confirm, shown on the buttons themselves: wrap the buttons (one or a group) and give the
 * list in `items`. With something missing a small count sits on the top right corner of the group and, on hover or
 * keyboard focus, an overlay above it lists the items under an intro line; a long list scrolls inside the overlay. With
 * nothing missing the buttons are shown as they are. The buttons keep their own `disabled` state: the host decides
 * whether a missing item blocks them (a guided editor) or only tells (a form that validates on submit).
 *
 * Attributes and properties: `items` (`string[]`), `intro` (default `str("confirmMissing")`), `placement` (`top`, default,
 * or `bottom`), `align` (`end`, default, or `start`: the edge of the overlay aligned with the group).
 *
 * @slot - The buttons
 * @csspart group / count / overlay / panel / intro / list
 * @cssprop --nlc-missing-max-height - Height of the overlay before it scrolls (default `min(18rem, 50vh)`)
 * @cssprop --nlc-missing-width - Width of the overlay (default `min(24rem, 80vw)`)
 */
export class nlcMissing extends nlcElement {
  static override styles = [nlcElement.styles, unsafeCSS(MissingScss)];

  static override properties = {
    items: { attribute: false },
    intro: {},
    placement: { reflect: true },
    align: { reflect: true },
  };

  declare items: string[];
  declare intro: string;
  declare placement: "top" | "bottom";
  declare align: "end" | "start";

  constructor() {
    super();
    this.items = [];
    this.intro = "";
    this.placement = "top";
    this.align = "end";
  }

  override render() {
    const items = this.items ?? [];
    if (!items.length) return html`<span part="group"><slot></slot></span>`;
    return html`<span
      part="group"
      tabindex="0"
      aria-describedby="overlay"
      data-missing
    >
      <span part="count" aria-hidden="true">${items.length}</span>
      <slot></slot>
      <span part="overlay" id="overlay" role="tooltip">
        <span part="panel" style="display:block">
          <span part="intro" style="display:block"
            >${this.intro || str("confirmMissing")}</span
          >
          <ul part="list">
            ${items.map((item) => html`<li>${item}</li>`)}
          </ul>
        </span>
      </span>
    </span>`;
  }
}

define("nlc-missing", nlcMissing);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-missing": nlcMissing;
  }
}
