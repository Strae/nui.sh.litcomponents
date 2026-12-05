import { html, nothing, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./breadcrumbs.scss?inline";
import { str } from "../../core/strings";

/**
 * Breadcrumb trail. Children (links or text) are separated automatically; the last one
 * gets `aria-current="page"`. With `max-items`, middle items collapse into an
 * expandable "…" (useful on mobile).
 *
 * Attributes: `separator` (text, default `/`), `max-items`, `label` (nav aria-label).
 *
 * @slot - Items (e.g. `nlc-anchor` / `a` elements)
 * @slot separator - Custom separator (cloned between items)
 * @csspart nav / list / separator
 * @cssprop --nlc-breadcrumbs-gap
 */
export class nlcBreadcrumbs extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    separator: {},
    maxItems: { type: Number, attribute: "max-items" },
    label: {},
    _count: { state: true },
    _expanded: { state: true },
  };
  declare separator: string;
  declare maxItems: number | undefined;
  declare label: string;
  declare _count: number;
  declare _expanded: boolean;

  #observer = new MutationObserver(() => this.#assign());

  constructor() {
    super();
    this.separator = "/";
    this.label = "Breadcrumb";
    this._count = 0;
    this._expanded = false;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#assign();
    this.#observer.observe(this, { childList: true });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  // Each child gets its own named slot so separators can be rendered between them.
  #assign() {
    const items = Array.from(this.children).filter(
      (c) => c.slot !== "separator",
    );
    items.forEach((el, i) => {
      el.slot = `item-${i}`;
      if (i === items.length - 1) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    this._count = items.length;
  }

  #separator() {
    const custom = this.querySelector(":scope > [slot=separator]");
    return html`<li part="separator" aria-hidden="true">
      ${custom ? custom.cloneNode(true) : this.separator}
    </li>`;
  }

  override render() {
    const n = this._count;
    const collapse = !this._expanded && this.maxItems && n > this.maxItems;
    // Keep the first item and the last (maxItems - 1) items.
    const tail = collapse ? Math.max(1, this.maxItems! - 1) : 0;
    const visible = Array.from({ length: n }, (_, i) => i).filter(
      (i) => !collapse || i === 0 || i >= n - tail,
    );
    return html`<nav part="nav" aria-label=${this.label}>
      <ol part="list">
        ${visible.map(
          (i, k) =>
            html`${k > 0 ? this.#separator() : nothing}
              ${
                collapse && k === 1
                  ? html`<li>
                        <button
                          class="ellipsis"
                          type="button"
                          aria-label=${str("showFullPath")}
                          @click=${() => (this._expanded = true)}
                        >
                          …
                        </button>
                      </li>
                      ${this.#separator()}`
                  : nothing
              }
              <li><slot name=${`item-${i}`}></slot></li>`,
        )}
      </ol>
    </nav>`;
  }
}

define("nlc-breadcrumbs", nlcBreadcrumbs);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-breadcrumbs": nlcBreadcrumbs;
  }
}
