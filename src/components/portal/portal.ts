import { nlcElement, define } from "../../core/nlc-element";

/**
 * Moves its children into another container (default `document.body`) while connected,
 * to escape `overflow: hidden` / stacking contexts.
 * Note: nlc overlays (modal, popover, tooltip...) already use the native top layer
 * and don't need a portal.
 *
 * Attributes: `target` = CSS selector of the destination container.
 */
export class nlcPortal extends nlcElement {
  static override properties = { target: {} };
  declare target: string;

  #container: HTMLDivElement | null = null;
  #observer = new MutationObserver(() => this.#move());

  protected override createRenderRoot() {
    return this;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.style.display = "none";
    const dest =
      (this.target && document.querySelector(this.target)) || document.body;
    this.#container = document.createElement("div");
    this.#container.dataset.nlcPortal = "";
    dest.append(this.#container);
    this.#move();
    this.#observer.observe(this, { childList: true });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
    this.#container?.remove();
    this.#container = null;
  }

  /** The element that actually holds the portaled content. */
  get container() {
    return this.#container;
  }

  #move() {
    if (this.#container && this.childNodes.length)
      this.#container.append(...this.childNodes);
  }
}

define("nlc-portal", nlcPortal);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-portal": nlcPortal;
  }
}
