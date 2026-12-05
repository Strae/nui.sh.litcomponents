import { css, html, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { runTransition } from "../../core/transitions";
import styles from "./overlay.scss?inline";
import "../loader/loader";

/**
 * Covers its positioned parent (or the viewport with `fixed`) with a translucent layer.
 *
 * Attributes: `fixed`, `center` (center the content), `variant` (`dark|light`).
 *
 * @slot - Content on top of the overlay
 * @cssprop --nlc-overlay-bg / --nlc-overlay-z-index
 */
export class nlcOverlay extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

/**
 * Overlay with a loader, shown while `visible`. Place it in a `position: relative` parent.
 *
 * Attributes: `visible`, `variant` (default `light`), `loader-type`, `color`.
 *
 * @slot - Custom loader
 * @fires nlc-transition-end
 */
export class nlcLoadingOverlay extends nlcElement {
  static override styles = css`
    :host {
      display: contents;
    }
    :host(:not([visible])) nlc-overlay {
      display: none;
    }
  `;
  static override properties = {
    visible: { type: Boolean, reflect: true },
    variant: {},
    loaderType: { attribute: "loader-type" },
    color: {},
  };
  declare visible: boolean;
  declare variant: "light" | "dark";
  declare loaderType: "oval" | "bars" | "dots";
  declare color: string | undefined;

  constructor() {
    super();
    this.visible = false;
    this.variant = "light";
    this.loaderType = "oval";
  }

  /** Fades the overlay in / out when `visible` toggles, keeping it displayed during the exit fade. */
  override async updated(changed: PropertyValues) {
    if (!changed.has("visible") || changed.get("visible") === undefined) return;
    const overlay = this.renderRoot.querySelector("nlc-overlay");
    if (!overlay) return;
    if (this.visible) await runTransition(overlay, "fade", "in");
    else {
      overlay.style.display = "block";
      await runTransition(overlay, "fade", "out");
      overlay.style.display = "";
    }
  }

  override render() {
    return html`<nlc-overlay center variant=${this.variant} aria-busy="true">
      <slot
        ><nlc-loader
          type=${this.loaderType}
          color=${this.color ?? "primary"}
        ></nlc-loader
      ></slot>
    </nlc-overlay>`;
  }
}

define("nlc-overlay", nlcOverlay);
define("nlc-loading-overlay", nlcLoadingOverlay);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-overlay": nlcOverlay;
    "nlc-loading-overlay": nlcLoadingOverlay;
  }
}
