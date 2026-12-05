import { html, nothing, unsafeCSS } from "lit";
import { base, define } from "../../core/nlc-element";
import { nlcCheckboxBase } from "../../core/checkbox-base";
import styles from "./switch.scss?inline";

/**
 * On/off switch: a native checkbox with `role="switch"`. Same API as `nlc-checkbox`,
 * so it also works inside `nlc-checkbox-group`.
 *
 * Extra attributes: `on-label` / `off-label` (short text inside the track).
 *
 * @slot thumb - Content of the thumb (icon)
 * @slot label / helper / error
 * @csspart root / input / thumb / track-label / label / helper / error
 * @cssprop --nlc-switch-radius / --nlc-accent
 * @fires change / input
 */
export class nlcSwitch extends nlcCheckboxBase {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcCheckboxBase.properties,
    onLabel: { attribute: "on-label" },
    offLabel: { attribute: "off-label" },
  };
  declare onLabel: string;
  declare offLabel: string;

  constructor() {
    super();
    this.inputRole = "switch";
    this.onLabel = this.offLabel = "";
  }

  protected override renderControl() {
    const trackLabel = this.checked ? this.onLabel : this.offLabel;
    return html`${super.renderControl()}
      ${
        trackLabel
          ? html`<span part="track-label" aria-hidden="true"
              >${trackLabel}</span
            >`
          : nothing
      } <span part="thumb"><slot name="thumb"></slot></span>`;
  }
}

define("nlc-switch", nlcSwitch);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-switch": nlcSwitch;
  }
}
