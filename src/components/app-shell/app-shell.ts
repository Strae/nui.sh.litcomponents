import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./app-shell.scss?inline";

/**
 * Application layout: fixed header, side navbar, optional aside and footer.
 * Mobile first: below `navbar-breakpoint` the navbar is an off-canvas panel toggled by
 * `navbar-opened` (any element inside with `data-navbar-toggle`, e.g. a burger
 * `nlc-icon-button`, toggles it); from the breakpoint it is docked.
 *
 * Attributes: `navbar-breakpoint` (`sm|md|lg|xl`, default `sm`), `navbar-opened`,
 * `navbar-collapsed` (hide the docked navbar on desktop), `aside-breakpoint`
 * (default `md`; the aside is hidden below it).
 *
 * @slot header - Top bar (e.g. `nlc-app-bar`)
 * @slot navbar - Side navigation
 * @slot navbar-footer - Bottom of the side navigation, always visible (user menu, theme
 *   or language pickers, version)
 * @slot aside - Right sidebar
 * @slot - Main content
 * @slot footer - Footer (in flow, after main)
 * @csspart header / navbar / navbar-footer / backdrop / aside / main / footer
 * @cssprop --nlc-app-shell-header-height (60px) / --nlc-app-shell-navbar-width (260px)
 * @cssprop --nlc-app-shell-aside-width (300px) / --nlc-app-shell-padding
 * @cssprop --nlc-app-shell-bg / --nlc-app-shell-navbar-bg / --nlc-app-shell-aside-bg
 * @fires nlc-navbar-toggle - `detail: { opened }`
 */
export class nlcAppShell extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    navbarBreakpoint: { attribute: "navbar-breakpoint", reflect: true },
    navbarOpened: { type: Boolean, attribute: "navbar-opened", reflect: true },
    navbarCollapsed: {
      type: Boolean,
      attribute: "navbar-collapsed",
      reflect: true,
    },
    asideBreakpoint: { attribute: "aside-breakpoint", reflect: true },
  };
  declare navbarBreakpoint: "sm" | "md" | "lg" | "xl";
  declare navbarOpened: boolean;
  declare navbarCollapsed: boolean;
  declare asideBreakpoint: "sm" | "md" | "lg" | "xl";

  constructor() {
    super();
    this.navbarBreakpoint = "sm";
    this.asideBreakpoint = "md";
    this.navbarOpened = this.navbarCollapsed = false;
    this.addEventListener("click", (e) => {
      const toggle = (e.target as Element).closest?.("[data-navbar-toggle]");
      if (toggle && this.contains(toggle)) this.toggleNavbar();
      // Following a link in the mobile navbar closes it.
      else if (
        this.navbarOpened &&
        (e.target as Element).closest?.("a, nlc-nav-link[href]") &&
        (e.target as Element).closest?.("[slot=navbar]")
      )
        this.toggleNavbar(false);
    });
    this.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.navbarOpened) this.toggleNavbar(false);
    });
  }

  /** Opens/closes the mobile navbar (or toggles it). */
  toggleNavbar(force?: boolean) {
    this.navbarOpened = force ?? !this.navbarOpened;
    // Keep burger buttons in sync.
    this.querySelectorAll<HTMLElement & { opened?: boolean }>(
      "[data-navbar-toggle]",
    ).forEach((el) => {
      if ("opened" in el) el.opened = this.navbarOpened;
    });
    this.emit("nlc-navbar-toggle", { opened: this.navbarOpened });
  }

  override willUpdate() {
    for (const name of ["header", "navbar", "navbar-footer", "aside", "footer"])
      this.toggleAttribute(`data-has-${name}`, this.hasSlot(name));
  }

  override render() {
    const changed = () => this.requestUpdate();
    return html`<div part="header">
        <slot name="header" @slotchange=${changed}></slot>
      </div>
      <div part="backdrop" @click=${() => this.toggleNavbar(false)}></div>
      <div part="navbar">
        <slot name="navbar" @slotchange=${changed}></slot>
        <div part="navbar-footer">
          <slot name="navbar-footer" @slotchange=${changed}></slot>
        </div>
      </div>
      <div part="aside"><slot name="aside" @slotchange=${changed}></slot></div>
      <main part="main"><slot></slot></main>
      <div part="footer">
        <slot name="footer" @slotchange=${changed}></slot>
      </div>`;
  }
}

define("nlc-app-shell", nlcAppShell);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-app-shell": nlcAppShell;
  }
}
