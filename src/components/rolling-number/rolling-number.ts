import { css, html } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { nlcElement, define } from "../../core/nlc-element";

const DIGITS = "0123456789";

/**
 * Number whose digits roll (odometer effect) when `value` changes. Formatting is
 * locale-aware (`Intl.NumberFormat`); static under `prefers-reduced-motion`.
 *
 * Attributes: `value`, `locale`, `decimal-scale`, `prefix`, `suffix`, `duration` (ms, 600).
 *
 * @csspart digit
 * @cssprop --nlc-rolling-number-duration
 */
export class nlcRollingNumber extends nlcElement {
  static override styles = css`
    :host {
      display: inline-flex;
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
      white-space: pre;
    }
    .col {
      display: inline-block;
      height: 1.2em;
      overflow: hidden;
    }
    .reel {
      display: flex;
      flex-direction: column;
      transform: translateY(calc(var(--_d) * -1.2em));
      transition: transform var(--nlc-rolling-number-duration, var(--_dur))
        var(--nlc-motion-easing);
    }
    .reel span {
      height: 1.2em;
    }
    @media (prefers-reduced-motion: reduce) {
      .reel {
        transition: none;
      }
    }
  `;
  static override properties = {
    value: { type: Number },
    locale: {},
    decimalScale: { type: Number, attribute: "decimal-scale" },
    prefix: {},
    suffix: {},
    duration: { type: Number },
  };
  declare value: number;
  declare locale: string | undefined;
  declare decimalScale: number | undefined;
  declare prefix: string;
  declare suffix: string;
  declare duration: number;

  constructor() {
    super();
    this.value = 0;
    this.prefix = this.suffix = "";
    this.duration = 600;
  }

  override render() {
    const text = new Intl.NumberFormat(
      this.locale ?? (document.documentElement.lang || undefined),
      {
        minimumFractionDigits: this.decimalScale,
        maximumFractionDigits: this.decimalScale,
      },
    ).format(this.value);
    // Digits are keyed from the right so columns keep their identity while the number grows.
    const chars = [...`${this.prefix}${text}${this.suffix}`];
    return html`<span
        class="sr"
        style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"
        >${chars.join("")}</span
      ><span aria-hidden="true" style="display:inline-flex"
        >${chars.map((c) =>
          DIGITS.includes(c)
            ? html`<span class="col" part="digit"
                ><span
                  class="reel"
                  style=${styleMap({ "--_d": c, "--_dur": `${this.duration}ms` })}
                  >${[...DIGITS].map((d) => html`<span>${d}</span>`)}</span
                ></span
              >`
            : html`<span>${c}</span>`,
        )}</span
      >`;
  }
}

define("nlc-rolling-number", nlcRollingNumber);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-rolling-number": nlcRollingNumber;
  }
}
