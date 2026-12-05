import { css, html } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { segmentStyles } from "../../core/segment-styles";
import { str } from "../../core/strings";

const KINDS = [
  ["entity", "legendEntity"],
  ["field", "legendField"],
  ["value", "legendValue"],
  ["rule", "legendRule"],
  ["system", "legendSystem"],
] as const;

/**
 * The color legend of the guided editors: "Legend" followed by the five outlined chips (entity type blue, field violet,
 * value or type teal, rule or operator orange, system or page green): the same colors as the path segments, the blocks
 * and the choice cards. Texts: `str()` keys `legend*`.
 *
 * Attributes: `label` (the word before the chips). `kinds` (comma list) limits the chips shown. Property `labels`
 * overrides the chip texts of one instance.
 *
 * @csspart legend / chip
 */
export class nlcLegend extends nlcElement {
  static override styles = [
    nlcElement.styles,
    segmentStyles,
    css`
      :host {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        padding: 0.55rem 0.9rem;
        border: 1px solid var(--nlc-color-border, #ddd);
        border-radius: var(--nlc-radius-md, 8px);
        background: var(--nlc-color-card, #fff);
      }
      .title {
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        font-size: 0.8rem;
        margin-inline-end: 0.3rem;
      }
    `,
  ];
  static override properties = {
    label: {},
    kinds: {},
    labels: { attribute: false },
  };
  declare label: string;
  declare kinds: string;
  /** Overrides of the chip texts for this instance (`entity`, `field`, `value`, `rule`, `system`). */
  declare labels: Partial<
    Record<"entity" | "field" | "value" | "rule" | "system", string>
  >;

  constructor() {
    super();
    this.label = this.kinds = "";
    this.labels = {};
  }

  override render() {
    const only = this.kinds ? this.kinds.split(",").map((k) => k.trim()) : null;
    return html`<span class="title">${this.label || str("legendTitle")}</span>
      ${KINDS.filter(([k]) => !only || only.includes(k)).map(
        ([k, key]) =>
          html`<span part="chip" class="seg ${k === "rule" ? "root" : k}"
            >${this.labels[k] ?? str(key)}</span
          >`,
      )}`;
  }
}

define("nlc-legend", nlcLegend);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-legend": nlcLegend;
  }
}
