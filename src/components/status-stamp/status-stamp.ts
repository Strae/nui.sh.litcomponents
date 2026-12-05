import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./status-stamp.scss?inline";

const STAMP_FONT_LINK_ID = "nlc-status-stamp-font";
const STAMP_FONT_URL =
  "https://fonts.googleapis.com/css2?family=Courier+Prime:wght@700&display=swap";

export type NlcStatusStampColor =
  "primary" | "neutral" | "success" | "warning" | "danger" | "info";

/**
 * Straight document stamp with a grainy frame and crisp Courier Prime lettering.
 * Properties: `label` (or default slot), `color`
 * (`primary|neutral|success|warning|danger|info`, default `neutral`),
 * `size` (`xs|sm|md`, default `md`).
 * @slot icon - Optional decorative status icon
 * @csspart stamp / label
 */
export class nlcStatusStamp extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    label: {},
    color: { reflect: true },
    size: { reflect: true },
  };

  declare label: string;
  declare color: NlcStatusStampColor;
  declare size: "xs" | "sm" | "md";

  constructor() {
    super();
    this.label = "";
    this.color = "neutral";
    this.size = "md";
  }

  override connectedCallback() {
    super.connectedCallback();
    const doc = this.ownerDocument;
    if (doc.head && !doc.getElementById(STAMP_FONT_LINK_ID)) {
      const link = doc.createElement("link");
      link.id = STAMP_FONT_LINK_ID;
      link.rel = "stylesheet";
      link.href = STAMP_FONT_URL;
      doc.head.append(link);
    }
  }

  override render() {
    return html`<span part="stamp" class="stamp">
      <slot name="icon"></slot
      ><span part="label"><slot>${this.label}</slot></span>
    </span>`;
  }
}

define("nlc-status-stamp", nlcStatusStamp);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-status-stamp": nlcStatusStamp;
  }
}
