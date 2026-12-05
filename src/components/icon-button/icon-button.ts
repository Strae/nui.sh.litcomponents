import { html, nothing, unsafeCSS } from "lit";
import { base, define } from "../../core/nlc-element";
import { iconClose } from "../../core/icons";
import { nlcButtonBase } from "../../core/button-base";
import styles from "./icon-button.scss?inline";
import { str } from "../../core/strings";

/**
 * Square button for an icon. Covers close buttons, burger menus and floating action buttons.
 * Always set `label` (accessible name), since there is no visible text.
 *
 * Attributes: everything from `nlc-button` (variant default `subtle`, color, size,
 * radius, loading, disabled, href, type) plus:
 * - `label`: accessible name (required)
 * - `preset`: `close` (built-in X) | `burger` (animated, toggles `opened` on click)
 * - `opened`: burger state, reflected to `aria-expanded`
 * - `fab`: floating action button style; with `position`
 *   (`bottom-right|bottom-left|top-right|top-left`) it is fixed to the viewport
 *
 * @slot - The icon (ignored with a `preset`)
 * @csspart button
 * @cssprop --nlc-icon-button-size / --nlc-icon-button-radius / --nlc-icon-button-fab-offset
 */
export class nlcIconButton extends nlcButtonBase {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcButtonBase.properties,
    variant: { reflect: true },
    label: {},
    preset: { reflect: true },
    opened: { type: Boolean, reflect: true },
  };
  declare label: string;
  declare preset: "close" | "burger" | undefined;
  declare opened: boolean;

  constructor() {
    super();
    this.label = "";
    this.opened = false;
    // `variant` default comes from CSS (subtle), the attribute stays unset.
    this.variant = undefined as never;
  }

  /** Button behaviour, plus the `burger` preset toggling `opened` and firing `nlc-toggle`. */
  protected override onClick(e: MouseEvent) {
    super.onClick(e);
    if (e.defaultPrevented) return;
    if (this.preset === "burger") {
      this.opened = !this.opened;
      this.emit("nlc-toggle", { opened: this.opened });
    }
  }

  protected override renderContent() {
    const content =
      this.preset === "close"
        ? iconClose
        : this.preset === "burger"
          ? html`<span class="burger"></span>`
          : html`<slot></slot>`;
    return html`${content}${
      this.loading
        ? html`<span class="loader" part="loader" aria-hidden="true"></span>`
        : nothing
    }`;
  }

  override updated(changed: Map<string, unknown>) {
    super.updated?.(changed);
    const btn = this.renderRoot.querySelector(".btn");
    if (!btn) return;
    btn.setAttribute(
      "aria-label",
      this.label || (this.preset === "close" ? str("close") : ""),
    );
    if (this.preset === "burger")
      btn.setAttribute("aria-expanded", String(this.opened));
  }
}

define("nlc-icon-button", nlcIconButton);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-icon-button": nlcIconButton;
  }
}
