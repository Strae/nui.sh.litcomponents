import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import { iconChevronLeft, iconChevronRight } from "../../core/icons";
import {
  addDays,
  addMonths,
  defaultLocale,
  monthMatrix,
  parseISODate,
  sameDay,
  startOfMonth,
  toISODate,
  weekdayNames,
} from "../../core/date";
import styles from "./date-picker.scss?inline";
import { str } from "../../core/strings";

export type DatePickerType = "single" | "multiple" | "range";
type Level = "month" | "year" | "decade";

const jsonOrString = (v: string | null) => {
  if (!v) return "";
  if (v.startsWith("[")) {
    try {
      return JSON.parse(v);
    } catch {
      /* plain string */
    }
  }
  return v;
};

/**
 * Inline calendar. One component for single dates, multiple dates and ranges, with
 * month → year → decade navigation (click the header). Locale-aware via `Intl`.
 * Keyboard (WAI-ARIA grid): arrows ±1 day / ±1 week, PageUp/PageDown ±1 month
 * (Shift = year), Home/End start/end of week, Enter/Space select.
 *
 * Attributes: `type` (`single|multiple|range`), `value` (`YYYY-MM-DD`, or JSON array for
 * multiple / range), `min`, `max`, `excluded-dates` (JSON array), `first-day-of-week`
 * (0 = Sunday, default 1), `locale`, `columns` (months shown, stacked on mobile),
 * `default-month` (`YYYY-MM-DD`), `allow-deselect`, `hide-outside-dates`,
 * `hide-weekends-color`, `color`, `name`, `disabled`.
 * Property `isDateDisabled: (date) => boolean`.
 *
 * @csspart header / level / previous / next / weekday / day
 * @cssprop --nlc-date-picker-cell-size (36px) / --nlc-date-picker-weekend-color / --nlc-accent
 * @fires change / input
 */
export class nlcDatePicker extends nlcFormControl<string | string[]> {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    value: { converter: jsonOrString },
    type: { reflect: true },
    min: {},
    max: {},
    excludedDates: { type: Array, attribute: "excluded-dates" },
    firstDayOfWeek: { type: Number, attribute: "first-day-of-week" },
    locale: {},
    columns: { type: Number },
    defaultMonth: { attribute: "default-month" },
    allowDeselect: { type: Boolean, attribute: "allow-deselect" },
    hideWeekendsColor: { type: Boolean, attribute: "hide-weekends-color" },
    isDateDisabled: { attribute: false },
    _month: { state: true },
    _focus: { state: true },
    _level: { state: true },
    _hover: { state: true },
  };
  declare type: DatePickerType;
  declare min: string | undefined;
  declare max: string | undefined;
  declare excludedDates: string[];
  declare firstDayOfWeek: number;
  declare locale: string | undefined;
  declare columns: number;
  declare defaultMonth: string | undefined;
  declare allowDeselect: boolean;
  declare hideWeekendsColor: boolean;
  declare isDateDisabled: ((d: Date) => boolean) | undefined;
  declare _month: Date;
  declare _focus: Date;
  declare _level: Level;
  declare _hover: Date | null;

  constructor() {
    super();
    this.value = "";
    this.type = "single";
    this.excludedDates = [];
    this.firstDayOfWeek = 1;
    this.columns = 1;
    this.allowDeselect = this.hideWeekendsColor = false;
    const today = new Date();
    this._month = startOfMonth(today);
    this._focus = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );
    this._level = "month";
    this._hover = null;
  }

  get #loc() {
    return this.locale ?? defaultLocale();
  }

  /** Selected dates as ISO strings. */
  get values(): string[] {
    const v = this.value;
    return Array.isArray(v) ? v.filter(Boolean) : v ? [v] : [];
  }

  override connectedCallback() {
    super.connectedCallback();
    const start =
      parseISODate(this.defaultMonth) ?? parseISODate(this.values[0]);
    if (start) {
      this._month = startOfMonth(start);
      this._focus = start;
    }
  }

  /** Single: the ISO date. Multiple / range: one entry per date under `name`. */
  protected override formValue() {
    if (this.type === "single") return (this.value as string) || null;
    if (!this.name) return null;
    const fd = new FormData();
    for (const v of this.values) fd.append(this.name, v);
    return fd;
  }

  /** Reset: re-reads the `value` attribute (JSON array for multiple / range). */
  override formResetCallback() {
    this.value = jsonOrString(this.getAttribute("value"));
  }

  /** Shows the month containing `date` (and moves keyboard focus there). */
  goTo(date: Date) {
    this._month = startOfMonth(date);
    this._focus = date;
  }

  /** Outside `min` / `max` (ISO string comparison), in `excludedDates`, or vetoed by `isDateDisabled`. */
  #disabled(d: Date) {
    const iso = toISODate(d);
    return (
      (!!this.min && iso < this.min) ||
      (!!this.max && iso > this.max) ||
      this.excludedDates.includes(iso) ||
      !!this.isDateDisabled?.(d)
    );
  }

  /**
   * Applies a day click / Enter according to `type`: single (deselect with
   * `allow-deselect`), multiple (toggle, kept sorted) or range (first pick starts, second
   * ends, in order; `nlc-range-complete` fires once both ends are set).
   */
  #select(d: Date) {
    if (this.#disabled(d) || this.disabled || this.readonly) return;
    const iso = toISODate(d);
    const vals = this.values;
    let next: string | string[];
    if (this.type === "single")
      next = vals[0] === iso && this.allowDeselect ? "" : iso;
    else if (this.type === "multiple")
      next = vals.includes(iso)
        ? vals.filter((v) => v !== iso)
        : [...vals, iso].sort();
    else {
      // Range: first click starts, second click ends (swapping if needed).
      if (vals.length !== 1) next = [iso];
      else next = [vals[0]!, iso].sort();
    }
    this._focus = d;
    this.commit(next, true);
    if (this.type === "range" && Array.isArray(next) && next.length === 2)
      this.emit("nlc-range-complete", { value: next });
  }

  /** Moves keyboard focus to `d`, paging the displayed months if needed, and focuses the cell. */
  #move(d: Date) {
    this._focus = d;
    const first = this._month;
    const last = addMonths(first, this.columns - 1);
    if (d < first || d >= addMonths(last, 1)) this._month = startOfMonth(d);
    this.updateComplete.then(() =>
      this.renderRoot
        .querySelector<HTMLElement>(`[data-date="${toISODate(d)}"]`)
        ?.focus(),
    );
  }

  /** Shows the month of `d` if it is not among the displayed ones. */
  #reveal(d: Date) {
    const first = this._month;
    const end = addMonths(first, this.columns);
    if (d < first || d >= end) this._month = startOfMonth(d);
  }

  /**
   * Grid keyboard (roving tabindex): arrows move by day/week, PageUp/PageDown by month
   * (Shift: year), Home/End to the start/end of the week (honouring `first-day-of-week`),
   * Enter/Space select.
   */
  #onKey(e: KeyboardEvent) {
    const f = this._focus;
    const dow = (f.getDay() - this.firstDayOfWeek + 7) % 7;
    const map: Record<string, () => Date> = {
      ArrowLeft: () => addDays(f, -1),
      ArrowRight: () => addDays(f, 1),
      ArrowUp: () => addDays(f, -7),
      ArrowDown: () => addDays(f, 7),
      PageUp: () => addMonths(f, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(f, e.shiftKey ? 12 : 1),
      Home: () => addDays(f, -dow),
      End: () => addDays(f, 6 - dow),
    };
    if (e.key in map) {
      e.preventDefault();
      this.#move(map[e.key]!());
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.#select(f);
    }
  }

  /** Range to highlight: both ends, or the start and the hovered day while picking the end. */
  #rangeBounds(): [Date | null, Date | null] {
    const v = this.values.map((s) => parseISODate(s)).filter(Boolean) as Date[];
    if (this.type !== "range") return [null, null];
    if (v.length === 2) return [v[0]!, v[1]!];
    if (v.length === 1 && this._hover) {
      const [a, b] = [v[0]!, this._hover].sort((x, y) => +x - +y);
      return [a!, b!];
    }
    return [v[0] ?? null, v[0] ?? null];
  }

  /**
   * One month grid. Only the first/last column shows the previous/next buttons; days of
   * the adjacent months are shown but not focusable (clicking one reveals its month).
   */
  #renderMonth(month: Date, index: number) {
    const loc = this.#loc;
    const today = new Date();
    const selected = new Set(this.values);
    const [rs, re] = this.#rangeBounds();
    const weeks = monthMatrix(month, this.firstDayOfWeek);
    const title = new Intl.DateTimeFormat(loc, {
      month: "long",
      year: "numeric",
    }).format(month);
    const minM = parseISODate(this.min);
    const maxM = parseISODate(this.max);
    const prevDisabled = !!minM && startOfMonth(month) <= startOfMonth(minM);
    const nextDisabled =
      !!maxM &&
      startOfMonth(addMonths(month, this.columns - 1 - index)) >=
        startOfMonth(maxM);
    return html`<div class="month">
      <div class="header" part="header">
        <button
          class=${index === 0 ? "nav" : "nav hidden"}
          part="previous"
          type="button"
          aria-label=${str("previousMonth")}
          ?disabled=${prevDisabled}
          @click=${() => (this._month = addMonths(this._month, -1))}
        >
          ${iconChevronLeft}
        </button>
        <button
          class="level"
          part="level"
          type="button"
          aria-live="polite"
          @click=${() => (this._level = "year")}
        >
          ${title}
        </button>
        <button
          class=${index === this.columns - 1 ? "nav" : "nav hidden"}
          part="next"
          type="button"
          aria-label=${str("nextMonth")}
          ?disabled=${nextDisabled}
          @click=${() => (this._month = addMonths(this._month, 1))}
        >
          ${iconChevronRight}
        </button>
      </div>
      <table role="grid" aria-label=${title} @keydown=${this.#onKey}>
        <thead>
          <tr>
            ${weekdayNames(loc, this.firstDayOfWeek).map((w) => html`<th part="weekday" scope="col" abbr=${w}>${w.slice(0, 2)}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${weeks.map(
            (week) =>
              html`<tr>
                ${week.map((d) => {
                  const iso = toISODate(d);
                  const outside = d.getMonth() !== month.getMonth();
                  const disabled = this.#disabled(d);
                  const isSel =
                    this.type === "range"
                      ? !!rs && !!re && (sameDay(d, rs) || sameDay(d, re))
                      : selected.has(iso);
                  const inRange = !!rs && !!re && d > rs && d < re;
                  const focusable = !outside && sameDay(d, this._focus);
                  const wd = d.getDay();
                  return html`<td role="presentation">
                    <span
                      class="day"
                      part="day"
                      role="gridcell"
                      data-date=${outside ? nothing : iso}
                      tabindex=${focusable ? 0 : -1}
                      aria-selected=${isSel ? "true" : "false"}
                      aria-disabled=${disabled ? "true" : "false"}
                      aria-current=${sameDay(d, today) ? "date" : nothing}
                      aria-label=${new Intl.DateTimeFormat(loc, { dateStyle: "full" }).format(d)}
                      ?data-outside=${outside}
                      ?data-today=${sameDay(d, today)}
                      ?data-weekend=${!this.hideWeekendsColor && (wd === 0 || wd === 6)}
                      ?data-in-range=${inRange}
                      ?data-range-start=${!!rs && sameDay(d, rs) && this.type === "range"}
                      ?data-range-end=${!!re && sameDay(d, re) && this.type === "range"}
                      @click=${() => {
                        this.#select(d);
                        if (outside) this.#reveal(d);
                      }}
                      @pointerenter=${() => this.type === "range" && this.values.length === 1 && (this._hover = d)}
                      >${d.getDate()}</span
                    >
                  </td>`;
                })}
              </tr>`,
          )}
        </tbody>
      </table>
    </div>`;
  }

  /** Month picker (`year`) or year picker (`decade`, 12 cells with one year either side). */
  #renderLevel(level: "year" | "decade") {
    const loc = this.#loc;
    const y = this._month.getFullYear();
    const decadeStart = y - (y % 10);
    const items =
      level === "year"
        ? Array.from({ length: 12 }, (_, m) => new Date(y, m, 1))
        : Array.from(
            { length: 12 },
            (_, i) => new Date(decadeStart - 1 + i, 0, 1),
          );
    const fmt = new Intl.DateTimeFormat(
      loc,
      level === "year" ? { month: "short" } : { year: "numeric" },
    );
    const step = level === "year" ? 12 : 120;
    const title =
      level === "year" ? String(y) : `${decadeStart} – ${decadeStart + 9}`;
    const selected = parseISODate(this.values[0]);
    return html`<div class="month">
      <div class="header" part="header">
        <button
          class="nav"
          part="previous"
          type="button"
          aria-label=${str("previous")}
          @click=${() => (this._month = addMonths(this._month, -step))}
        >
          ${iconChevronLeft}
        </button>
        <button
          class="level"
          part="level"
          type="button"
          ?disabled=${level === "decade"}
          @click=${() => (this._level = "decade")}
        >
          ${title}
        </button>
        <button
          class="nav"
          part="next"
          type="button"
          aria-label=${str("next")}
          @click=${() => (this._month = addMonths(this._month, step))}
        >
          ${iconChevronRight}
        </button>
      </div>
      <div class="grid3" role="grid">
        ${items.map((d) => {
          const isSel =
            !!selected &&
            (level === "year"
              ? selected.getFullYear() === d.getFullYear() &&
                selected.getMonth() === d.getMonth()
              : selected.getFullYear() === d.getFullYear());
          return html`<button
            class="cell"
            type="button"
            aria-selected=${isSel ? "true" : "false"}
            @click=${() => {
              this._month =
                level === "year"
                  ? d
                  : new Date(d.getFullYear(), this._month.getMonth(), 1);
              this._focus = new Date(this._month);
              this._level = level === "year" ? "month" : "year";
            }}
          >
            ${fmt.format(d)}
          </button>`;
        })}
      </div>
    </div>`;
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    if (
      changed.has("value") &&
      this.type === "range" &&
      this.values.length !== 1
    )
      this._hover = null;
  }

  override render() {
    if (this._level !== "month") return this.#renderLevel(this._level);
    return html`<div class="months" @pointerleave=${() => (this._hover = null)}>
      ${Array.from({ length: Math.max(1, this.columns) }, (_, i) => this.#renderMonth(addMonths(this._month, i), i))}
    </div>`;
  }
}

define("nlc-date-picker", nlcDatePicker);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-date-picker": nlcDatePicker;
  }
}
