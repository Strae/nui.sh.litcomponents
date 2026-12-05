import { html, nothing, unsafeCSS } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import { iconChevronDown, iconChevronUp } from "../../core/icons";
import styles from "./number-input.scss?inline";
import { str } from "../../core/strings";

/**
 * Numeric field with steppers, keyboard support (↑/↓, Shift = ×10), clamping and precision.
 * Uses a text input with numeric keyboard on mobile (`inputmode="decimal"`).
 *
 * Attributes: all field attributes plus `min`, `max`, `step` (default 1), `precision`
 * (decimals), `hide-controls`, `allow-negative` (default true), `clamp` (`blur|none`),
 * `placeholder`, `variant`, `radius`.
 * By default its width fits about five digits and a decimal separator; it is resizable horizontally and uses the theme mono font.
 * CSS properties: `--nlc-number-input-width`, `--nlc-number-input-min-width`, `--nlc-number-input-max-width`.
 * `value` is a string (`""` = empty); `valueAsNumber` gives the number.
 *
 * @slot label / helper / error / left-section / right-section
 * @slot badge - Badge at the end of the label row (e.g. "Auto-generated")
 * @csspart root / label / wrapper / input / helper / error / increment / decrement
 * @fires input - On every edit and step
 * @fires change - After a stepper or ↑/↓ step, and on blur when the value differs from the
 *   one at focus (typed or normalized), like a native input
 */
export class nlcNumberInput extends nlcFormControl {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    precision: { type: Number },
    hideControls: { type: Boolean, attribute: "hide-controls" },
    allowNegative: {
      attribute: "allow-negative",
      converter: (v: string | null) => v !== "false",
    },
    clamp: {},
    placeholder: {},
    variant: { reflect: true },
    radius: { reflect: true },
  };

  declare min: number | undefined;
  declare max: number | undefined;
  declare step: number;
  declare precision: number | undefined;
  declare hideControls: boolean;
  declare allowNegative: boolean;
  declare clamp: "blur" | "none";
  declare placeholder: string;
  declare variant: "default" | "filled" | "unstyled" | "underline";
  declare radius: string | undefined;

  constructor() {
    super();
    this.step = 1;
    this.hideControls = false;
    this.allowNegative = true;
    this.clamp = "blur";
    this.placeholder = "";
    this.variant = "default";
  }

  /** The value as a number (`NaN` when empty), like the native property. */
  get valueAsNumber() {
    return this.value === "" ? NaN : Number(this.value);
  }

  /** Clamps to min/max and fixes `precision` decimals (without it, trims float noise). */
  #format(n: number) {
    let v = n;
    if (this.min != null) v = Math.max(v, this.min);
    if (this.max != null) v = Math.min(v, this.max);
    return this.precision != null
      ? v.toFixed(this.precision)
      : String(+v.toFixed(10));
  }

  /** Adds `steps` × step to the value (clamped). */
  increment(steps = 1) {
    // From empty, the first step lands on `min` (or 0).
    const n = this.valueAsNumber;
    const next = Number.isNaN(n) ? (this.min ?? 0) : n + steps * this.step;
    this.commit(this.#format(next), true);
    // Reported now: the next blur has nothing new to report.
    this.#atFocus = this.value;
  }

  /** Subtracts `steps` × step from the value (clamped). */
  decrement(steps = 1) {
    this.increment(-steps);
  }

  /** The value when the field got focus: blur reports `change` only if it differs. */
  #atFocus = "";

  #onFocus() {
    this.#atFocus = this.value ?? "";
  }

  #onInput(e: Event) {
    const input = e.target as HTMLInputElement;
    // Keep only a valid partial number: optional "-", digits, one "." or ",".
    let v = input.value.replace(",", ".").replace(/[^\d.-]/g, "");
    v = v.replace(/(?!^)-/g, "");
    if (!this.allowNegative) v = v.replace("-", "");
    const [int, ...dec] = v.split(".");
    v = dec.length ? `${int}.${dec.join("")}` : int!;
    if (this.precision === 0) v = v.split(".")[0]!;
    if (v !== input.value) input.value = v;
    this.commit(v);
  }

  /**
   * On blur, unless `clamp="none"`, normalizes the value (clamp + precision); a lone "-" is
   * cleared. Then `change` if the value differs from the one at focus.
   */
  #onBlur() {
    if (this.value === "-") this.commit("");
    else if (this.clamp !== "none" && this.value !== "") {
      const n = Number(this.value);
      const f = Number.isNaN(n) ? this.value : this.#format(n);
      if (f !== this.value) this.commit(f);
    }
    if ((this.value ?? "") !== this.#atFocus) {
      this.#atFocus = this.value ?? "";
      this.dispatchEvent(
        new Event("change", { bubbles: true, composed: true }),
      );
    }
  }

  /** ArrowUp/ArrowDown step the value (Shift: ×10); Enter submits the form. */
  #onKey(e: KeyboardEvent) {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      if (this.readonly || this.disabled) return;
      this.increment((e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1));
    } else this.submitOnEnter(e);
  }

  /** Adds range underflow/overflow on top of the base checks (the input is `type="text"`). */
  protected override updateValidity() {
    const n = this.valueAsNumber;
    if (this.value !== "" && !Number.isNaN(n)) {
      const target = this.validationTarget ?? undefined;
      if (this.min != null && n < this.min)
        return this.internals.setValidity(
          { rangeUnderflow: true },
          `Il valore deve essere ≥ ${this.min}`,
          target,
        );
      if (this.max != null && n > this.max)
        return this.internals.setValidity(
          { rangeOverflow: true },
          `Il valore deve essere ≤ ${this.max}`,
          target,
        );
    }
    super.updateValidity();
  }

  override render() {
    const n = this.valueAsNumber;
    const atMax = this.max != null && n >= this.max;
    const atMin = this.min != null && n <= this.min;
    const inactive = this.disabled || this.readonly;
    const input = html`<input
      class="control"
      part="input"
      id=${this.fieldId}
      type="text"
      inputmode=${this.precision === 0 ? "numeric" : "decimal"}
      autocomplete="off"
      role="spinbutton"
      aria-valuenow=${ifDefined(Number.isNaN(n) ? undefined : n)}
      aria-valuemin=${ifDefined(this.min)}
      aria-valuemax=${ifDefined(this.max)}
      .value=${live(this.value ?? "")}
      placeholder=${ifDefined(this.placeholder || (this.hasAttribute("data-compact") ? " " : undefined))}
      ?disabled=${this.disabled}
      ?readonly=${this.readonly}
      ?required=${this.required}
      aria-invalid=${this.invalid ? "true" : "false"}
      aria-describedby=${this.describedBy}
      @focus=${this.#onFocus}
      @input=${this.#onInput}
      @blur=${this.#onBlur}
      @keydown=${this.#onKey}
    />`;
    const steppers = this.hideControls
      ? nothing
      : html`<div class="steppers">
          <button
            class="step"
            part="increment"
            type="button"
            tabindex="-1"
            aria-label=${str("increment")}
            ?disabled=${inactive || atMax}
            @click=${() => this.increment()}
          >
            ${iconChevronUp}
          </button>
          <button
            class="step"
            part="decrement"
            type="button"
            tabindex="-1"
            aria-label=${str("decrement")}
            ?disabled=${inactive || atMin}
            @click=${() => this.decrement()}
          >
            ${iconChevronDown}
          </button>
        </div>`;
    return this.renderField(this.renderWrapper(input, steppers));
  }
}

define("nlc-number-input", nlcNumberInput);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-number-input": nlcNumberInput;
  }
}
