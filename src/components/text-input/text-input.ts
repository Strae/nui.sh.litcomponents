import { html, nothing, unsafeCSS } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import { iconClose, iconEye, iconEyeOff } from "../../core/icons";
import styles from "./text-input.scss?inline";
import { str } from "../../core/strings";

/**
 * Applies a simple mask: `9` digit, `a` letter, `*` letter or digit, anything else literal.
 * E.g. `99/99/9999`, `(999) 999-9999`, `aa-9999`. Punctuation in the input is dropped and
 * re-inserted from the mask, characters of the wrong kind are skipped, and output stops
 * when the input runs out (so trailing literals appear only once the next slot is typed).
 */
export function applyMask(value: string, mask: string) {
  const raw = value.replace(/[^\p{L}\p{N}]/gu, "");
  let out = "";
  let i = 0;
  for (const m of mask) {
    if (i >= raw.length) break;
    const ch = raw[i]!;
    if (m === "9" || m === "a" || m === "*") {
      const ok =
        m === "9"
          ? /\p{N}/u.test(ch)
          : m === "a"
            ? /\p{L}/u.test(ch)
            : /[\p{L}\p{N}]/u.test(ch);
      if (!ok) {
        i++;
        continue;
      }
      out += ch;
      i++;
    } else {
      out += m;
      if (ch === m) i++;
    }
  }
  return out;
}

/**
 * Text field. Parts (label / input / helper / error) are rendered in the order given by
 * `order`, so DOM, tab and screen-reader order follow what is visible; each part can be
 * replaced through its slot.
 *
 * Attributes: `label`, `helper`, `error`, `order`, `type` (`text|email|password|search|tel|url`),
 * `placeholder`, `value`, `name`, `required`, `disabled`, `readonly`, `size`, `radius`,
 * `variant` (`default|filled|unstyled|underline`), `clearable`, `mask`, `autocomplete`, `inputmode`,
 * `minlength`, `maxlength`, `pattern`, `visibility-toggle` (password, default on).
 *
 * @slot label / helper / error - Replace the corresponding text
 * @slot left-section / right-section - Content inside the input box (leading icon, units...)
 * @slot badge - Badge at the end of the label row (e.g. "Auto-generated")
 * @csspart root / label / label-row / wrapper / input / helper / error / clear / toggle
 * @cssprop --nlc-input-bg / --nlc-input-color / --nlc-input-border-color
 * @cssprop --nlc-input-radius / --nlc-input-height / --nlc-input-padding-x / --nlc-input-gap
 * @fires input / change - Like native inputs
 */
export class nlcTextInput extends nlcFormControl {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    type: {},
    placeholder: {},
    variant: { reflect: true },
    radius: { reflect: true },
    clearable: { type: Boolean },
    mask: {},
    autocomplete: {},
    inputmode: {},
    minlength: { type: Number },
    maxlength: { type: Number },
    pattern: {},
    visibilityToggle: {
      attribute: "visibility-toggle",
      converter: (v: string | null) => v !== "false",
    },
    _revealed: { state: true },
  };

  declare type: string;
  declare placeholder: string;
  declare variant: "default" | "filled" | "unstyled" | "underline";
  declare radius: string | undefined;
  declare clearable: boolean;
  declare mask: string | undefined;
  declare autocomplete: string | undefined;
  declare inputmode: string | undefined;
  declare minlength: number | undefined;
  declare maxlength: number | undefined;
  declare pattern: string | undefined;
  declare visibilityToggle: boolean;
  declare _revealed: boolean;

  constructor() {
    super();
    this.type = "text";
    this.placeholder = "";
    this.variant = "default";
    this.clearable = false;
    this.visibilityToggle = true;
    this._revealed = false;
  }

  /** The native input, e.g. for `select()` or `setSelectionRange()`. */
  get input() {
    return this.renderRoot.querySelector<HTMLInputElement>("input");
  }

  /** Applies `mask` in place (rewriting the native input) and commits an `input`. */
  protected onInput(e: Event) {
    const input = e.target as HTMLInputElement;
    if (this.mask) {
      const masked = applyMask(input.value, this.mask);
      if (masked !== input.value) input.value = masked;
    }
    this.commit(input.value);
  }

  protected onChange() {
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  #clear() {
    this.commit("", true);
    this.input?.focus();
  }

  /** Right-side buttons: clear (when there is an editable value) and the password reveal toggle. */
  protected renderActions() {
    const actions = [];
    if (this.clearable && this.value && !this.disabled && !this.readonly)
      actions.push(
        html`<button
          class="action"
          part="clear"
          type="button"
          aria-label=${str("clear")}
          @click=${this.#clear}
        >
          ${iconClose}
        </button>`,
      );
    if (this.type === "password" && this.visibilityToggle)
      actions.push(
        html`<button
          class="action"
          part="toggle"
          type="button"
          aria-label=${str(this._revealed ? "hidePassword" : "showPassword")}
          aria-pressed=${this._revealed}
          @click=${() => (this._revealed = !this._revealed)}
        >
          ${this._revealed ? iconEyeOff : iconEye}
        </button>`,
      );
    return actions.length ? actions : nothing;
  }

  override render() {
    const type =
      this.type === "password" && this._revealed ? "text" : this.type;
    const input = html`<input
      class="control"
      part="input"
      id=${this.fieldId}
      type=${type}
      name=${ifDefined(this.name || undefined)}
      .value=${live(this.value ?? "")}
      placeholder=${ifDefined(this.placeholder || (this.hasAttribute("data-compact") ? " " : undefined))}
      autocomplete=${ifDefined(this.autocomplete)}
      inputmode=${ifDefined(this.inputmode)}
      minlength=${ifDefined(this.minlength)}
      maxlength=${ifDefined(this.maxlength ?? (this.mask ? this.mask.length : undefined))}
      pattern=${ifDefined(this.pattern)}
      ?disabled=${this.disabled}
      ?readonly=${this.readonly}
      ?required=${this.required}
      aria-invalid=${this.invalid ? "true" : "false"}
      aria-describedby=${this.describedBy}
      @input=${this.onInput}
      @change=${this.onChange}
      @keydown=${this.submitOnEnter}
    />`;
    return this.renderField(this.renderWrapper(input, this.renderActions()));
  }
}

define("nlc-text-input", nlcTextInput);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-text-input": nlcTextInput;
  }
}
