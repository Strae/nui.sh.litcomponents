import { html, nothing, unsafeCSS } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./progress.scss?inline";

export interface ProgressSection {
  value: number;
  color?: string;
  label?: string;
  tooltip?: string;
}

const colorVar = (c?: string) =>
  c
    ? c.startsWith("#") || c.includes("(")
      ? c
      : `var(--nlc-color-${c})`
    : undefined;

/**
 * Linear progress bar, optionally split into multiple colored sections.
 *
 * Attributes: `value` (0–100), `label` (text inside the bar), `sections`
 * (JSON `[{ value, color, label, tooltip }]`, overrides value), `size` (`xs..xl`),
 * `color`, `striped`, `animated`, `indeterminate`, `aria-label`.
 *
 * @csspart root / section
 * @cssprop --nlc-progress-size / --nlc-progress-radius / --nlc-progress-track / --nlc-accent
 */
export class nlcProgress extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    value: { type: Number },
    label: {},
    sections: { type: Array },
    indeterminate: { type: Boolean, reflect: true },
  };
  declare value: number;
  declare label: string;
  declare sections: ProgressSection[] | undefined;
  declare indeterminate: boolean;

  constructor() {
    super();
    this.value = 0;
    this.label = "";
    this.indeterminate = false;
  }

  override render() {
    const sections = this.sections ?? [
      { value: this.value, label: this.label },
    ];
    const total = sections.reduce((s, x) => s + x.value, 0);
    return html`<div
      class="root"
      part="root"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow=${this.indeterminate ? nothing : Math.round(total)}
      aria-label=${this.getAttribute("aria-label") || nothing}
    >
      ${sections.map(
        (s) =>
          html`<div
            class="section"
            part="section"
            title=${s.tooltip ?? nothing}
            style=${styleMap({
              width: `${Math.min(100, Math.max(0, s.value))}%`,
              "--_c": colorVar(s.color),
            })}
          >
            ${s.label ?? nothing}
          </div>`,
      )}
    </div>`;
  }
}

define("nlc-progress", nlcProgress);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-progress": nlcProgress;
  }
}
