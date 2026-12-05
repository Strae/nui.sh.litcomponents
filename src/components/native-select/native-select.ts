import { html, nothing, unsafeCSS } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import { iconChevronDown } from "../../core/icons";
import styles from "./native-select.scss?inline";

export type SelectItem =
  | string
  | { value: string; label?: string; disabled?: boolean }
  | { group: string; items: SelectItem[] };

/**
 * Select based on the native `<select>` (best on mobile: uses the OS picker).
 * Options come from `data` (property or JSON attribute) or from light-DOM
 * `<option>` / `<optgroup>` children.
 *
 * Attributes: all field attributes plus `data`, `placeholder` (adds an empty disabled
 * option), `variant`, `radius`.
 *
 * @slot - `<option>` / `<optgroup>` elements (alternative to `data`)
 * @slot label / helper / error / left-section
 * @slot badge - Badge at the end of the label row (e.g. "Auto-generated")
 * @csspart root / label / wrapper / input / helper / error / chevron
 * @fires input / change
 */
export class nlcNativeSelect extends nlcFormControl {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    data: { type: Array },
    placeholder: {},
    variant: { reflect: true },
    radius: { reflect: true },
    _options: { state: true },
  };

  declare data: SelectItem[] | undefined;
  declare placeholder: string;
  declare variant: "default" | "filled" | "unstyled" | "underline";
  declare radius: string | undefined;
  declare _options: Node[];

  #observer = new MutationObserver(() => this.#readOptions());

  constructor() {
    super();
    this.placeholder = "";
    this.variant = "default";
    this._options = [];
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#readOptions();
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  /** Copies light-DOM `<option>` / `<optgroup>` into the shadow `<select>`; an `option[selected]` sets an empty value. */
  #readOptions() {
    this._options = Array.from(
      this.querySelectorAll(":scope > option, :scope > optgroup"),
      (n) => n.cloneNode(true),
    );
    if (!this.value) {
      const selected =
        this.querySelector<HTMLOptionElement>("option[selected]");
      if (selected) this.value = selected.value;
    }
  }

  #renderItem(item: SelectItem): unknown {
    if (typeof item === "string")
      return html`<option value=${item} ?selected=${item === this.value}>
        ${item}
      </option>`;
    if ("group" in item)
      return html`<optgroup label=${item.group}>
        ${item.items.map((i) => this.#renderItem(i))}
      </optgroup>`;
    return html`<option
      value=${item.value}
      ?disabled=${!!item.disabled}
      ?selected=${item.value === this.value}
    >
      ${item.label ?? item.value}
    </option>`;
  }

  override updated(changed: Map<string, unknown>) {
    super.updated(changed);
    const select = this.renderRoot.querySelector("select");
    if (select && select.value !== this.value) select.value = this.value;
  }

  override render() {
    const options = this.data
      ? this.data.map((i) => this.#renderItem(i))
      : this._options;
    const select = html`<select
      class="control"
      part="input"
      id=${this.fieldId}
      name=${ifDefined(this.name || undefined)}
      ?disabled=${this.disabled}
      ?required=${this.required}
      aria-label=${ifDefined(
        this.label ? undefined : (this.getAttribute("aria-label") ?? undefined),
      )}
      aria-invalid=${this.invalid ? "true" : "false"}
      aria-describedby=${this.describedBy}
      @change=${(e: Event) =>
        this.commit((e.target as HTMLSelectElement).value, true)}
    >
      ${
        this.placeholder
          ? html`<option value="" disabled ?selected=${!this.value} hidden>
              ${this.placeholder}
            </option>`
          : nothing
      }
      ${options}
    </select>`;
    return this.renderField(
      this.renderWrapper(
        select,
        html`<span class="chevron" part="chevron">${iconChevronDown}</span>`,
      ),
    );
  }
}

define("nlc-native-select", nlcNativeSelect);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-native-select": nlcNativeSelect;
  }
}
