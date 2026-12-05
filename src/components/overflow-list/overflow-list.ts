import { css, html, nothing } from "lit";
import { nlcElement, define } from "../../core/nlc-element";

/**
 * Shows as many children as fit on one line and replaces the rest with a "+N" control;
 * activating it expands the list (wrapping). Useful for tags, avatars, filters.
 *
 * Attributes: `expanded`, `gap` (CSS length, default `space.xs`), `more-label`
 * (template, `{n}` = hidden count; default `+{n}`), `collapsible` (show a "less" control
 * when expanded).
 *
 * @slot - Items
 * @slot more - Custom overflow control (receives the count in `data-count`)
 * @csspart more
 * @fires nlc-overflow - Hidden count changed, `detail: { hidden }`
 */
export class nlcOverflowList extends nlcElement {
  static override styles = css`
    :host {
      display: flex;
      flex-wrap: nowrap;
      align-items: center;
      gap: var(--_gap);
      min-width: 0;
      overflow: hidden;
      --_gap: var(--nlc-overflow-list-gap, var(--nlc-space-xs));
    }
    :host([expanded]) {
      flex-wrap: wrap;
    }
    ::slotted([data-overflow-hidden]) {
      display: none !important;
    }
    ::slotted(*) {
      flex-shrink: 0;
    }
    [part="more"] {
      all: unset;
      flex-shrink: 0;
      padding: 2px 8px;
      border-radius: var(--nlc-radius-full);
      background: var(--nlc-color-surface);
      color: var(--nlc-color-text);
      font-size: var(--nlc-font-size-xs);
      font-weight: var(--nlc-font-weight-medium);
      cursor: pointer;
      white-space: nowrap;
    }
    [part="more"]:focus-visible {
      outline: 2px solid var(--nlc-color-focus-ring);
    }
  `;
  static override properties = {
    expanded: { type: Boolean, reflect: true },
    moreLabel: { attribute: "more-label" },
    collapsible: { type: Boolean },
    _hidden: { state: true },
  };
  declare expanded: boolean;
  declare moreLabel: string;
  declare collapsible: boolean;
  declare _hidden: number;

  #ro = new ResizeObserver(() => this.#measure());
  #frame = 0;

  constructor() {
    super();
    this.expanded = this.collapsible = false;
    this.moreLabel = "+{n}";
    this._hidden = 0;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#ro.observe(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#ro.disconnect();
  }

  #items() {
    return Array.from(this.children).filter(
      (c) => c.slot === "",
    ) as HTMLElement[];
  }

  // Show all, then hide from the end until the items plus the "+N" control fit.
  #measure() {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => {
      const items = this.#items();
      items.forEach((i) => i.removeAttribute("data-overflow-hidden"));
      if (this.expanded) return this.#setHidden(0);
      const avail = this.clientWidth;
      const gap = parseFloat(getComputedStyle(this).columnGap) || 0;
      const moreW = 44;
      let used = 0;
      let visible = items.length;
      for (let i = 0; i < items.length; i++) {
        const w = items[i]!.offsetWidth + (i ? gap : 0);
        const needMore = i < items.length - 1 ? moreW + gap : 0;
        if (used + w + needMore > avail) {
          visible = i;
          break;
        }
        used += w;
      }
      items
        .slice(visible)
        .forEach((i) => i.setAttribute("data-overflow-hidden", ""));
      this.#setHidden(items.length - visible);
    });
  }

  #setHidden(n: number) {
    if (n !== this._hidden) {
      this._hidden = n;
      this.emit("nlc-overflow", { hidden: n });
    }
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has("expanded")) this.#measure();
  }

  override render() {
    const label = this.moreLabel.replace("{n}", String(this._hidden));
    return html`<slot @slotchange=${() => this.#measure()}></slot> ${
        this._hidden > 0
          ? html`<slot name="more" data-count=${this._hidden}
              ><button
                part="more"
                type="button"
                aria-label=${`Mostra altri ${this._hidden}`}
                @click=${() => (this.expanded = true)}
              >
                ${label}
              </button></slot
            >`
          : this.expanded && this.collapsible
            ? html`<button
                part="more"
                type="button"
                @click=${() => (this.expanded = false)}
              >
                −
              </button>`
            : nothing
      }`;
  }
}

define("nlc-overflow-list", nlcOverflowList);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-overflow-list": nlcOverflowList;
  }
}
