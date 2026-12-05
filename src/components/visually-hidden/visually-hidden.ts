import { css, html } from "lit";
import { nlcElement, define } from "../../core/nlc-element";

/**
 * Hides content visually while keeping it available to screen readers.
 * In SCSS use the `visually-hidden` mixin instead.
 *
 * @slot - Content announced to assistive technologies
 */
export class nlcVisuallyHidden extends nlcElement {
  static override styles = css`
    :host {
      position: absolute !important;
      width: 1px !important;
      height: 1px !important;
      padding: 0 !important;
      margin: -1px !important;
      overflow: hidden !important;
      clip: rect(0 0 0 0) !important;
      white-space: nowrap !important;
      border: 0 !important;
    }
  `;

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-visually-hidden", nlcVisuallyHidden);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-visually-hidden": nlcVisuallyHidden;
  }
}
