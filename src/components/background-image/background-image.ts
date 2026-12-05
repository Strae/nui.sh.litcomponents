import { html, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./background-image.scss?inline";

/**
 * Container with a background image (hero sections, cards).
 *
 * Attributes: `src`, `overlay` (darkening gradient), plus Box style props (`p`, `radius`...).
 *
 * @slot - Content over the image
 * @csspart content
 * @cssprop --nlc-background-image-size / --nlc-background-image-position
 * @cssprop --nlc-background-image-overlay / --nlc-background-image-radius
 */
export class nlcBackgroundImage extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = { src: {} };
  declare src: string | undefined;

  protected override updated(changed: PropertyValues) {
    if (changed.has("src"))
      this.style.setProperty(
        "--_src",
        this.src ? `url("${CSS.escape(this.src)}")` : "none",
      );
  }

  override render() {
    return html`<div part="content"><slot></slot></div>`;
  }
}

define("nlc-background-image", nlcBackgroundImage);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-background-image": nlcBackgroundImage;
  }
}
