import { html, nothing, unsafeCSS } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { nlcElement, base, define, nextId } from "../../core/nlc-element";
import styles from "./spoiler.scss?inline";
import { str } from "../../core/strings";

/**
 * Shows the first `max-height` px of its content with a "show more" toggle.
 * The toggle appears only if the content actually overflows.
 *
 * Attributes: `max-height` (px, default 100), `show-label`, `hide-label`, `expanded`.
 *
 * @slot - Content
 * @slot show-label / hide-label - Custom toggle content
 * @csspart content / control
 * @cssprop --nlc-spoiler-fade - Fade color (match the background)
 * @fires nlc-toggle - `detail: { expanded }`
 */
export class nlcSpoiler extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    maxHeight: { type: Number, attribute: "max-height" },
    showLabel: { attribute: "show-label" },
    hideLabel: { attribute: "hide-label" },
    expanded: { type: Boolean, reflect: true },
    _overflowing: { state: true },
    _fullHeight: { state: true },
  };
  declare maxHeight: number;
  declare showLabel: string;
  declare hideLabel: string;
  declare expanded: boolean;
  declare _overflowing: boolean;
  declare _fullHeight: number;

  #id = nextId("nlc-spoiler");
  #ro = new ResizeObserver(() => this.#measure());

  constructor() {
    super();
    this.maxHeight = 100;
    this.showLabel = str("showMore");
    this.hideLabel = str("showLess");
    this.expanded = this._overflowing = false;
    this._fullHeight = 0;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#ro.disconnect();
  }

  override firstUpdated() {
    const inner = this.renderRoot.querySelector(".inner");
    if (inner) this.#ro.observe(inner);
  }

  #measure() {
    const inner = this.renderRoot.querySelector<HTMLElement>(".inner");
    if (!inner) return;
    this._fullHeight = inner.scrollHeight;
    this._overflowing = this._fullHeight > this.maxHeight;
    this.toggleAttribute("data-overflowing", this._overflowing);
  }

  #toggle() {
    this.expanded = !this.expanded;
    this.emit("nlc-toggle", { expanded: this.expanded });
  }

  override render() {
    const h = this.expanded ? this._fullHeight || 9999 : this.maxHeight;
    return html`<div
        part="content"
        id=${this.#id}
        style=${styleMap({ maxHeight: `${h}px` })}
      >
        <div class="inner"><slot></slot></div>
      </div>
      ${
        this._overflowing
          ? html`<button
              part="control"
              type="button"
              aria-expanded=${this.expanded}
              aria-controls=${this.#id}
              @click=${this.#toggle}
            >
              ${
                this.expanded
                  ? html`<slot name="hide-label">${this.hideLabel}</slot>`
                  : html`<slot name="show-label">${this.showLabel}</slot>`
              }
            </button>`
          : nothing
      }`;
  }
}

define("nlc-spoiler", nlcSpoiler);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-spoiler": nlcSpoiler;
  }
}
