import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { nlcFormControl } from "./form-control";
import { ClickAwayController } from "./click-away";
import { showFloating } from "./floating";
import { iconCheck } from "./icons";

export { normalizeItems, optionsFromChildren } from "./items";
export type { ComboboxItem, ComboboxOption } from "./items";
import {
  normalizeItems,
  optionsFromChildren,
  type ComboboxItem,
  type ComboboxOption,
} from "./items";
import { str } from "./strings";

let uid = 0;

/**
 * Combobox primitive: option data (from `data` or `<option>` children), filtering, a
 * listbox dropdown in the top layer, keyboard navigation and ARIA wiring
 * (`combobox` + `listbox` + `aria-activedescendant`, all inside one shadow root).
 *
 * Subclasses implement `isSelected()`, `pick()` and render the input with
 * `inputAttrs()` / `onInputKeydown()`, then call `renderDropdown()`.
 *
 * Shared attributes: `data` (JSON array of strings, `{ value, label, disabled }` or
 * `{ group, items }`), `placeholder`, `limit` (max rendered options), `nothing-found`,
 * `max-dropdown-height` (px), `variant`, `radius`, `dropdown-opened`.
 * Property `filter: (option, search) => boolean`.
 */
export class nlcComboboxBase<V> extends nlcFormControl<V> {
  static override properties = {
    ...nlcFormControl.properties,
    data: { type: Array },
    placeholder: {},
    limit: { type: Number },
    nothingFound: { attribute: "nothing-found" },
    maxDropdownHeight: { type: Number, attribute: "max-dropdown-height" },
    variant: { reflect: true },
    radius: { reflect: true },
    dropdownOpened: {
      type: Boolean,
      attribute: "dropdown-opened",
      reflect: true,
    },
    filter: { attribute: false },
    _search: { state: true },
    _active: { state: true },
    _childOptions: { state: true },
  };
  declare data: ComboboxItem[] | undefined;
  declare placeholder: string;
  declare limit: number;
  declare nothingFound: string;
  declare maxDropdownHeight: number;
  declare variant: "default" | "filled" | "unstyled" | "underline";
  declare radius: string | undefined;
  declare dropdownOpened: boolean;
  declare filter: (option: ComboboxOption, search: string) => boolean;
  declare _search: string;
  declare _active: number;
  declare _childOptions: ComboboxOption[];

  protected readonly listboxId = `nlc-listbox-${++uid}`;
  #hide: ((animate?: boolean) => Promise<void>) | null = null;
  #observer = new MutationObserver(
    () => (this._childOptions = optionsFromChildren(this)),
  );

  constructor() {
    super();
    this.placeholder = "";
    this.limit = Infinity;
    this.nothingFound = str("nothingFound");
    this.maxDropdownHeight = 250;
    this.variant = "default";
    this.dropdownOpened = false;
    this.filter = (o, s) =>
      o.label.toLowerCase().includes(s.trim().toLowerCase());
    this._search = "";
    this._active = -1;
    this._childOptions = [];
    new ClickAwayController(this, () => this.closeDropdown());
    this.addEventListener("focusout", (e) => {
      if (
        !this.contains(e.relatedTarget as Node) &&
        !this.renderRoot.contains(e.relatedTarget as Node)
      )
        this.closeDropdown();
    });
  }

  override connectedCallback() {
    super.connectedCallback();
    this._childOptions = optionsFromChildren(this);
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
    void this.#hide?.(false);
    this.#hide = null;
  }

  // ---- To implement in subclasses -------------------------------------------------------

  /** Whether the option is part of the current value (drives `aria-selected` and the check). */
  protected isSelected(_option: ComboboxOption): boolean {
    return false;
  }

  /** Applies a chosen option (click or Enter); subclasses update `value` and close if needed. */
  protected pick(_option: ComboboxOption): void {}

  // ---- Options ----------------------------------------------------------------------------

  /** Flat option list: the `data` property wins over `<option>` / `<optgroup>` children. */
  get options(): ComboboxOption[] {
    return this.data ? normalizeItems(this.data) : this._childOptions;
  }

  /** Options shown in the dropdown (filtered by the current search). */
  protected visibleOptions(): ComboboxOption[] {
    const all = this._search
      ? this.options.filter((o) => this.filter(o, this._search))
      : this.options;
    return all.slice(0, this.limit);
  }

  /** Label of the option with this value, or the value itself when no option matches. */
  protected labelOf(value: string) {
    return this.options.find((o) => o.value === value)?.label ?? value;
  }

  // ---- Dropdown ---------------------------------------------------------------------------

  /**
   * Opens the dropdown (no-op when disabled or read-only) and makes the selected option
   * active, or the first enabled one.
   */
  openDropdown() {
    if (this.disabled || this.readonly || this.dropdownOpened) return;
    this.dropdownOpened = true;
    const opts = this.visibleOptions();
    const selected = opts.findIndex((o) => this.isSelected(o));
    this._active =
      selected >= 0 ? selected : opts.findIndex((o) => !o.disabled);
  }

  /** Closes the dropdown and clears the active option. */
  closeDropdown() {
    if (!this.dropdownOpened) return;
    this.dropdownOpened = false;
    this._active = -1;
  }

  toggleDropdown() {
    if (this.dropdownOpened) this.closeDropdown();
    else this.openDropdown();
  }

  /**
   * Moves the active option over the enabled visible options, wrapping around at the ends,
   * then scrolls it into view once rendered. With no active option, ±1 starts at the
   * first/last one.
   */
  #move(dir: 1 | -1 | "first" | "last") {
    const opts = this.visibleOptions();
    const enabled = opts
      .map((o, i) => (o.disabled ? -1 : i))
      .filter((i) => i >= 0);
    if (!enabled.length) return;
    let next: number;
    if (dir === "first") next = enabled[0]!;
    else if (dir === "last") next = enabled.at(-1)!;
    else {
      const pos = enabled.indexOf(this._active);
      next = enabled[(pos + dir + enabled.length) % enabled.length]!;
      if (pos === -1) next = dir === 1 ? enabled[0]! : enabled.at(-1)!;
    }
    this._active = next;
    this.updateComplete.then(() =>
      this.renderRoot
        .querySelector(`#${this.listboxId}-${next}`)
        ?.scrollIntoView({ block: "nearest" }),
    );
  }

  /** Keyboard handling for the combobox input. Returns true if the key was handled. */
  protected onInputKeydown(e: KeyboardEvent): boolean {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!this.dropdownOpened) this.openDropdown();
        else this.#move(1);
        return true;
      case "ArrowUp":
        e.preventDefault();
        if (!this.dropdownOpened) this.openDropdown();
        else this.#move(-1);
        return true;
      case "Home":
      case "End":
        if (!this.dropdownOpened) return false;
        e.preventDefault();
        this.#move(e.key === "Home" ? "first" : "last");
        return true;
      case "Enter": {
        if (!this.dropdownOpened) return false;
        e.preventDefault();
        const opt = this.visibleOptions()[this._active];
        if (opt && !opt.disabled) this.pick(opt);
        return true;
      }
      case "Escape":
        if (!this.dropdownOpened) return false;
        e.preventDefault();
        e.stopPropagation();
        this.closeDropdown();
        return true;
      case "Tab":
        this.closeDropdown();
        return false;
    }
    return false;
  }

  /** ARIA attributes for the input acting as combobox. */
  protected inputAria() {
    return {
      role: "combobox",
      "aria-expanded": String(this.dropdownOpened),
      "aria-controls": this.listboxId,
      "aria-activedescendant":
        this.dropdownOpened && this._active >= 0
          ? `${this.listboxId}-${this._active}`
          : "",
    };
  }

  /**
   * Shows or hides the top-layer dropdown when `dropdownOpened` changes, positioned under
   * the `.wrapper` and at least as wide, and fires `nlc-dropdown-open` / `nlc-dropdown-close`.
   */
  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    if (!changed.has("dropdownOpened")) return;
    const dropdown = this.renderRoot.querySelector<HTMLElement>(".dropdown");
    const anchor = this.renderRoot.querySelector<HTMLElement>(".wrapper");
    if (!dropdown || !anchor) return;
    if (this.dropdownOpened) {
      this.#hide = showFloating(anchor, dropdown, {
        placement: "bottom-start",
        offset: 4,
        matchWidth: true,
        transition: "fade",
      });
      this.emit("nlc-dropdown-open");
    } else if (this.#hide) {
      void this.#hide();
      this.#hide = null;
      this.emit("nlc-dropdown-close");
    }
  }

  /** Extra options rendered before the list (e.g. "create …"). */
  protected renderExtraOptions(): unknown {
    return nothing;
  }

  /** One `role="option"`; its id (`<listboxId>-<index>`) is the `aria-activedescendant` target. */
  protected renderOption(
    option: ComboboxOption,
    index: number,
  ): TemplateResult {
    const selected = this.isSelected(option);
    return html`<div
      class="option"
      part="option"
      id=${`${this.listboxId}-${index}`}
      role="option"
      aria-selected=${selected ? "true" : "false"}
      aria-disabled=${option.disabled ? "true" : "false"}
      ?data-active=${index === this._active}
      @pointerenter=${() => !option.disabled && (this._active = index)}
      @click=${() => !option.disabled && this.pick(option)}
    >
      <span class="check" aria-hidden="true"
        >${selected ? iconCheck : nothing}</span
      >
      <span class="option-label">${option.label}</span>
    </div>`;
  }

  /**
   * The `popover="manual"` listbox with group headers and the empty state. Pointer down on
   * it is prevented so focus stays on the input while an option is clicked.
   */
  protected renderDropdown() {
    const opts = this.visibleOptions();
    let lastGroup: string | undefined;
    return html`<div
      class="dropdown"
      part="dropdown"
      popover="manual"
      @pointerdown=${(e: Event) => e.preventDefault()}
    >
      <div
        class="listbox"
        id=${this.listboxId}
        role="listbox"
        aria-label=${this.label || nothing}
        aria-multiselectable=${"multiple" in this && this.multiple ? "true" : nothing}
        style=${`max-height:${this.maxDropdownHeight}px`}
      >
        ${this.renderExtraOptions()}
        ${opts.map((o, i) => {
          const header =
            o.group && o.group !== lastGroup
              ? html`<div class="group" part="group" role="presentation">
                  ${o.group}
                </div>`
              : nothing;
          lastGroup = o.group;
          return html`${header}${this.renderOption(o, i)}`;
        })}
        ${
          !opts.length && this.renderExtraOptions() === nothing
            ? html`<div class="empty" part="empty">${this.nothingFound}</div>`
            : nothing
        }
      </div>
    </div>`;
  }
}
