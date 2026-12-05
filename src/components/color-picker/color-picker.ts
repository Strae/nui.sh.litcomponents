import { html, nothing, svg, unsafeCSS, type PropertyValues } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import {
  formatColor,
  hsvaToRgba,
  parseColor,
  rgbaToHsva,
  type ColorFormat,
  type Hsva,
} from "../../core/color";
import "../color-swatch/color-swatch";
import styles from "./color-picker.scss?inline";
import { str } from "../../core/strings";

const eyeDropperIcon = svg`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 22 1-1h3l9-9M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>`;

type Drag = "sv" | "hue" | "alpha" | null;

/**
 * Inline color picker: saturation/brightness area, hue and alpha sliders, swatches and
 * eyedropper (where the browser supports the EyeDropper API). Every part is keyboard
 * operable (arrows, Shift = ×10).
 *
 * Attributes: `value` (any CSS color; emitted in `format`), `format`
 * (`hex|hexa|rgb|rgba|hsl|hsla`, default `hex`; alpha slider for the `*a` formats),
 * `swatches` (JSON array of colors), `swatches-per-row` (7), `with-picker`
 * (default true; `false` = swatches only), `with-eye-dropper` (default true),
 * `full-width`, `name`, `disabled`.
 *
 * @csspart saturation / hue / alpha / swatches / swatch / eyedropper / preview
 * @cssprop --nlc-color-picker-width (240px) / --nlc-color-picker-height (140px)
 * @fires input - While dragging
 * @fires change - When a color is committed
 */
export class nlcColorPicker extends nlcFormControl {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    format: {},
    swatches: { type: Array },
    swatchesPerRow: { type: Number, attribute: "swatches-per-row" },
    withPicker: {
      attribute: "with-picker",
      converter: (v: string | null) => v !== "false",
    },
    withEyeDropper: {
      attribute: "with-eye-dropper",
      converter: (v: string | null) => v !== "false",
    },
    _hsva: { state: true },
  };
  declare format: ColorFormat;
  declare swatches: string[];
  declare swatchesPerRow: number;
  declare withPicker: boolean;
  declare withEyeDropper: boolean;
  declare _hsva: Hsva;

  #drag: Drag = null;
  #lastEmitted = "";

  constructor() {
    super();
    this.value = "#228be6";
    this.format = "hex";
    this.swatches = [];
    this.swatchesPerRow = 7;
    this.withPicker = this.withEyeDropper = true;
    this._hsva = { h: 210, s: 85, v: 90, a: 1 };
  }

  /** Formats with an alpha channel: hexa, rgba, hsla. */
  get #alpha() {
    return this.format.endsWith("a");
  }

  protected override willUpdate(changed: PropertyValues) {
    // Sync internal HSV from `value` unless the change came from us (keeps hue on greys).
    if (changed.has("value") && this.value !== this.#lastEmitted) {
      const rgba = parseColor(this.value);
      if (rgba) {
        const hsva = rgbaToHsva(rgba);
        if (hsva.s === 0 || hsva.v === 0) hsva.h = this._hsva.h;
        this._hsva = hsva;
      }
    }
  }

  /**
   * Stores the HSV state and commits it formatted in `format` (alpha dropped for formats
   * without it). Remembers the emitted string so `willUpdate` does not re-parse it.
   */
  #emit(hsva: Hsva, change: boolean) {
    this._hsva = hsva;
    const v = formatColor(
      hsvaToRgba(this.#alpha ? hsva : { ...hsva, a: 1 }),
      this.format,
    );
    this.#lastEmitted = v;
    if (v !== this.value) this.commit(v, change);
    else if (change)
      this.dispatchEvent(
        new Event("change", { bubbles: true, composed: true }),
      );
  }

  #fromPointer(e: PointerEvent, el: HTMLElement) {
    const r = el.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  }

  /** Maps a pointer position on the area or a slider to the matching HSVA channel(s). */
  #apply(
    kind: Exclude<Drag, null>,
    e: PointerEvent,
    el: HTMLElement,
    change = false,
  ) {
    const { x, y } = this.#fromPointer(e, el);
    const h = this._hsva;
    if (kind === "sv")
      this.#emit({ ...h, s: x * 100, v: (1 - y) * 100 }, change);
    else if (kind === "hue") this.#emit({ ...h, h: x * 360 }, change);
    else this.#emit({ ...h, a: +x.toFixed(2) }, change);
  }

  /** Pointer-down handler for one part: captures the pointer and starts a drag. */
  #down(kind: Exclude<Drag, null>) {
    return (e: PointerEvent) => {
      if (this.disabled || this.readonly) return;
      const el = e.currentTarget as HTMLElement;
      el.setPointerCapture(e.pointerId);
      el.focus();
      this.#drag = kind;
      this.#apply(kind, e, el);
    };
  }

  #move = (e: PointerEvent) => {
    if (this.#drag) this.#apply(this.#drag, e, e.currentTarget as HTMLElement);
  };

  #up = (e: PointerEvent) => {
    if (!this.#drag) return;
    this.#apply(this.#drag, e, e.currentTarget as HTMLElement, true);
    this.#drag = null;
  };

  /**
   * Keyboard handler for one part: arrows step by 1 (Shift: 10); on the area left/right
   * change saturation and up/down brightness. Each key commits with `change`.
   */
  #key(kind: Exclude<Drag, null>) {
    return (e: KeyboardEvent) => {
      const step = e.shiftKey ? 10 : 1;
      const d: Record<string, [number, number]> = {
        ArrowRight: [step, 0],
        ArrowLeft: [-step, 0],
        ArrowUp: [0, step],
        ArrowDown: [0, -step],
      };
      const delta = d[e.key];
      if (!delta) return;
      e.preventDefault();
      const h = this._hsva;
      const c = (n: number, max: number) => Math.min(max, Math.max(0, n));
      if (kind === "sv")
        this.#emit(
          { ...h, s: c(h.s + delta[0], 100), v: c(h.v + delta[1], 100) },
          true,
        );
      else if (kind === "hue")
        this.#emit({ ...h, h: c(h.h + delta[0] + delta[1], 360) }, true);
      else
        this.#emit(
          { ...h, a: +c(h.a + (delta[0] + delta[1]) / 100, 1).toFixed(2) },
          true,
        );
    };
  }

  /** Picks a screen color with the EyeDropper API, keeping the current alpha. */
  async #eyeDropper() {
    try {
      const ed = new (
        window as unknown as {
          EyeDropper: new () => { open(): Promise<{ sRGBHex: string }> };
        }
      ).EyeDropper();
      const { sRGBHex } = await ed.open();
      const rgba = parseColor(sRGBHex);
      if (rgba) this.#emit(rgbaToHsva({ ...rgba, a: this._hsva.a }), true);
    } catch {
      /* cancelled */
    }
  }

  #pickSwatch(color: string) {
    const rgba = parseColor(color);
    if (!rgba) return;
    this.#lastEmitted = "";
    this.#emit(rgbaToHsva(rgba), true);
    this.emit("nlc-swatch-click", { color });
  }

  override render() {
    const h = this._hsva;
    const rgba = hsvaToRgba(h);
    const rgb = `rgb(${rgba.r} ${rgba.g} ${rgba.b})`;
    const hasEyeDropper = this.withEyeDropper && "EyeDropper" in window;
    const slider = (
      kind: "hue" | "alpha",
      pct: number,
      label: string,
      now: number,
      max: number,
    ) =>
      html`<div
        class=${`slider ${kind}`}
        part=${kind}
        role="slider"
        tabindex=${this.disabled ? -1 : 0}
        aria-label=${label}
        aria-valuemin="0"
        aria-valuemax=${max}
        aria-valuenow=${Math.round(now)}
        @pointerdown=${this.#down(kind)}
        @pointermove=${this.#move}
        @pointerup=${this.#up}
        @keydown=${this.#key(kind)}
      >
        <span
          class="thumb"
          style=${styleMap({ left: `${pct}%`, background: kind === "hue" ? `hsl(${h.h} 100% 50%)` : rgb })}
        ></span>
      </div>`;
    return html`<div
      class="root"
      style=${styleMap({ "--_h": String(h.h), "--_rgb": rgb, "--_per-row": String(this.swatchesPerRow) })}
    >
      ${
        this.withPicker
          ? html`<div
                class="saturation"
                part="saturation"
                role="slider"
                tabindex=${this.disabled ? -1 : 0}
                aria-label=${str("saturationValue")}
                aria-valuetext=${`Saturazione ${Math.round(h.s)}%, luminosità ${Math.round(h.v)}%`}
                @pointerdown=${this.#down("sv")}
                @pointermove=${this.#move}
                @pointerup=${this.#up}
                @keydown=${this.#key("sv")}
              >
                <span
                  class="thumb"
                  style=${styleMap({ left: `${h.s}%`, top: `${100 - h.v}%`, background: rgb })}
                ></span>
              </div>
              <div class="row">
                <div class="sliders">
                  ${slider("hue", (h.h / 360) * 100, "Tonalità", h.h, 360)}
                  ${this.#alpha ? slider("alpha", h.a * 100, "Trasparenza", h.a * 100, 100) : nothing}
                </div>
                ${
                  hasEyeDropper
                    ? html`<button
                        class="eyedropper"
                        part="eyedropper"
                        type="button"
                        aria-label=${str("pickScreenColor")}
                        @click=${this.#eyeDropper}
                      >
                        ${eyeDropperIcon}
                      </button>`
                    : nothing
                }
                <nlc-color-swatch
                  part="preview"
                  color=${this.value}
                  size="md"
                  radius="sm"
                ></nlc-color-swatch>
              </div>`
          : nothing
      }
      ${
        this.swatches.length
          ? html`<div class="swatches" part="swatches">
              ${this.swatches.map(
                (c) =>
                  html`<button
                    class="swatch"
                    part="swatch"
                    type="button"
                    aria-label=${c}
                    title=${c}
                    @click=${() => this.#pickSwatch(c)}
                  >
                    <nlc-color-swatch color=${c}></nlc-color-swatch>
                  </button>`,
              )}
            </div>`
          : nothing
      }
    </div>`;
  }
}

define("nlc-color-picker", nlcColorPicker);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-color-picker": nlcColorPicker;
  }
}
