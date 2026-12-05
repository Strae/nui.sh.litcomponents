import { css, html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { activeElement } from "../../core/focus";
import { nlcPopover } from "../popover/popover";
import styles from "./menu.scss?inline";
import itemStyles from "./menu-item.scss?inline";

/**
 * Menu item. Activate with click, Enter or Space (fires a normal `click`).
 *
 * Attributes: `value`, `color` (e.g. `danger`), `disabled`, `keep-open`
 * (do not close the menu when activated).
 *
 * @slot - Label
 * @slot left-section - Icon
 * @slot right-section - Shortcut / badge
 */
export class nlcMenuItem extends nlcElement {
  static override styles = [base, unsafeCSS(itemStyles)];
  static override properties = {
    value: {},
    disabled: { type: Boolean, reflect: true },
    keepOpen: { type: Boolean, attribute: "keep-open" },
  };
  declare value: string;
  declare disabled: boolean;
  declare keepOpen: boolean;

  #internals = this.attachInternals();

  constructor() {
    super();
    this.value = "";
    this.disabled = this.keepOpen = false;
    this.#internals.role = "menuitem";
    this.tabIndex = -1;
    this.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.click();
      }
    });
    this.addEventListener(
      "click",
      (e) => {
        if (this.disabled) e.stopImmediatePropagation();
      },
      { capture: true },
    );
  }

  override willUpdate() {
    this.#internals.ariaDisabled = String(this.disabled);
  }

  override render() {
    return html`<slot name="left-section"></slot
      ><span class="label"><slot></slot></span
      ><slot name="right-section"></slot>`;
  }
}

/** Non-interactive section label inside a menu. @slot - Text */
export class nlcMenuLabel extends nlcElement {
  static override styles = css`
    :host {
      display: block;
      padding: 6px var(--nlc-space-sm) 4px;
      color: var(--nlc-color-text-muted);
      font-size: var(--nlc-font-size-xs);
      font-weight: var(--nlc-font-weight-medium);
    }
  `;
  override render() {
    return html`<slot></slot>`;
  }
}

/** Separator between menu groups. */
export class nlcMenuDivider extends nlcElement {
  static override styles = css`
    :host {
      display: block;
      margin: 4px calc(var(--nlc-space-xs) * -1);
      border-top: 1px solid var(--nlc-color-border);
    }
  `;
  #internals = this.attachInternals();
  constructor() {
    super();
    this.#internals.role = "separator";
  }
}

/**
 * Dropdown menu (ARIA menu pattern). Opens from its `target`; ↑/↓/Home/End move between
 * items, typing jumps to an item, Esc/Tab close. Inherits every `nlc-popover` attribute.
 *
 * Extra attributes: `close-on-item-click` (default true).
 *
 * @slot target - The menu button
 * @slot - `nlc-menu-item`, `nlc-menu-label`, `nlc-menu-divider`
 * @fires nlc-item-click - `detail: { item, value }`
 * @cssprop --nlc-menu-min-width
 */
export class nlcMenu extends nlcPopover {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcPopover.properties,
    closeOnItemClick: {
      attribute: "close-on-item-click",
      converter: (v: string | null) => v !== "false",
    },
  };
  declare closeOnItemClick: boolean;

  #typed = "";
  #typedTimer = 0;

  constructor() {
    super();
    this.dropdownRole = "menu";
    this.placement = "bottom-start";
    this.closeOnItemClick = true;
    this.addEventListener("click", (e) => {
      const item = (e.target as Element).closest?.(
        "nlc-menu-item",
      ) as nlcMenuItem | null;
      if (!item || item.disabled || !this.contains(item)) return;
      this.emit("nlc-item-click", { item, value: item.value });
      if (this.closeOnItemClick && !item.keepOpen) this.close();
    });
  }

  /** Enabled menu items, in document order. */
  get items() {
    return Array.from(
      this.querySelectorAll<nlcMenuItem>("nlc-menu-item"),
    ).filter((i) => !i.disabled);
  }

  /** Focus the first (or last) item. */
  focusItem(which: "first" | "last" = "first") {
    const items = this.items;
    (which === "first" ? items[0] : items.at(-1))?.focus();
  }

  /** Focuses the first item, or the last when opened with ArrowUp. */
  protected override afterOpen() {
    super.afterOpen();
    requestAnimationFrame(() => this.focusItem(this.#openFrom));
  }
  #openFrom: "first" | "last" = "first";

  protected override onTargetClick() {
    this.#openFrom = "first";
    super.onTargetClick();
  }

  /**
   * Open-menu keyboard (WAI-ARIA menu): Up/Down wrap over the enabled items, Home/End,
   * Escape closes and refocuses the target, Tab closes, and printable keys type ahead
   * (prefix reset after 500 ms).
   */
  protected override onKeydown = (e: KeyboardEvent) => {
    if (!this.opened) return;
    const items = this.items;
    const current = items.indexOf(activeElement() as nlcMenuItem);
    const move = (i: number) =>
      items[(i + items.length) % items.length]?.focus();
    switch (e.key) {
      case "Escape":
        if (!this.closeOnEscape) return;
        e.stopPropagation();
        this.close();
        (this.target as HTMLElement | null)?.focus();
        return;
      case "Tab":
        this.close();
        return;
      case "ArrowDown":
        e.preventDefault();
        return move(current + 1);
      case "ArrowUp":
        e.preventDefault();
        return move(current < 0 ? -1 : current - 1);
      case "Home":
        e.preventDefault();
        return move(0);
      case "End":
        e.preventDefault();
        return move(-1);
    }
    // Typeahead: jump to the next item starting with the typed text.
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      clearTimeout(this.#typedTimer);
      this.#typed += e.key.toLowerCase();
      this.#typedTimer = window.setTimeout(() => (this.#typed = ""), 500);
      const start = Math.max(current, 0);
      const ordered = [...items.slice(start + 1), ...items.slice(0, start + 1)];
      ordered
        .find((i) =>
          i.textContent?.trim().toLowerCase().startsWith(this.#typed),
        )
        ?.focus();
    }
  };

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener("keydown", this.#onTargetKey);
  }

  // Arrow keys on the closed target open the menu (WAI-ARIA menu button).
  #onTargetKey = (e: KeyboardEvent) => {
    if (this.opened || !this.target) return;
    if (!e.composedPath().includes(this.target)) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      this.#openFrom = e.key === "ArrowDown" ? "first" : "last";
      this.open();
    }
  };
}

/**
 * Horizontal bar of menus (application menubar). ←/→ move between menu buttons; when a
 * menu is open, they open the adjacent one. Hovering another menu while one is open
 * switches to it.
 *
 * @slot - `nlc-menu` elements
 */
export class nlcMenubar extends nlcElement {
  static override styles = css`
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 2px;
    }
  `;
  #internals = this.attachInternals();

  constructor() {
    super();
    this.#internals.role = "menubar";
    this.addEventListener("keydown", this.#onKey);
    this.addEventListener("pointerover", (e) => {
      const menus = this.#menus;
      const open = menus.find((m) => m.opened);
      const over = (e.target as Element).closest?.(
        "nlc-menu",
      ) as nlcMenu | null;
      if (open && over && over !== open && menus.includes(over)) {
        open.close();
        over.open();
      }
    });
  }

  get #menus() {
    return Array.from(this.querySelectorAll<nlcMenu>(":scope > nlc-menu"));
  }

  /** Left/Right move between the menus' targets (wrapping), keeping a menu open if one was. */
  #onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const menus = this.#menus;
    const i = menus.findIndex((m) => e.composedPath().includes(m));
    if (i < 0) return;
    e.preventDefault();
    const next =
      menus[
        (i + (e.key === "ArrowRight" ? 1 : -1) + menus.length) % menus.length
      ]!;
    const wasOpen = menus[i]!.opened;
    menus[i]!.close();
    (next.target as HTMLElement | null)?.focus();
    if (wasOpen) next.open();
  };

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-menu", nlcMenu);
define("nlc-menu-item", nlcMenuItem);
define("nlc-menu-label", nlcMenuLabel);
define("nlc-menu-divider", nlcMenuDivider);
define("nlc-menubar", nlcMenubar);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-menu": nlcMenu;
    "nlc-menu-item": nlcMenuItem;
    "nlc-menu-label": nlcMenuLabel;
    "nlc-menu-divider": nlcMenuDivider;
    "nlc-menubar": nlcMenubar;
  }
}
