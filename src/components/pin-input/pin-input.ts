import { html, unsafeCSS } from "lit";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import styles from "./pin-input.scss?inline";

/**
 * PIN / OTP code input: one box per character, with paste distribution, auto-advance,
 * Backspace/arrow navigation and SMS autofill (`otp`).
 *
 * Attributes: `length` (4), `type` (`number|alphanumeric`), `mask` (hide characters),
 * `otp` (`autocomplete="one-time-code"`), `placeholder` (default ○), plus field
 * attributes (`label`, `helper`, `error`, `order`, `required`, `disabled`, `size`,
 * `radius`, `variant`, `name`).
 *
 * @csspart root / label / pins / pin / helper / error
 * @cssprop --nlc-pin-input-gap
 * @fires input / change
 * @fires nlc-complete - When all boxes are filled, `detail: { value }`
 */
export class nlcPinInput extends nlcFormControl {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    length: { type: Number },
    type: {},
    mask: { type: Boolean },
    otp: { type: Boolean },
    placeholder: {},
    variant: { reflect: true },
    radius: { reflect: true },
  };
  declare length: number;
  declare type: "number" | "alphanumeric";
  declare mask: boolean;
  declare otp: boolean;
  declare placeholder: string;
  declare variant: "default" | "filled";
  declare radius: string | undefined;

  constructor() {
    super();
    this.length = 4;
    this.type = "number";
    this.mask = this.otp = false;
    this.placeholder = "○";
    this.variant = "default";
  }

  get #pins() {
    return Array.from(
      this.renderRoot.querySelectorAll<HTMLInputElement>(".pin"),
    );
  }

  /** Keeps digits for `type="number"`, else letters and digits (any script). */
  #clean(s: string) {
    return this.type === "number"
      ? s.replace(/\D/g, "")
      : s.replace(/[^\p{L}\p{N}]/gu, "");
  }

  #chars() {
    return Array.from({ length: this.length }, (_, i) => this.value[i] ?? "");
  }

  /**
   * Joins the boxes into `value` (an empty box shifts the following characters left),
   * optionally focuses a box, and fires `change` + `nlc-complete` once every box is filled.
   */
  #update(chars: string[], focusIndex?: number) {
    const value = chars.join("").slice(0, this.length);
    if (value !== this.value) this.commit(value);
    if (focusIndex != null)
      this.updateComplete.then(() =>
        this.#pins[Math.min(focusIndex, this.length - 1)]?.focus(),
      );
    if (value.length === this.length && chars.every(Boolean)) {
      this.dispatchEvent(
        new Event("change", { bubbles: true, composed: true }),
      );
      this.emit("nlc-complete", { value });
    }
  }

  #onInput(e: InputEvent, i: number) {
    const input = e.target as HTMLInputElement;
    const typed = this.#clean(input.value);
    const chars = this.#chars();
    if (!typed) {
      input.value = chars[i] ?? "";
      return;
    }
    // Multiple characters (autofill / fast typing): spread them from this box.
    [...typed].forEach((c, k) => {
      if (i + k < this.length) chars[i + k] = c;
    });
    input.value = chars[i] ?? "";
    this.#update(chars, i + typed.length);
  }

  /** Backspace clears this box, or the previous one when empty; arrows move between boxes. */
  #onKey(e: KeyboardEvent, i: number) {
    const chars = this.#chars();
    if (e.key === "Backspace") {
      e.preventDefault();
      const target = chars[i] ? i : Math.max(0, i - 1);
      chars[target] = "";
      this.#update(chars, target);
    } else if (e.key === "ArrowLeft" && i > 0) this.#pins[i - 1]?.focus();
    else if (e.key === "ArrowRight" && i < this.length - 1)
      this.#pins[i + 1]?.focus();
    else this.submitOnEnter(e);
  }

  /** Paste fills from the first box, with invalid characters removed. */
  #onPaste(e: ClipboardEvent) {
    e.preventDefault();
    const text = this.#clean(e.clipboardData?.getData("text") ?? "").slice(
      0,
      this.length,
    );
    if (text) this.#update([...text], text.length);
  }

  /** Focuses the first empty box, or the last one when all are filled. */
  override focus(options?: FocusOptions) {
    const first = this.#pins.find((p) => !p.value) ?? this.#pins.at(-1);
    first?.focus(options);
  }

  protected override get validationTarget() {
    return this.#pins[0] ?? null;
  }

  /** `required` means every box is filled, not just a non-empty value. */
  protected override updateValidity() {
    if (this.required && this.value.length < this.length)
      this.internals.setValidity(
        { valueMissing: true },
        `Inserisci ${this.length} caratteri.`,
        this.validationTarget ?? undefined,
      );
    else super.updateValidity();
  }

  override render() {
    const chars = this.#chars();
    const pins = html`<div
      class="pins"
      part="pins"
      role="group"
      aria-labelledby=${`${this.fieldId}-label`}
    >
      ${chars.map(
        (c, i) =>
          html`<input
            class="pin"
            part="pin"
            id=${i === 0 ? this.fieldId : `${this.fieldId}-${i}`}
            .value=${c}
            type=${this.mask ? "password" : "text"}
            inputmode=${this.type === "number" ? "numeric" : "text"}
            autocomplete=${this.otp && i === 0 ? "one-time-code" : "off"}
            placeholder=${this.placeholder}
            aria-label=${`Carattere ${i + 1} di ${this.length}`}
            aria-invalid=${this.invalid ? "true" : "false"}
            aria-describedby=${this.describedBy}
            ?disabled=${this.disabled}
            ?readonly=${this.readonly}
            @input=${(e: InputEvent) => this.#onInput(e, i)}
            @keydown=${(e: KeyboardEvent) => this.#onKey(e, i)}
            @paste=${this.#onPaste}
            @focus=${(e: FocusEvent) => {
              // Characters stay contiguous: never start typing after an empty box.
              if (i > this.value.length) this.#pins[this.value.length]?.focus();
              else (e.target as HTMLInputElement).select();
            }}
          />`,
      )}
    </div>`;
    return this.renderField(pins);
  }
}

define("nlc-pin-input", nlcPinInput);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-pin-input": nlcPinInput;
  }
}
