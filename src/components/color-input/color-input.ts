import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import { ClickAwayController } from "../../core/click-away";
import { showFloating } from "../../core/floating";
import { formatColor, parseColor, type ColorFormat } from "../../core/color";
import "../color-picker/color-picker";
import "../color-swatch/color-swatch";
import styles from "./color-input.scss?inline";
import { str } from "../../core/strings";

/**
 * Text field for colors with a preview swatch and a picker in a dropdown.
 * Typed values are validated and normalized to `format` on blur.
 *
 * Attributes: all field attributes plus `value`, `format` (`hex|hexa|rgb|rgba|hsl|hsla`),
 * `swatches` (JSON array), `swatches-per-row`, `with-picker` (default true),
 * `disallow-input` (only the picker can set it), `close-on-swatch-click`,
 * `with-preview` (default true), `placeholder`, `variant`, `radius`.
 *
 * @slot label / helper / error / right-section
 * @csspart root / label / wrapper / input / preview / helper / error / dropdown
 * @fires input / change
 */
export class nlcColorInput extends nlcFormControl {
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
    withPreview: {
      attribute: "with-preview",
      converter: (v: string | null) => v !== "false",
    },
    disallowInput: { type: Boolean, attribute: "disallow-input" },
    closeOnSwatchClick: { type: Boolean, attribute: "close-on-swatch-click" },
    placeholder: {},
    variant: { reflect: true },
    radius: { reflect: true },
    dropdownOpened: {
      type: Boolean,
      attribute: "dropdown-opened",
      reflect: true,
    },
  };
  declare format: ColorFormat;
  declare swatches: string[];
  declare swatchesPerRow: number;
  declare withPicker: boolean;
  declare withPreview: boolean;
  declare disallowInput: boolean;
  declare closeOnSwatchClick: boolean;
  declare placeholder: string;
  declare variant: string;
  declare radius: string | undefined;
  declare dropdownOpened: boolean;

  #hide: ((animate?: boolean) => Promise<void>) | null = null;

  constructor() {
    super();
    this.format = "hex";
    this.swatches = [];
    this.swatchesPerRow = 7;
    this.withPicker = this.withPreview = true;
    this.disallowInput = this.closeOnSwatchClick = this.dropdownOpened = false;
    this.placeholder = "";
    this.variant = "default";
    new ClickAwayController(this, () => (this.dropdownOpened = false));
    this.addEventListener("focusout", (e) => {
      if (
        !this.contains(e.relatedTarget as Node) &&
        !this.renderRoot.contains(e.relatedTarget as Node)
      )
        this.dropdownOpened = false;
    });
  }

  /** Unparsable colors are a `typeMismatch`. */
  protected override updateValidity() {
    if (this.value && !parseColor(this.value))
      return this.internals.setValidity(
        { typeMismatch: true },
        str("invalidColor"),
        this.validationTarget ?? undefined,
      );
    super.updateValidity();
  }

  /** Rewrites a parsable value in `format` (committing a `change`), or shows the invalid-color error. */
  #normalize() {
    const rgba = parseColor(this.value);
    if (rgba) {
      const v = formatColor(rgba, this.format);
      if (v !== this.value) this.commit(v, true);
    } else if (this.value) this._nativeError = str("invalidColor");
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
    const valid = !!parseColor(this.value);
    const input = html`<input
      class="control"
      part="input"
      id=${this.fieldId}
      autocomplete="off"
      spellcheck="false"
      .value=${live(this.value ?? "")}
      placeholder=${this.placeholder || nothing}
      ?readonly=${this.disallowInput || this.readonly}
      ?disabled=${this.disabled}
      ?required=${this.required}
      aria-invalid=${this.invalid ? "true" : "false"}
      aria-describedby=${this.describedBy}
      aria-haspopup=${this.withPicker ? "dialog" : nothing}
      aria-expanded=${this.withPicker ? String(this.dropdownOpened) : nothing}
      @focus=${() => this.withPicker && !this.disabled && (this.dropdownOpened = true)}
      @click=${() => this.withPicker && !this.disabled && (this.dropdownOpened = true)}
      @input=${(e: Event) => {
        this._nativeError = "";
        this.commit((e.target as HTMLInputElement).value);
      }}
      @blur=${() => this.#normalize()}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === "Escape") this.dropdownOpened = false;
        else this.submitOnEnter(e);
      }}
    />`;
    const preview = this.withPreview
      ? html`<nlc-color-swatch
          class="preview"
          part="preview"
          size="sm"
          color=${valid ? this.value : "transparent"}
        ></nlc-color-swatch>`
      : nothing;
    return html`${this.renderField(
      html`<div class="wrapper" part="wrapper">
        ${preview}${input}<slot name="right-section"></slot>
      </div>`,
    )}
    ${
      this.withPicker
        ? html`<div
            class="dropdown"
            part="dropdown"
            popover="manual"
            @pointerdown=${(e: Event) => {
              // Keep focus in the input unless a focusable part of the picker is used.
              if (!(e.target as Element).closest?.("button"))
                e.preventDefault();
            }}
          >
            <nlc-color-picker
              .value=${valid ? this.value : "#000000"}
              format=${this.format}
              .swatches=${this.swatches}
              swatches-per-row=${this.swatchesPerRow}
              @input=${(e: Event) => {
                e.stopPropagation();
                this.commit((e.target as HTMLInputElement).value);
              }}
              @change=${(e: Event) => {
                e.stopPropagation();
                this.commit((e.target as HTMLInputElement).value, true);
              }}
              @nlc-swatch-click=${() => this.closeOnSwatchClick && (this.dropdownOpened = false)}
            ></nlc-color-picker>
          </div>`
        : nothing
    }`;
  }
}

define("nlc-color-input", nlcColorInput);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-color-input": nlcColorInput;
  }
}
