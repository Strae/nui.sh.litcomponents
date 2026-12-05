import { html, unsafeCSS } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./anchor.scss?inline";

/**
 * Themed link.
 *
 * Attributes: `href`, `target`, `rel` (defaults to `noopener noreferrer` with
 * `target="_blank"`), `download`, `underline` (`hover|always|never`), `size`, `c`, `fw`.
 *
 * @slot - Link content
 * @csspart anchor - The native `<a>`
 * @cssprop --nlc-anchor-color
 */
export class nlcAnchor extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override shadowRootOptions = {
    ...nlcElement.shadowRootOptions,
    delegatesFocus: true,
  };
  static override properties = {
    href: {},
    target: {},
    rel: {},
    download: {},
  };
  declare href: string | undefined;
  declare target: string | undefined;
  declare rel: string | undefined;
  declare download: string | undefined;

  override render() {
    const rel =
      this.rel ??
      (this.target === "_blank" ? "noopener noreferrer" : undefined);
    return html`<a
      part="anchor"
      href=${ifDefined(this.href)}
      target=${ifDefined(this.target)}
      rel=${ifDefined(rel)}
      download=${ifDefined(this.download)}
      ><slot></slot
    ></a>`;
  }
}

define("nlc-anchor", nlcAnchor);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-anchor": nlcAnchor;
  }
}
