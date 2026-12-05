import { css, html } from "lit";
import { nlcElement, define } from "../../core/nlc-element";

/**
 * Formats a number with `Intl.NumberFormat` (locale-aware thousands/decimal separators,
 * currency, percent, units, compact notation).
 *
 * Attributes: `value`, `locale` (default: document language), `format`
 * (`decimal|currency|percent|unit`), `currency` (e.g. `EUR`), `unit` (e.g. `kilometer`),
 * `notation` (`standard|compact`), `decimal-scale` (fixed decimals), `prefix`, `suffix`.
 */
export class nlcNumberFormatter extends nlcElement {
  static override styles = css`
    :host {
      display: inline;
      font-variant-numeric: tabular-nums;
    }
  `;
  static override properties = {
    value: { type: Number },
    locale: {},
    format: {},
    currency: {},
    unit: {},
    notation: {},
    decimalScale: { type: Number, attribute: "decimal-scale" },
    prefix: {},
    suffix: {},
  };
  declare value: number;
  declare locale: string | undefined;
  declare format: "decimal" | "currency" | "percent" | "unit";
  declare currency: string;
  declare unit: string | undefined;
  declare notation: "standard" | "compact";
  declare decimalScale: number | undefined;
  declare prefix: string;
  declare suffix: string;

  constructor() {
    super();
    this.value = 0;
    this.format = "decimal";
    this.currency = "EUR";
    this.notation = "standard";
    this.prefix = this.suffix = "";
  }

  /** The formatted string (also usable without rendering). */
  get formatted() {
    if (!Number.isFinite(this.value)) return "";
    const fmt = new Intl.NumberFormat(
      this.locale ?? (document.documentElement.lang || undefined),
      {
        style: this.format,
        currency: this.format === "currency" ? this.currency : undefined,
        unit: this.format === "unit" ? this.unit : undefined,
        notation: this.notation,
        minimumFractionDigits: this.decimalScale,
        maximumFractionDigits: this.decimalScale,
      },
    );
    return `${this.prefix}${fmt.format(this.value)}${this.suffix}`;
  }

  override render() {
    return html`${this.formatted}`;
  }
}

define("nlc-number-formatter", nlcNumberFormatter);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-number-formatter": nlcNumberFormatter;
  }
}
