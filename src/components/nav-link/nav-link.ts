import { html, nothing, unsafeCSS } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { nlcElement, base, define, nextId, str } from "../../core/nlc-element";
import { iconChevronRight } from "../../core/icons";
import "../collapse/collapse";
import styles from "./nav-link.scss?inline";

/**
 * Navigation link for sidebars. Nested `nlc-nav-link` children make it a collapsible
 * group: without `href` the parent becomes a toggle button; with `href` the parent stays a
 * link and a separate chevron button (part `toggle`) opens and closes the children.
 *
 * Attributes: `href`, `target`, `label`, `description`, `active` (sets
 * `aria-current="page"`), `opened` (groups), `disabled`, `variant` (`light|filled|subtle`),
 * `color`.
 *
 * @slot - Nested `nlc-nav-link` elements
 * @slot label / description - Override the attributes
 * @slot left-section / right-section - Icons, badges
 * @csspart link / label / description / chevron / children / toggle
 * @cssprop --nlc-nav-link-indent / --nlc-nav-link-radius / --nlc-nav-link-active-bar / --nlc-accent
 * @cssprop --nlc-density-scale - Factor of the padding (default 1)
 * @cssprop --nlc-nav-link-color / --nlc-nav-link-hover-bg / --nlc-nav-link-hover-color / --nlc-nav-link-active-bg /
 *   --nlc-nav-link-active-color - Colors of the link, on hover and when active (a shadcn-like sidebar sets its own)
 * @fires nlc-toggle - Group opened/closed, `detail: { opened }`
 */
export class nlcNavLink extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    href: {},
    target: {},
    label: {},
    description: {},
    active: { type: Boolean, reflect: true },
    opened: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    _hasChildren: { state: true },
  };
  declare href: string | undefined;
  declare target: string | undefined;
  declare label: string;
  declare description: string;
  declare active: boolean;
  declare opened: boolean;
  declare disabled: boolean;
  declare _hasChildren: boolean;

  #childrenId = nextId("nlc-navlink");

  constructor() {
    super();
    this.label = this.description = "";
    this.active = this.opened = this.disabled = false;
    this._hasChildren = false;
  }

  override connectedCallback() {
    super.connectedCallback();
    // Indentation follows the nesting depth.
    let depth = 0;
    for (let p = this.parentElement; p; p = p.parentElement)
      if (p.localName === "nlc-nav-link") depth++;
    this.style.setProperty("--_depth", String(depth));
    this._hasChildren = !!this.querySelector(":scope > nlc-nav-link");
  }

  #toggle() {
    if (this.disabled) return;
    this.opened = !this.opened;
    this.emit("nlc-toggle", { opened: this.opened });
  }

  override render() {
    const content = html`<slot name="left-section"></slot>
      <span class="body">
        <span part="label"><slot name="label">${this.label}</slot></span>
        ${
          this.description || this.hasSlot("description")
            ? html`<span part="description"
                ><slot name="description">${this.description}</slot></span
              >`
            : nothing
        }
      </span>
      <slot name="right-section"></slot>
      ${
        this._hasChildren && !this.href
          ? html`<span part="chevron">${iconChevronRight}</span>`
          : nothing
      }`;
    const anchor = html`<a
      part="link"
      href=${ifDefined(this.disabled ? undefined : this.href)}
      target=${ifDefined(this.target)}
      aria-current=${this.active ? "page" : nothing}
      aria-disabled=${this.disabled ? "true" : nothing}
      role=${ifDefined(this.href ? undefined : "link")}
      tabindex=${this.disabled ? -1 : 0}
      >${content}</a
    >`;
    // A link with children: the link navigates, the chevron next to it opens the children.
    const linkGroup = html`<div class="row">
      ${anchor}<button
        part="toggle"
        type="button"
        aria-expanded=${this.opened}
        aria-controls=${this.#childrenId}
        aria-label=${str("navToggle").replace("{label}", this.label)}
        ?disabled=${this.disabled}
        @click=${this.#toggle}
      >
        <span part="chevron">${iconChevronRight}</span>
      </button>
    </div>`;
    const link =
      this._hasChildren && this.href
        ? linkGroup
        : this._hasChildren
          ? html`<button
              part="link"
              type="button"
              aria-expanded=${this.opened}
              aria-controls=${this.#childrenId}
              ?disabled=${this.disabled}
              @click=${this.#toggle}
            >
              ${content}
            </button>`
          : anchor;
    return html`${link}
    ${
      this._hasChildren
        ? html`<nlc-collapse ?opened=${this.opened}>
            <div part="children" id=${this.#childrenId}>
              <slot
                @slotchange=${() =>
                  (this._hasChildren = !!this.querySelector(
                    ":scope > nlc-nav-link",
                  ))}
              ></slot>
            </div>
          </nlc-collapse>`
        : html`<slot
            hidden
            @slotchange=${() =>
              (this._hasChildren = !!this.querySelector(
                ":scope > nlc-nav-link",
              ))}
          ></slot>`
    }`;
  }
}

define("nlc-nav-link", nlcNavLink);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-nav-link": nlcNavLink;
  }
}
