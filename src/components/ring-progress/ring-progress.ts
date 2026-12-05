import { html, nothing, svg, unsafeCSS } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { nlcElement, base, define } from "../../core/nlc-element";
import type { ProgressSection } from "../progress/progress";
import styles from "./ring-progress.scss?inline";

const colorVar = (c?: string) =>
  c
    ? c.startsWith("#") || c.includes("(")
      ? c
      : `var(--nlc-color-${c})`
    : "var(--_c)";

/**
 * Circular progress with one or more sections. With `half` it becomes a semi-circle gauge.
 *
 * Attributes: `value` (0–100) or `sections` (JSON `[{ value, color, tooltip }]`),
 * `thickness` (px, default 12), `round-caps`, `half`, `color`, `aria-label`.
 * The size is set with `--nlc-ring-progress-size` (default 120px).
 *
 * @slot - Label in the center
 * @csspart root / label
 * @cssprop --nlc-ring-progress-size / --nlc-ring-progress-track / --nlc-accent
 */
export class nlcRingProgress extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    value: { type: Number },
    sections: { type: Array },
    thickness: { type: Number },
    roundCaps: { type: Boolean, attribute: "round-caps" },
    half: { type: Boolean, reflect: true },
  };
  declare value: number;
  declare sections: ProgressSection[] | undefined;
  declare thickness: number;
  declare roundCaps: boolean;
  declare half: boolean;

  constructor() {
    super();
    this.value = 0;
    this.thickness = 12;
    this.roundCaps = this.half = false;
  }

  override render() {
    // Geometry in a 100×100 viewBox; stroke scales with the size.
    const sw = (this.thickness / 120) * 100;
    const r = 50 - sw / 2;
    const c = 2 * Math.PI * r;
    const span = this.half ? c / 2 : c;
    const sections = this.sections ?? [{ value: this.value }];
    let offset = 0;
    const total = sections.reduce((s, x) => s + x.value, 0);
    return html`<div
      class="root"
      part="root"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow=${Math.round(total)}
      aria-label=${this.getAttribute("aria-label") || nothing}
      style=${styleMap({ "--_thickness": `${this.thickness}px` })}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        ${svg`<circle class="track" cx="50" cy="50" r=${r} stroke-width=${sw}
          stroke-dasharray=${`${span} ${c}`} stroke-linecap=${this.roundCaps ? "round" : "butt"} />`}
        ${sections.map((s) => {
          const len = (Math.min(100, Math.max(0, s.value)) / 100) * span;
          const el = svg`<circle cx="50" cy="50" r=${r} stroke-width=${sw}
            stroke=${colorVar(s.color)}
            stroke-dasharray=${`${len} ${c}`}
            stroke-dashoffset=${-offset}
            stroke-linecap=${this.roundCaps && len > 0 ? "round" : "butt"}
          >${s.tooltip ? svg`<title>${s.tooltip}</title>` : nothing}</circle>`;
          offset += len;
          return el;
        })}
      </svg>
      <div part="label"><slot></slot></div>
    </div>`;
  }
}

define("nlc-ring-progress", nlcRingProgress);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-ring-progress": nlcRingProgress;
  }
}
