import { css, html } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { nlcElement, define } from "../../core/nlc-element";

/**
 * Keeps its content at a fixed aspect ratio. Slotted media (img, video, iframe)
 * fill the box with `object-fit: cover`.
 *
 * @slot - Content
 * @csspart root - The sized box
 */
export class nlcAspectRatio extends nlcElement {
  static override styles = css`
    :host {
      display: block;
    }
    [part="root"] {
      position: relative;
      width: 100%;
      overflow: hidden;
    }
    ::slotted(*) {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `;
  static override properties = { ratio: {} };
  /** Any CSS aspect-ratio value: `16/9`, `1`, `4 / 3`. */
  declare ratio: string;

  constructor() {
    super();
    this.ratio = "1";
  }

  override render() {
    return html`<div part="root" style=${styleMap({ aspectRatio: this.ratio })}>
      <slot></slot>
    </div>`;
  }
}

define("nlc-aspect-ratio", nlcAspectRatio);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-aspect-ratio": nlcAspectRatio;
  }
}
