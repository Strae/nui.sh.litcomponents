import { css, html, nothing, svg, unsafeCSS } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./avatar.scss?inline";
import groupStyles from "./avatar-group.scss?inline";

const placeholder = svg`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-5 0-9 2.5-9 5.5V22h18v-2.5c0-3-4-5.5-9-5.5z"/></svg>`;

const COLORS = ["primary", "success", "warning", "danger", "info"];

/**
 * User avatar: image, initials (from `name`) or a placeholder icon.
 * The image loads lazily and decodes asynchronously. The fallback stays
 * underneath it and is visible until the image loads or if it fails.
 *
 * Attributes: `src`, `alt`, `name` (initials + accessible name), `auto-color`
 * (color derived from `name`), `variant` (default `light`), `color`, `size` (`xs..xl`),
 * `radius`.
 *
 * @slot - Custom content (icon, text), replaces initials/placeholder
 * @csspart root / image
 * @cssprop --nlc-avatar-size / --nlc-avatar-radius / --nlc-accent
 */
export class nlcAvatar extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    src: {},
    alt: {},
    name: {},
    autoColor: { type: Boolean, attribute: "auto-color" },
    _failed: { state: true },
    _loaded: { state: true },
  };
  declare src: string | undefined;
  declare alt: string | undefined;
  declare name: string;
  declare autoColor: boolean;
  declare _failed: boolean;
  declare private _loaded: boolean;

  constructor() {
    super();
    this.name = "";
    this.autoColor = false;
    this._failed = false;
    this._loaded = false;
  }

  /** Up to two uppercase initials from the first words of `name`. */
  get initials() {
    return this.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("");
  }

  override willUpdate(changed: Map<string, unknown>) {
    if (changed.has("src")) {
      this._failed = false;
      this._loaded = false;
    }
    if (this.autoColor && this.name && !this.hasAttribute("color")) {
      const hash = [...this.name].reduce(
        (h, c) => (h * 31 + c.charCodeAt(0)) | 0,
        0,
      );
      this.setAttribute("color", COLORS[Math.abs(hash) % COLORS.length]!);
    }
  }

  private async showImage(image: HTMLImageElement) {
    try {
      await image.decode();
      if (this.renderRoot.querySelector("img") === image) this._loaded = true;
    } catch {
      if (this.renderRoot.querySelector("img") === image) this._failed = true;
    }
  }

  override render() {
    const label = this.alt ?? this.name;
    const fallback = this.initials || placeholder;
    return html`<div
      class="root"
      part="root"
      role="img"
      aria-label=${label || nothing}
    >
      <slot>${fallback}</slot>
      ${
        this.src && !this._failed
          ? keyed(
              this.src,
              html`<img
                part="image"
                src=${this.src}
                alt=""
                loading="lazy"
                decoding="async"
                ?data-loaded=${this._loaded}
                @load=${(event: Event) =>
                  this.showImage(event.currentTarget as HTMLImageElement)}
                @error=${() => (this._failed = true)}
              />`,
            )
          : nothing
      }
    </div>`;
  }
}

/**
 * Overlapping row of avatars.
 *
 * @slot - `nlc-avatar` elements
 * @cssprop --nlc-avatar-group-spacing - Overlap (negative margin, default -8px)
 */
export class nlcAvatarGroup extends nlcElement {
  static override styles = [unsafeCSS(groupStyles), css``];

  override render() {
    return html`<slot
      @slotchange=${(e: Event) =>
        (e.target as HTMLSlotElement)
          .assignedElements()
          .forEach((el) => el.setAttribute("data-in-group", ""))}
    ></slot>`;
  }
}

define("nlc-avatar", nlcAvatar);
define("nlc-avatar-group", nlcAvatarGroup);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-avatar": nlcAvatar;
    "nlc-avatar-group": nlcAvatarGroup;
  }
}
