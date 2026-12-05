import { html, unsafeCSS } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./color-swatch.scss?inline";

/**
 * Color preview (shows a checkerboard behind transparent colors).
 *
 * Attributes: `color` (any CSS color), `size` (`xs..xl`), `radius`, `with-shadow`.
 *
 * @slot - Content on top of the color (e.g. a check icon)
 * @cssprop --nlc-color-swatch-size / --nlc-color-swatch-radius
 */
export class nlcColorSwatch extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = { color: {} };
  declare color: string;

  constructor() {
    super();
    this.color = "transparent";
  }

  override render() {
    return html`<span
        class="color"
        style=${styleMap({ "--_color": this.color })}
      ></span
      ><span class="content"><slot></slot></span>`;
  }
}

define("nlc-color-swatch", nlcColorSwatch);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-color-swatch": nlcColorSwatch;
  }
}
