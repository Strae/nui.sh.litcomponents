import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import styles from "./slider.scss?inline";

export interface SliderMark {
  value: number;
  label?: string;
}

/** `value` attribute: a number, or `"a,b"` for a range; empty means 0. */
const parseValue = (v: string | null) => {
  if (v == null || v === "") return 0;
  const parts = v.split(",").map(Number);
  return parts.length > 1
    ? ([parts[0]!, parts[1]!] as [number, number])
    : parts[0]!;
};

/**
 * Slider for a single value, or a range with `range` (two thumbs, `value="20,80"`).
 * Pointer (mouse/touch) and keyboard (arrows, PageUp/Down, Home/End) support.
 *
 * Attributes: `value`, `min` (0), `max` (100), `step` (1), `range`, `min-range`
 * (range: minimum distance), `marks` (JSON `[{ value, label }]`), `restrict-to-marks`,
 * `label-always-on`, `name`, `disabled`, `color`, `size` (track thickness `xs..xl`).
 * Property `labelFormatter: (v) => string` customizes the thumb label.
 *
 * Form value: the number, or two entries under `name` for a range.
 *
 * @csspart root / track / bar / thumb / label / mark / mark-label
 * @cssprop --nlc-slider-track / --nlc-slider-thumb-bg / --nlc-accent
 * @fires input - While dragging
 * @fires change - When the interaction ends
 */
export class nlcSlider extends nlcFormControl<number | [number, number]> {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    value: { converter: parseValue },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    range: { type: Boolean, reflect: true },
    minRange: { type: Number, attribute: "min-range" },
    marks: { type: Array },
    restrictToMarks: { type: Boolean, attribute: "restrict-to-marks" },
    labelFormatter: { attribute: false },
  };
  declare min: number;
  declare max: number;
  declare step: number;
  declare range: boolean;
  declare minRange: number;
  declare marks: SliderMark[];
  declare restrictToMarks: boolean;
  declare labelFormatter: (v: number) => string;

  #dragging = -1;

  constructor() {
    super();
    this.value = 0;
    this.min = 0;
    this.max = 100;
    this.step = 1;
    this.range = false;
    this.minRange = 0;
    this.marks = [];
    this.restrictToMarks = false;
    this.labelFormatter = (v) => String(v);
  }

  override formResetCallback() {
    this.value = parseValue(this.getAttribute("value"));
    this._nativeError = "";
  }

  /** Thumb values as a fresh array; a range with a scalar value spans from `min` to it. */
  get #values(): number[] {
    const v = this.value;
    if (this.range)
      return Array.isArray(v)
        ? [...v]
        : [this.min, typeof v === "number" ? v : this.max];
    return [Array.isArray(v) ? v[0] : (v ?? this.min)];
  }

  /** Single: the number. Range: two entries under `name`. */
  protected override formValue() {
    const vals = this.#values;
    if (!this.range) return String(vals[0]);
    if (!this.name) return null;
    const fd = new FormData();
    for (const v of vals) fd.append(this.name, String(v));
    return fd;
  }

  protected override get validationTarget() {
    return this.renderRoot?.querySelector?.<HTMLElement>(".thumb") ?? null;
  }

  #pct(v: number) {
    return ((v - this.min) / (this.max - this.min || 1)) * 100;
  }

  /**
   * Nearest mark with `restrict-to-marks`, else the nearest step from `min`, rounded to the
   * step's decimals (avoids float noise like 0.30000000000000004) and clamped.
   */
  #snap(v: number) {
    if (this.restrictToMarks && this.marks.length)
      return this.marks.reduce((best, m) =>
        Math.abs(m.value - v) < Math.abs(best.value - v) ? m : best,
      ).value;
    const stepped =
      Math.round((v - this.min) / this.step) * this.step + this.min;
    const decimals = (String(this.step).split(".")[1] ?? "").length;
    return Math.min(this.max, Math.max(this.min, +stepped.toFixed(decimals)));
  }

  /**
   * Snaps and sets one thumb, keeping range thumbs at least `min-range` apart, then fires
   * `input` (and `change` when committing). Unchanged values fire nothing while dragging.
   */
  #setThumb(index: number, raw: number, change: boolean) {
    const vals = this.#values;
    let v = this.#snap(raw);
    if (this.range) {
      if (index === 0) v = Math.min(v, vals[1]! - this.minRange);
      else v = Math.max(v, vals[0]! + this.minRange);
    }
    if (vals[index] === v && !change) return;
    vals[index] = v;
    const next = this.range ? (vals as [number, number]) : vals[0]!;
    this.value = next;
    this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    if (change)
      this.dispatchEvent(
        new Event("change", { bubbles: true, composed: true }),
      );
  }

  #fromPointer(e: PointerEvent) {
    const track = this.renderRoot.querySelector<HTMLElement>(".track")!;
    const r = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    return this.min + ratio * (this.max - this.min);
  }

  /**
   * Primary-button press anywhere on the track: moves the nearest thumb there (ties on
   * stacked range thumbs go by direction), captures the pointer and focuses that thumb.
   */
  #onPointerDown(e: PointerEvent) {
    if (this.disabled || this.readonly || e.button !== 0) return;
    const v = this.#fromPointer(e);
    const vals = this.#values;
    // Grab the nearest thumb (for ranges).
    this.#dragging =
      this.range && Math.abs(vals[1]! - v) < Math.abs(vals[0]! - v) ? 1 : 0;
    if (this.range && vals[0] === vals[1])
      this.#dragging = v > vals[0]! ? 1 : 0;
    const root = e.currentTarget as HTMLElement;
    root.setPointerCapture(e.pointerId);
    this.#setThumb(this.#dragging, v, false);
    this.updateComplete.then(() => {
      const thumb =
        this.renderRoot.querySelectorAll<HTMLElement>(".thumb")[this.#dragging];
      thumb?.focus({ preventScroll: true });
      thumb?.setAttribute("data-dragging", "");
    });
  }

  #onPointerMove(e: PointerEvent) {
    if (this.#dragging < 0) return;
    this.#setThumb(this.#dragging, this.#fromPointer(e), false);
  }

  /** Ends a drag and fires the committing `change`. */
  #onPointerUp() {
    if (this.#dragging < 0) return;
    this.renderRoot
      .querySelectorAll(".thumb")
      .forEach((t) => t.removeAttribute("data-dragging"));
    this.#dragging = -1;
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  /**
   * Arrows ±step (to the adjacent mark with `restrict-to-marks`), PageUp/PageDown ±10% of
   * the span (at least one step), Home/End to min/max. Each key commits with `change`.
   */
  #onKey(e: KeyboardEvent, index: number) {
    if (this.disabled || this.readonly) return;
    const v = this.#values[index]!;
    const big = Math.max(this.step, (this.max - this.min) / 10);
    const map: Record<string, number> = {
      ArrowRight: v + this.step,
      ArrowUp: v + this.step,
      ArrowLeft: v - this.step,
      ArrowDown: v - this.step,
      PageUp: v + big,
      PageDown: v - big,
      Home: this.min,
      End: this.max,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    let next = map[e.key]!;
    if (
      this.restrictToMarks &&
      this.marks.length &&
      e.key.startsWith("Arrow")
    ) {
      const sorted = this.marks.map((m) => m.value).sort((a, b) => a - b);
      const up = e.key === "ArrowRight" || e.key === "ArrowUp";
      next =
        (up
          ? sorted.find((m) => m > v)
          : sorted.reverse().find((m) => m < v)) ?? v;
    }
    this.#setThumb(index, next, true);
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.toggleAttribute(
      "data-has-marks-labels",
      this.marks.some((m) => m.label),
    );
  }

  override render() {
    const vals = this.#values;
    const from = this.range ? this.#pct(vals[0]!) : 0;
    const to = this.#pct(this.range ? vals[1]! : vals[0]!);
    const label = this.label || this.getAttribute("aria-label") || undefined;
    return html`<div
      class="root"
      part="root"
      @pointerdown=${this.#onPointerDown}
      @pointermove=${this.#onPointerMove}
      @pointerup=${this.#onPointerUp}
      @pointercancel=${this.#onPointerUp}
    >
      <div class="track" part="track">
        <div
          class="bar"
          part="bar"
          style=${styleMap({ "--_from": `${from}%`, "--_to": `${to}%` })}
        ></div>
        ${this.marks.map(
          (m) =>
            html`<span
                class="mark"
                part="mark"
                style=${styleMap({ "--_pos": `${this.#pct(m.value)}%` })}
                ?data-filled=${
                  m.value >= (this.range ? vals[0]! : this.min) &&
                  m.value <= (this.range ? vals[1]! : vals[0]!)
                }
              ></span
              >${
                m.label
                  ? html`<span
                      class="mark-label"
                      part="mark-label"
                      style=${styleMap({ "--_pos": `${this.#pct(m.value)}%` })}
                      >${m.label}</span
                    >`
                  : nothing
              }`,
        )}
        ${vals.map(
          (v, i) =>
            html`<div
              class="thumb"
              part="thumb"
              role="slider"
              tabindex=${this.disabled ? -1 : 0}
              aria-label=${label ? (this.range ? `${label} ${i ? "max" : "min"}` : label) : nothing}
              aria-valuemin=${this.range && i === 1 ? vals[0]! : this.min}
              aria-valuemax=${this.range && i === 0 ? vals[1]! : this.max}
              aria-valuenow=${v}
              aria-valuetext=${this.labelFormatter(v)}
              aria-disabled=${this.disabled ? "true" : "false"}
              aria-orientation="horizontal"
              style=${styleMap({ "--_pos": `${this.#pct(v)}%` })}
              @keydown=${(e: KeyboardEvent) => this.#onKey(e, i)}
            >
              <span class="label" part="label">${this.labelFormatter(v)}</span>
            </div>`,
        )}
      </div>
    </div>`;
  }
}

define("nlc-slider", nlcSlider);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-slider": nlcSlider;
  }
}
