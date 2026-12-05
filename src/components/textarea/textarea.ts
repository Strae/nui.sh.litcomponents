import { html, unsafeCSS, type PropertyValues } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import styles from "./textarea.scss?inline";
import { str } from "../../core/strings";

/**
 * Multi-line text field, with optional auto-size and JSON mode.
 *
 * Attributes: all field attributes (`label`, `helper`, `error`, `order`, `size`, `radius`,
 * `variant`, `required`, `disabled`, `readonly`, `placeholder`...) plus `rows`,
 * `autosize` (grows with content between `min-rows` and `max-rows`),
 * `resize` (`none|vertical|both`), `maxlength`,
 * `format="json"` (validates JSON and pretty-prints it on blur, indent `json-indent`).
 *
 * @slot label / helper / error / left-section / right-section
 * @slot badge - Badge at the end of the label row (e.g. "Auto-generated")
 * @csspart root / label / wrapper / input / helper / error
 * @fires input / change
 */
export class nlcTextarea extends nlcFormControl {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    placeholder: {},
    variant: { reflect: true },
    radius: { reflect: true },
    rows: { type: Number },
    autosize: { type: Boolean, reflect: true },
    minRows: { type: Number, attribute: "min-rows" },
    maxRows: { type: Number, attribute: "max-rows" },
    maxlength: { type: Number },
    format: { reflect: true },
    jsonIndent: { type: Number, attribute: "json-indent" },
  };

  declare placeholder: string;
  declare variant: "default" | "filled" | "unstyled" | "underline";
  declare radius: string | undefined;
  declare rows: number;
  declare autosize: boolean;
  declare minRows: number;
  declare maxRows: number | undefined;
  declare maxlength: number | undefined;
  declare format: "json" | undefined;
  declare jsonIndent: number;

  constructor() {
    super();
    this.placeholder = "";
    this.variant = "default";
    this.rows = 3;
    this.autosize = false;
    this.minRows = 2;
    this.jsonIndent = 2;
  }

  /** The inner native `<textarea>`. */
  get textarea() {
    return this.renderRoot.querySelector<HTMLTextAreaElement>("textarea");
  }

  /**
   * `autosize`: fits the height to the content between `min-rows` and `max-rows` (from the
   * computed line height and padding), scrolling only beyond the maximum.
   */
  #resize() {
    const ta = this.textarea;
    if (!ta || !this.autosize) return;
    const cs = getComputedStyle(ta);
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    ta.style.height = "auto";
    const min = this.minRows * line + pad;
    const max = this.maxRows ? this.maxRows * line + pad : Infinity;
    ta.style.height = `${Math.min(Math.max(ta.scrollHeight, min), max)}px`;
    ta.style.overflowY = ta.scrollHeight > max ? "auto" : "hidden";
  }

  /**
   * `format="json"`: flags unparsable content through custom validity (empty is valid) and,
   * with `pretty`, rewrites valid content with `json-indent`, committing a `change`.
   */
  #validateJson(pretty: boolean) {
    if (this.format !== "json") return;
    if (!this.value.trim()) return this.setCustomValidity("");
    try {
      const parsed = JSON.parse(this.value);
      this.setCustomValidity("");
      if (pretty) {
        const formatted = JSON.stringify(parsed, null, this.jsonIndent);
        if (formatted !== this.value) this.commit(formatted, true);
      }
    } catch {
      this.setCustomValidity(str("invalidJson"));
    }
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    if (changed.has("value") || changed.has("autosize")) this.#resize();
  }

  override render() {
    const input = html`<textarea
      class="control"
      part="input"
      id=${this.fieldId}
      name=${ifDefined(this.name || undefined)}
      .value=${live(this.value ?? "")}
      rows=${this.autosize ? this.minRows : this.rows}
      placeholder=${ifDefined(this.placeholder || (this.hasAttribute("data-compact") ? " " : undefined))}
      maxlength=${ifDefined(this.maxlength)}
      spellcheck=${this.format === "json" ? "false" : "true"}
      ?disabled=${this.disabled}
      ?readonly=${this.readonly}
      ?required=${this.required}
      aria-invalid=${this.invalid || !this.validity.valid ? "true" : "false"}
      aria-describedby=${this.describedBy}
      @input=${(e: Event) => {
        this.commit((e.target as HTMLTextAreaElement).value);
        this.#validateJson(false);
      }}
      @change=${() =>
        this.dispatchEvent(
          new Event("change", { bubbles: true, composed: true }),
        )}
      @blur=${() => {
        this.#validateJson(true);
        if (this.format === "json" && !this.validity.valid)
          this._nativeError = this.validationMessage;
      }}
    ></textarea>`;
    return this.renderField(this.renderWrapper(input));
  }
}

define("nlc-textarea", nlcTextarea);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-textarea": nlcTextarea;
  }
}
