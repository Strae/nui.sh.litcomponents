import { css, html, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define, nextId } from "../../core/nlc-element";
import { str } from "../../core/strings";
import styles from "./tabs.scss?inline";
import tabStyles from "./tab.scss?inline";

/** Room (px) kept around a tab scrolled into view. */
const ROOM = 32;

/**
 * A tab of `nlc-tabs` (put it in the `list` slot).
 *
 * Attributes: `value`, `disabled`.
 *
 * @slot - Label
 * @slot left-section / right-section - Icons, badges
 */
export class nlcTab extends nlcElement {
  static override styles = [base, unsafeCSS(tabStyles)];
  static override properties = {
    value: { reflect: true },
    disabled: { type: Boolean, reflect: true },
  };
  declare value: string;
  declare disabled: boolean;

  constructor() {
    super();
    this.value = "";
    this.disabled = false;
  }

  override connectedCallback() {
    super.connectedCallback();
    // Tabs and panels are both in the light DOM, so plain id references work.
    this.id ||= nextId("nlc-tab");
    this.setAttribute("role", "tab");
  }

  override render() {
    return html`<slot name="left-section"></slot><slot></slot
      ><slot name="right-section"></slot>`;
  }
}

/**
 * A panel of `nlc-tabs`, shown when its `value` is the active one.
 *
 * @slot - Panel content
 */
export class nlcTabPanel extends nlcElement {
  static override styles = css`
    :host {
      display: block;
      padding-top: var(--nlc-tabs-panel-padding, var(--nlc-space-md));
    }
    :host([hidden]) {
      display: none;
    }
  `;
  static override properties = { value: { reflect: true } };
  declare value: string;

  constructor() {
    super();
    this.value = "";
  }

  override connectedCallback() {
    super.connectedCallback();
    this.id ||= nextId("nlc-tabpanel");
    this.setAttribute("role", "tabpanel");
  }

  override render() {
    return html`<slot></slot>`;
  }
}

/**
 * Tabs (WAI-ARIA tabs pattern): ←/→ (↑/↓ when vertical), Home/End; automatic activation
 * by default, `activation="manual"` to activate with Enter/Space.
 *
 * Attributes: `value`, `variant` (`default|outline|pills`), `color`, `orientation`
 * (`horizontal|vertical`), `placement` (`left|right`, vertical only), `grow`,
 * `justify` (`start|center|end`), `activation` (`auto|manual`), `keep-mounted`
 * (inactive panels stay in the DOM, hidden). A horizontal list wider than the component
 * scrolls sideways (no scrollbar): the edge with more tabs behind it fades out, and the
 * selected tab is scrolled into view.
 *
 * @slot list - `nlc-tab` elements
 * @slot - `nlc-tab-panel` elements
 * @csspart list / panels
 * @cssprop --nlc-tabs-gap / --nlc-tabs-panel-padding / --nlc-accent
 * @fires change - `detail: { value }`
 */
export class nlcTabs extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    value: { reflect: true },
    variant: { reflect: true },
    orientation: { reflect: true },
    activation: {},
  };
  declare value: string;
  declare variant: "default" | "outline" | "pills";
  declare orientation: "horizontal" | "vertical";
  declare activation: "auto" | "manual";

  constructor() {
    super();
    this.value = "";
    this.variant = "default";
    this.orientation = "horizontal";
    this.activation = "auto";
    this.addEventListener("click", (e) => {
      const tab = (e.target as Element).closest?.("nlc-tab") as nlcTab | null;
      if (tab && this.#tabs.includes(tab)) this.#select(tab);
    });
    this.addEventListener("keydown", this.#onKey);
  }

  get #tabs() {
    return Array.from(this.querySelectorAll<nlcTab>(":scope > nlc-tab"));
  }

  #list?: HTMLElement;
  #resize = new ResizeObserver(() => this.#fade());

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#resize.disconnect();
  }

  /** Marks the edges of the list that have more tabs behind them (`data-more-start` / `data-more-end`). */
  #fade = () => {
    const list = this.#list;
    if (!list) return;
    const at = Math.abs(list.scrollLeft);
    this.toggleAttribute("data-more-start", at > 1);
    this.toggleAttribute(
      "data-more-end",
      at + list.clientWidth < list.scrollWidth - 1,
    );
  };

  /** Scrolls the list (not the page) just enough to show a tab with some room around it. */
  #reveal(tab: nlcTab | undefined) {
    const list = this.#list;
    if (!list || !tab || this.orientation === "vertical") return;
    const bounds = list.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    const by =
      box.left < bounds.left + ROOM
        ? box.left - bounds.left - ROOM
        : box.right > bounds.right - ROOM
          ? box.right - bounds.right + ROOM
          : 0;
    if (!by) return;
    list.scrollBy({
      left: by,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  protected override firstUpdated(_: PropertyValues) {
    this.#list = this.renderRoot.querySelector<HTMLElement>('[part="list"]')!;
    this.#list.addEventListener("scroll", this.#fade, { passive: true });
    this.#resize.observe(this.#list);
  }

  get #panels() {
    return Array.from(
      this.querySelectorAll<nlcTabPanel>(":scope > nlc-tab-panel"),
    );
  }

  /** Selects an enabled tab (optionally focusing it); fires `change` only on a real change. */
  #select(tab: nlcTab, focus = false) {
    if (tab.disabled) return;
    if (focus) tab.focus();
    if (tab.value === this.value) return;
    this.value = tab.value;
    this.emit("change", { value: this.value });
  }

  /**
   * Arrow keys along `orientation` cycle the enabled tabs, Home/End jump to the ends. With
   * `activation="auto"` moving also selects; with `manual` it only moves focus and
   * Enter/Space selects.
   */
  #onKey = (e: KeyboardEvent) => {
    const tabs = this.#tabs.filter((t) => !t.disabled);
    const i = tabs.indexOf(e.target as nlcTab);
    if (i < 0) return;
    const vertical = this.orientation === "vertical";
    const next = vertical ? "ArrowDown" : "ArrowRight";
    const prev = vertical ? "ArrowUp" : "ArrowLeft";
    let target: nlcTab | undefined;
    if (e.key === next) target = tabs[(i + 1) % tabs.length];
    else if (e.key === prev) target = tabs[(i - 1 + tabs.length) % tabs.length];
    else if (e.key === "Home") target = tabs[0];
    else if (e.key === "End") target = tabs.at(-1);
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return this.#select(tabs[i]!);
    } else return;
    e.preventDefault();
    if (this.activation === "auto") this.#select(target!, true);
    else target!.focus();
  };

  /**
   * Wires the light-DOM tabs and panels after every update: defaults `value` to the first
   * enabled tab, sets ARIA links and the roving tabindex, forwards variant / orientation /
   * color as data attributes and hides the inactive panels.
   */
  protected override updated(changed: PropertyValues) {
    const tabs = this.#tabs;
    const panels = this.#panels;
    if (!this.value && tabs.length) {
      const first = tabs.find((t) => !t.disabled);
      if (first) this.value = first.value;
    }
    const color = this.getAttribute("color");
    for (const tab of tabs) {
      const selected = tab.value === this.value;
      const panel = panels.find((p) => p.value === tab.value);
      tab.setAttribute("aria-selected", String(selected));
      tab.setAttribute("aria-disabled", String(tab.disabled));
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute("data-variant", this.variant);
      tab.setAttribute("data-orientation", this.orientation);
      if (color) tab.setAttribute("data-color", color);
      if (panel) {
        tab.setAttribute("aria-controls", panel.id);
        panel.setAttribute("aria-labelledby", tab.id);
      }
    }
    for (const panel of panels) {
      panel.hidden = panel.value !== this.value;
      panel.tabIndex = 0;
    }
    if (changed.has("value"))
      this.#reveal(tabs.find((t) => t.value === this.value));
    this.#fade();
  }

  /** The arrows at the ends of the list: a click scrolls it by most of its width. */
  #scroll(direction: -1 | 1) {
    const list = this.#list;
    if (!list) return;
    list.scrollBy({
      left: direction * Math.max(80, list.clientWidth * 0.7),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  override render() {
    return html`<div part="bar">
        <button
          type="button"
          part="scroll scroll-start"
          tabindex="-1"
          aria-label=${str("tabsScrollStart")}
          title=${str("tabsScrollStart")}
          @click=${() => this.#scroll(-1)}
        >
          ‹
        </button>
        <div part="list" role="tablist" aria-orientation=${this.orientation}>
          <slot name="list" @slotchange=${() => this.requestUpdate()}></slot>
        </div>
        <button
          type="button"
          part="scroll scroll-end"
          tabindex="-1"
          aria-label=${str("tabsScrollEnd")}
          title=${str("tabsScrollEnd")}
          @click=${() => this.#scroll(1)}
        >
          ›
        </button>
      </div>
      <div part="panels">
        <slot @slotchange=${() => this.requestUpdate()}></slot>
      </div>`;
  }
}

define("nlc-tabs", nlcTabs);
define("nlc-tab", nlcTab);
define("nlc-tab-panel", nlcTabPanel);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-tabs": nlcTabs;
    "nlc-tab": nlcTab;
    "nlc-tab-panel": nlcTabPanel;
  }
}
