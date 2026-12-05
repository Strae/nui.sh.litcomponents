import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { base, define } from "../../core/nlc-element";
import { nlcComboboxBase, type ComboboxOption } from "../../core/combobox";
import { iconClose } from "../../core/icons";
import styles from "./autocomplete.scss?inline";
import { str } from "../../core/strings";

/**
 * Free-text input with suggestions: `value` is whatever is typed; options only help.
 * For a value restricted to the list use `nlc-select searchable`.
 *
 * Attributes: all field attributes plus `data` or `<option>` children, `limit`,
 * `clearable` (default true), `placeholder`, `variant`, `radius`, `max-dropdown-height`,
 * `type` (`text|email|search|url`), `autocomplete`.
 *
 * @slot - `<option>` / `<optgroup>` elements (alternative to `data`)
 * @slot label / helper / error / left-section / right-section
 * @csspart root / label / wrapper / input / helper / error / dropdown / option / group / clear
 * @fires input / change
 * @fires nlc-option-submit - An option was picked, `detail: { value }`
 */
export class nlcAutocomplete extends nlcComboboxBase<string> {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcComboboxBase.properties,
    clearable: {
      converter: { fromAttribute: (value: string | null) => value !== "false" },
    },
    type: {},
    autocomplete: {},
  };
  declare clearable: boolean;
  declare type: string;
  declare autocomplete: string;

  constructor() {
    super();
    this.value = "";
    this.clearable = true;
    this.type = "text";
    this.autocomplete = "off";
  }

  protected override isSelected(o: ComboboxOption) {
    return o.value === this.value;
  }

  // Suggestions are filtered by the typed value itself.
  protected override visibleOptions() {
    const v = this.value ?? "";
    const all = v
      ? this.options.filter((o) => this.filter(o, v))
      : this.options;
    return all.slice(0, this.limit);
  }

  // True from a keystroke until an option is picked or the dropdown is
  // dismissed: suggestions loaded asynchronously in that window open the list.
  #typing = false;

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("data") && this.#typing && this.matches(":focus-within"))
      this.openDropdown();
  }

  /** Opens only when there are suggestions to show (closes otherwise). */
  override openDropdown() {
    if (this.visibleOptions().length) super.openDropdown();
    else this.closeDropdown();
  }

  /** Puts the option's label in the input and fires `nlc-option-submit` with its value. */
  protected override pick(o: ComboboxOption) {
    this.#typing = false;
    this.commit(o.label, true);
    this.emit("nlc-option-submit", { value: o.value });
    this.closeDropdown();
  }

  override render() {
    const aria = this.inputAria();
    const input = html`<input
      class="control"
      part="input"
      id=${this.fieldId}
      type=${this.type}
      name=${this.name || nothing}
      autocomplete=${this.autocomplete}
      .value=${live(this.value ?? "")}
      placeholder=${this.placeholder || nothing}
      ?disabled=${this.disabled}
      ?readonly=${this.readonly}
      ?required=${this.required}
      role=${aria.role}
      aria-expanded=${aria["aria-expanded"]}
      aria-controls=${aria["aria-controls"]}
      aria-activedescendant=${aria["aria-activedescendant"] || nothing}
      aria-autocomplete="list"
      aria-invalid=${this.invalid ? "true" : "false"}
      aria-describedby=${this.describedBy}
      @input=${(e: Event) => {
        this.commit((e.target as HTMLInputElement).value);
        this.#typing = true;
        // Wait for `data` updates made by `input` listeners (dynamic suggestions).
        queueMicrotask(() => {
          this.openDropdown();
          this._active = -1;
        });
      }}
      @change=${() => this.dispatchEvent(new Event("change", { bubbles: true, composed: true }))}
      @focus=${() => this.value && this.openDropdown()}
      @blur=${() => (this.#typing = false)}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === "Escape") this.#typing = false;
        if (!this.onInputKeydown(e)) this.submitOnEnter(e);
      }}
    />`;
    const clear =
      this.clearable && this.value && !this.disabled && !this.readonly
        ? html`<button
            class="action"
            part="clear"
            type="button"
            aria-label=${str("clear")}
            @click=${() => {
              this.#typing = false;
              this.commit("", true);
              this.closeDropdown();
              this.renderRoot.querySelector("input")?.focus();
            }}
          >
            ${iconClose}
          </button>`
        : nothing;
    return html`${this.renderField(this.renderWrapper(input, clear))}${this.renderDropdown()}`;
  }
}

define("nlc-autocomplete", nlcAutocomplete);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-autocomplete": nlcAutocomplete;
  }
}
