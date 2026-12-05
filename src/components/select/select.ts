import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { base, define } from "../../core/nlc-element";
import { nlcComboboxBase, type ComboboxOption } from "../../core/combobox";
import { iconChevronDown, iconClose, iconPlus } from "../../core/icons";
import "../pill/pill";
import styles from "./select.scss?inline";
import { str } from "../../core/strings";

/**
 * Custom select built on the combobox primitive. It supports several selection modes:
 * - single (default): `value` is a string;
 * - `searchable`: type to filter;
 * - `multiple`: `value` is an array (JSON attribute), shown as removable pills;
 * - `creatable`: values not in the list can be added ("tags" with `multiple`);
 *   with `split-chars` (default `,`) typing a separator creates the tag.
 * For a plain native picker (best on mobile) use `nlc-native-select`.
 *
 * Attributes: all field attributes plus `data` or `<option>` children, `searchable`,
 * `multiple`, `creatable`, `clearable` (defaults to true for searchable or creatable
 * selects), `allow-deselect` (single: click the selected
 * option to clear), `hide-picked` (multiple), `max-values`, `limit`, `nothing-found`,
 * `max-dropdown-height`, `placeholder`, `variant`, `radius`.
 *
 * @slot - `<option>` / `<optgroup>` elements (alternative to `data`)
 * @slot label / helper / error / left-section
 * @csspart root / label / wrapper / input / helper / error / dropdown / option / group / empty / pill / clear
 * @fires change / input
 * @fires nlc-create - A new value was created, `detail: { value }`
 */
export class nlcSelect extends nlcComboboxBase<string | string[]> {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcComboboxBase.properties,
    value: {
      converter: (v: string | null) => {
        if (v == null) return "";
        if (v.startsWith("[")) {
          try {
            return JSON.parse(v);
          } catch {
            /* plain string */
          }
        }
        return v;
      },
    },
    searchable: { type: Boolean, reflect: true },
    multiple: { type: Boolean, reflect: true },
    creatable: { type: Boolean },
    clearable: {
      converter: {
        fromAttribute: (value: string | null) =>
          value === null ? undefined : value !== "false",
      },
    },
    allowDeselect: { type: Boolean, attribute: "allow-deselect" },
    hidePicked: { type: Boolean, attribute: "hide-picked" },
    maxValues: { type: Number, attribute: "max-values" },
    splitChars: { attribute: "split-chars" },
    _created: { state: true },
  };
  declare searchable: boolean;
  declare multiple: boolean;
  declare creatable: boolean;
  declare clearable: boolean | undefined;
  declare allowDeselect: boolean;
  declare hidePicked: boolean;
  declare maxValues: number;
  declare splitChars: string;
  /** Values created by the user (kept as options). */
  declare _created: ComboboxOption[];

  constructor() {
    super();
    this.value = "";
    this.searchable = this.multiple = this.creatable = false;
    this.allowDeselect = this.hidePicked = false;
    this.maxValues = Infinity;
    this.splitChars = ",";
    this._created = [];
  }

  /** Selected values as an array (works for single and multiple). */
  get values(): string[] {
    const v = this.value;
    if (Array.isArray(v)) return v;
    return v ? [v] : [];
  }

  /** Data / child options followed by the values created by the user. */
  override get options() {
    return [...super.options, ...this._created];
  }

  protected override isSelected(o: ComboboxOption) {
    return this.values.includes(o.value);
  }

  protected override visibleOptions() {
    let opts = super.visibleOptions();
    // In single non-searchable mode the search text is the selected label: don't filter.
    if (!this.searchable && !this.multiple && !this.creatable)
      opts = this.options.slice(0, this.limit);
    if (this.multiple && this.hidePicked)
      opts = opts.filter((o) => !this.isSelected(o));
    return opts;
  }

  /** Single: the value (nothing when empty). Multiple: one entry per value under `name`. */
  protected override formValue() {
    if (!this.multiple) return (this.value as string) || null;
    if (!this.name) return null;
    const fd = new FormData();
    for (const v of this.values) fd.append(this.name, v);
    return fd;
  }

  /** Reset: the base restores the raw `value` attribute, parsed here as JSON for `multiple`. */
  override formResetCallback() {
    super.formResetCallback();
    if (this.multiple && !Array.isArray(this.value)) {
      const v = this.getAttribute("value");
      this.value = v ? JSON.parse(v) : [];
    }
    this._search = "";
  }

  #set(values: string[]) {
    this.commit(this.multiple ? values : (values[0] ?? ""), true);
  }

  /**
   * Multiple: toggles the value (adding is ignored once `max-values` is reached) and keeps
   * the dropdown open. Single: selects, or clears with `allow-deselect`, then closes.
   */
  protected override pick(o: ComboboxOption) {
    if (this.multiple) {
      const has = this.values.includes(o.value);
      if (!has && this.values.length >= this.maxValues) return;
      this.#set(
        has
          ? this.values.filter((v) => v !== o.value)
          : [...this.values, o.value],
      );
      this._search = "";
    } else {
      const same = this.value === o.value;
      this.#set(same && this.allowDeselect ? [] : [o.value]);
      this._search = "";
      this.closeDropdown();
    }
  }

  /** Adds a user-typed value (kept as an option), fires `nlc-create`, then picks it. */
  #create(text: string) {
    const value = text.trim();
    if (!value) return;
    if (!this.options.some((o) => o.value === value))
      this._created = [...this._created, { value, label: value }];
    this.emit("nlc-create", { value });
    this.pick({ value, label: value });
    if (this.multiple) this._search = "";
  }

  /** `creatable` and the search text matches no option label (case-insensitive). */
  #canCreate() {
    const s = this._search.trim();
    return (
      this.creatable &&
      !!s &&
      !this.options.some((o) => o.label.toLowerCase() === s.toLowerCase())
    );
  }

  #remove(value: string) {
    this.#set(this.values.filter((v) => v !== value));
  }

  #clear(e: Event) {
    e.stopPropagation();
    this.#set([]);
    this._search = "";
    this.closeDropdown();
    this.renderRoot.querySelector("input")?.focus();
  }

  /**
   * Typing a `split-chars` separator creates a tag (creatable + multiple); otherwise filters,
   * opens the dropdown and activates the first enabled match. Active index `-2` stands for
   * the "create" row, used when nothing else matches.
   */
  #onInput(e: Event) {
    const text = (e.target as HTMLInputElement).value;
    if (
      this.creatable &&
      this.multiple &&
      this.splitChars &&
      [...this.splitChars].some((c) => text.endsWith(c))
    ) {
      this.#create(text.slice(0, -1));
      (e.target as HTMLInputElement).value = "";
      return;
    }
    this._search = text;
    this.openDropdown();
    this._active = this.visibleOptions().findIndex((o) => !o.disabled);
    if (this.#canCreate() && this._active === -1) this._active = -2;
  }

  /**
   * Enter creates from the search text (on the active "create" row, or while closed when
   * creatable); Backspace on an empty search removes the last pill; Space/Enter opens a
   * plain single select. Other keys go to the combobox navigation; an unhandled Enter
   * submits the form.
   */
  #onKey(e: KeyboardEvent) {
    if (e.key === "Enter" && this.dropdownOpened && this._active === -2) {
      e.preventDefault();
      return this.#create(this._search);
    }
    if (
      e.key === "Enter" &&
      !this.dropdownOpened &&
      this.creatable &&
      this._search
    ) {
      e.preventDefault();
      return this.#create(this._search);
    }
    if (
      e.key === "Backspace" &&
      this.multiple &&
      !this._search &&
      this.values.length
    ) {
      this.#remove(this.values.at(-1)!);
      return;
    }
    if (
      (e.key === " " || e.key === "Enter") &&
      !this.searchable &&
      !this.multiple &&
      !this.dropdownOpened
    ) {
      e.preventDefault();
      return this.openDropdown();
    }
    if (!this.onInputKeydown(e) && e.key === "Enter") this.submitOnEnter(e);
  }

  /** The "create …" row, with the reserved option id `<listboxId>--2`. */
  protected override renderExtraOptions() {
    if (!this.#canCreate()) return nothing;
    return html`<div
      class="option create"
      part="option"
      id=${`${this.listboxId}--2`}
      role="option"
      aria-selected="false"
      ?data-active=${this._active === -2}
      @pointerenter=${() => (this._active = -2)}
      @click=${() => this.#create(this._search)}
    >
      <span class="check" aria-hidden="true">${iconPlus}</span>
      <span class="option-label">Crea “${this._search.trim()}”</span>
    </div>`;
  }

  protected override inputAria() {
    const aria = super.inputAria();
    if (this.dropdownOpened && this._active === -2)
      aria["aria-activedescendant"] = `${this.listboxId}--2`;
    return aria;
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    // When closing a single select, show the selected label again.
    if (changed.has("dropdownOpened") && !this.dropdownOpened && !this.multiple)
      this._search = "";
  }

  override render() {
    const aria = this.inputAria();
    const single = !this.multiple;
    const shown =
      single && !this._search
        ? this.value
          ? this.labelOf(this.value as string)
          : ""
        : this._search;
    const input = html`<input
      class="control"
      part="input"
      id=${this.fieldId}
      autocomplete="off"
      .value=${live(shown)}
      placeholder=${this.multiple && this.values.length ? "" : this.placeholder}
      ?readonly=${(!this.searchable && !this.multiple && !this.creatable) || this.readonly}
      ?disabled=${this.disabled}
      role=${aria.role}
      aria-expanded=${aria["aria-expanded"]}
      aria-controls=${aria["aria-controls"]}
      aria-activedescendant=${aria["aria-activedescendant"] || nothing}
      aria-autocomplete=${this.searchable || this.creatable ? "list" : nothing}
      aria-invalid=${this.invalid ? "true" : "false"}
      aria-describedby=${this.describedBy}
      aria-required=${this.required ? "true" : "false"}
      @input=${this.#onInput}
      @keydown=${this.#onKey}
      @click=${() => this.toggleDropdown()}
    />`;
    const control = this.multiple
      ? html`<div
          class="values"
          @click=${() => this.renderRoot.querySelector("input")?.focus()}
        >
          ${this.values.map(
            (v) =>
              html`<nlc-pill
                part="pill"
                size=${this.size === "xs" || this.size === "sm" ? "xs" : "sm"}
                ?with-remove-button=${!this.disabled && !this.readonly}
                @nlc-remove=${() => this.#remove(v)}
                >${this.labelOf(v)}</nlc-pill
              >`,
          )}
          ${input}
        </div>`
      : input;
    const right = html`${
      (this.clearable ?? (this.searchable || this.creatable)) &&
      this.values.length &&
      !this.disabled &&
      !this.readonly
        ? html`<button
            class="action"
            part="clear"
            type="button"
            aria-label=${str("clear")}
            @click=${this.#clear}
          >
            ${iconClose}
          </button>`
        : nothing
    }${this.creatable && this.multiple ? nothing : html`<span class="chevron">${iconChevronDown}</span>`}`;
    return html`${this.renderField(this.renderWrapper(control, right))}${this.renderDropdown()}`;
  }
}

define("nlc-select", nlcSelect);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-select": nlcSelect;
  }
}
