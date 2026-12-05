import { html, nothing, svg, unsafeCSS, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import { ClickAwayController } from "../../core/click-away";
import { showFloating } from "../../core/floating";
import { iconClose } from "../../core/icons";
import { defaultLocale, formatDate, parseISODate } from "../../core/date";
import type { DatePickerType, nlcDatePicker } from "../date-picker/date-picker";
import "../date-picker/date-picker";
import styles from "./date-input.scss?inline";
import { str } from "../../core/strings";

const calendarIcon = svg`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`;

/**
 * Date field with the calendar in a dropdown: single date, multiple dates or a range.
 * With `native` (single only) it renders the browser's `<input type="date">` instead,
 * which gives the OS date picker on phones.
 *
 * Attributes: all field attributes plus `type` (`single|multiple|range`), `value`
 * (`YYYY-MM-DD` or JSON array), `min`, `max`, `excluded-dates`, `first-day-of-week`,
 * `locale`, `columns`, `value-format` (JSON `Intl.DateTimeFormat` options for the
 * displayed text, default `{"dateStyle":"medium"}`), `separator` (range, ` – `),
 * `clearable`, `native`, `placeholder`, `variant`, `radius`.
 *
 * @slot label / helper / error / left-section
 * @slot badge - Badge at the end of the label row (e.g. "Auto-generated")
 * @csspart root / label / wrapper / input / helper / error / dropdown / clear
 * @fires change / input
 */
export class nlcDateInput extends nlcFormControl<string | string[]> {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    value: {
      converter: (v: string | null) => {
        if (v?.startsWith("[")) {
          try {
            return JSON.parse(v);
          } catch {
            /* plain */
          }
        }
        return v ?? "";
      },
    },
    type: { reflect: true },
    min: {},
    max: {},
    excludedDates: { type: Array, attribute: "excluded-dates" },
    firstDayOfWeek: { type: Number, attribute: "first-day-of-week" },
    locale: {},
    columns: { type: Number },
    valueFormat: { type: Object, attribute: "value-format" },
    separator: {},
    clearable: { type: Boolean },
    native: { type: Boolean },
    placeholder: {},
    variant: { reflect: true },
    radius: { reflect: true },
    dropdownOpened: {
      type: Boolean,
      attribute: "dropdown-opened",
      reflect: true,
    },
  };
  declare type: DatePickerType;
  declare min: string | undefined;
  declare max: string | undefined;
  declare excludedDates: string[];
  declare firstDayOfWeek: number;
  declare locale: string | undefined;
  declare columns: number;
  declare valueFormat: Intl.DateTimeFormatOptions;
  declare separator: string;
  declare clearable: boolean;
  declare native: boolean;
  declare placeholder: string;
  declare variant: string;
  declare radius: string | undefined;
  declare dropdownOpened: boolean;

  #hide: ((animate?: boolean) => Promise<void>) | null = null;

  constructor() {
    super();
    this.value = "";
    this.type = "single";
    this.excludedDates = [];
    this.firstDayOfWeek = 1;
    this.columns = 1;
    this.valueFormat = { dateStyle: "medium" };
    this.separator = " – ";
    this.clearable = this.native = this.dropdownOpened = false;
    this.placeholder = "";
    this.variant = "default";
    new ClickAwayController(this, () => (this.dropdownOpened = false));
  }

  /** Selected dates as ISO strings (empty entries dropped). */
  get values(): string[] {
    const v = this.value;
    return Array.isArray(v) ? v.filter(Boolean) : v ? [v] : [];
  }

  /** Single: the ISO date. Multiple / range: one entry per date under `name`. */
  protected override formValue() {
    if (this.type === "single") return (this.value as string) || null;
    if (!this.name) return null;
    const fd = new FormData();
    for (const v of this.values) fd.append(this.name, v);
    return fd;
  }

  /** Display text: the dates formatted with `value-format` in the locale (`separator` for ranges). */
  #text() {
    const loc = this.locale ?? defaultLocale();
    const parts = this.values.map((v) => {
      const d = parseISODate(v);
      return d ? formatDate(d, loc, this.valueFormat) : v;
    });
    return this.type === "range"
      ? parts.join(this.separator)
      : parts.join(", ");
  }

  /** Opens the calendar and focuses its current day cell once both components rendered. */
  #open() {
    if (this.disabled || this.readonly) return;
    this.dropdownOpened = true;
    this.updateComplete.then(() => {
      const picker =
        this.renderRoot.querySelector<nlcDatePicker>("nlc-date-picker");
      picker?.updateComplete.then(() =>
        picker.renderRoot
          .querySelector<HTMLElement>('[role=gridcell][tabindex="0"]')
          ?.focus(),
      );
    });
  }

  #close(refocus = true) {
    this.dropdownOpened = false;
    if (refocus)
      this.renderRoot.querySelector<HTMLElement>(".control")?.focus();
  }

  /** Commits the picker's value; closes after a single pick or a complete range. */
  #onPick(e: Event) {
    e.stopPropagation();
    const picker = e.target as nlcDatePicker;
    this.commit(picker.value, true);
    const done =
      this.type === "single" ||
      (this.type === "range" && picker.values.length === 2);
    if (done) this.#close();
  }

  /** Shows / hides the top-layer dropdown under the field when `dropdownOpened` changes. */
  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    if (!changed.has("dropdownOpened")) return;
    const dropdown = this.renderRoot.querySelector<HTMLElement>(".dropdown");
    const anchor = this.renderRoot.querySelector<HTMLElement>(".wrapper");
    if (!dropdown || !anchor) return;
    if (this.dropdownOpened)
      this.#hide = showFloating(anchor, dropdown, {
        placement: "bottom-start",
        offset: 4,
        transition: "fade",
      });
    else if (this.#hide) {
      void this.#hide();
      this.#hide = null;
    }
  }

  override render() {
    if (this.native && this.type === "single")
      return this.renderField(
        this.renderWrapper(
          html`<input
            class="control native"
            part="input"
            id=${this.fieldId}
            type="date"
            .value=${live((this.value as string) ?? "")}
            min=${this.min ?? nothing}
            max=${this.max ?? nothing}
            ?disabled=${this.disabled}
            ?readonly=${this.readonly}
            ?required=${this.required}
            aria-invalid=${this.invalid ? "true" : "false"}
            aria-describedby=${this.describedBy}
            @change=${(e: Event) => this.commit((e.target as HTMLInputElement).value, true)}
          />`,
        ),
      );
    const text = this.#text();
    const control = html`<div
      class="control"
      part="input"
      id=${this.fieldId}
      role="button"
      tabindex=${this.disabled ? -1 : 0}
      aria-haspopup="dialog"
      aria-expanded=${this.dropdownOpened}
      aria-labelledby=${`${this.fieldId}-label ${this.fieldId}`}
      aria-describedby=${this.describedBy}
      @click=${() => (this.dropdownOpened ? this.#close() : this.#open())}
      @keydown=${(e: KeyboardEvent) => {
        if (["Enter", " ", "ArrowDown"].includes(e.key)) {
          e.preventDefault();
          this.#open();
        }
      }}
    >
      ${text || html`<span class="placeholder">${this.placeholder}</span>`}
    </div>`;
    const right = html`${
        this.clearable && this.values.length && !this.disabled
          ? html`<button
              class="action"
              part="clear"
              type="button"
              aria-label=${str("clear")}
              @click=${(e: Event) => {
                e.stopPropagation();
                this.commit(this.type === "single" ? "" : [], true);
              }}
            >
              ${iconClose}
            </button>`
          : nothing
      }<span class="action" aria-hidden="true" style="pointer-events:none"
        >${calendarIcon}</span
      >`;
    return html`${this.renderField(this.renderWrapper(control, right))}
      <div
        class="dropdown"
        part="dropdown"
        popover="manual"
        role="dialog"
        aria-label=${this.label || str("calendar")}
        @keydown=${(e: KeyboardEvent) => e.key === "Escape" && this.#close()}
      >
        ${
          this.dropdownOpened
            ? html`<nlc-date-picker
                .value=${this.value}
                type=${this.type}
                min=${this.min ?? nothing}
                max=${this.max ?? nothing}
                .excludedDates=${this.excludedDates}
                first-day-of-week=${this.firstDayOfWeek}
                locale=${this.locale ?? nothing}
                columns=${this.columns}
                color=${this.getAttribute("color") ?? nothing}
                @change=${this.#onPick}
                @input=${(e: Event) => e.stopPropagation()}
              ></nlc-date-picker>`
            : nothing
        }
      </div>`;
  }
}

define("nlc-date-input", nlcDateInput);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-date-input": nlcDateInput;
  }
}
