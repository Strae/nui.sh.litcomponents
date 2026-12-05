import { css, html, nothing } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { segmentClass, segmentStyles } from "../../core/segment-styles";

/**
 * A read-only chip with the colors of the kinds of `nlc-token-field` (`root`, `container`, `entity`, `field`, `value`,
 * `system`; anything else is a dashed muted chip): for lists that show what a guided editor would show as tokens, such as
 * "where it is used" (an entity type, then its fields). With `href` the chip is a link.
 *
 * Attributes: `kind`, `href`, `target`, `label` (tooltip and accessible description).
 *
 * @slot - The text of the chip
 * @csspart chip
 */
export class nlcTokenTag extends nlcElement {
  static override styles = [
    nlcElement.styles,
    segmentStyles,
    css`
      :host {
        display: inline-flex;
        max-width: 100%;
        vertical-align: middle;
      }
      .seg {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        text-decoration: none;
      }
      a.seg:hover {
        background: color-mix(
          in srgb,
          currentColor 10%,
          var(--nlc-color-card, #fff)
        );
      }
      a.seg:focus-visible {
        outline: 1px solid currentColor;
        outline-offset: 1px;
      }
    `,
  ];
  static override properties = {
    kind: { reflect: true },
    href: {},
    target: {},
    label: {},
  };
  declare kind: string | undefined;
  declare href: string | undefined;
  declare target: string | undefined;
  declare label: string;

  constructor() {
    super();
    this.label = "";
  }

  override render() {
    const cls = `seg ${segmentClass(this.kind)}`;
    return this.href
      ? html`<a
          class=${cls}
          part="chip"
          href=${this.href}
          target=${this.target ?? nothing}
          title=${this.label || nothing}
          ><slot></slot
        ></a>`
      : html`<span class=${cls} part="chip" title=${this.label || nothing}
          ><slot></slot
        ></span>`;
  }
}

define("nlc-token-tag", nlcTokenTag);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-token-tag": nlcTokenTag;
  }
}
