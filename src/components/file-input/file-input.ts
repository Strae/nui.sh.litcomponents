import { css, html, nothing, unsafeCSS } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { nlcElement, base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import { iconClose } from "../../core/icons";
import styles from "./file-input.scss?inline";
import { str } from "../../core/strings";

/**
 * File picker styled as a field. Supports drag & drop on the field.
 * `value` is the `File[]` selection; files are submitted with the form under `name`.
 *
 * Attributes: all field attributes plus `accept`, `multiple`, `capture`, `clearable`,
 * `placeholder`, `variant`, `radius`.
 *
 * @slot label / helper / error / left-section / right-section
 * @csspart root / label / wrapper / input / helper / error / clear
 * @fires change - Selection changed
 */
export class nlcFileInput extends nlcFormControl<File[]> {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    value: { attribute: false },
    accept: {},
    multiple: { type: Boolean },
    capture: {},
    clearable: { type: Boolean },
    placeholder: {},
    variant: { reflect: true },
    radius: { reflect: true },
  };
  declare accept: string | undefined;
  declare multiple: boolean;
  declare capture: string | undefined;
  declare clearable: boolean;
  declare placeholder: string;
  declare variant: "default" | "filled" | "unstyled" | "underline";
  declare radius: string | undefined;

  constructor() {
    super();
    this.value = [];
    this.multiple = this.clearable = false;
    this.placeholder = "";
    this.variant = "default";
    this.addEventListener("dragover", (e) => {
      if (this.disabled || this.readonly) return;
      e.preventDefault();
      this.toggleAttribute("data-dragging", true);
    });
    this.addEventListener("dragleave", () =>
      this.removeAttribute("data-dragging"),
    );
    this.addEventListener("drop", (e) => {
      this.removeAttribute("data-dragging");
      if (this.disabled || this.readonly || !e.dataTransfer) return;
      e.preventDefault();
      this.#set(Array.from(e.dataTransfer.files));
    });
  }

  override formResetCallback() {
    this.value = [];
    this._nativeError = "";
  }

  protected override formValue() {
    if (!this.name || !this.value.length) return null;
    const fd = new FormData();
    for (const f of this.value) fd.append(this.name, f);
    return fd;
  }

  protected override get validationTarget() {
    return this.renderRoot?.querySelector?.<HTMLElement>(".control") ?? null;
  }

  /** Opens the system file picker. */
  open() {
    if (!this.disabled && !this.readonly)
      this.renderRoot.querySelector<HTMLInputElement>(".native")?.click();
  }

  #set(files: File[]) {
    this.commit(this.multiple ? files : files.slice(0, 1), true);
  }

  #clear(e: Event) {
    e.stopPropagation();
    this.#set([]);
  }

  override render() {
    const names = this.value.map((f) => f.name).join(", ");
    const control = html`<div
        class="control"
        part="input"
        id=${this.fieldId}
        role="button"
        tabindex=${this.disabled ? -1 : 0}
        aria-disabled=${this.disabled ? "true" : "false"}
        aria-describedby=${this.describedBy}
        aria-labelledby=${`${this.fieldId}-label ${this.fieldId}`}
        @click=${this.open}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.open();
          }
        }}
      >
        ${names || html`<span class="placeholder">${this.placeholder}</span>`}
      </div>
      <input
        class="native"
        type="file"
        accept=${ifDefined(this.accept)}
        capture=${ifDefined(this.capture)}
        ?multiple=${this.multiple}
        @change=${(e: Event) => {
          const input = e.target as HTMLInputElement;
          this.#set(Array.from(input.files ?? []));
          input.value = "";
        }}
      />`;
    const clear =
      this.clearable && this.value.length && !this.disabled
        ? html`<button
            class="action"
            part="clear"
            type="button"
            aria-label=${str("removeFile")}
            @click=${this.#clear}
          >
            ${iconClose}
          </button>`
        : nothing;
    return this.renderField(this.renderWrapper(control, clear));
  }
}

/**
 * Turns any slotted element (usually a button) into a file picker trigger.
 * Not a form field: listen to `change` and read `files`.
 *
 * Attributes: `accept`, `multiple`, `capture`, `disabled`.
 *
 * @slot - The trigger
 * @fires change - `detail: { files }`
 */
export class nlcFileButton extends nlcElement {
  static override styles = css`
    :host {
      display: inline-block;
    }
    input {
      display: none;
    }
  `;
  static override properties = {
    accept: {},
    multiple: { type: Boolean },
    capture: {},
    disabled: { type: Boolean, reflect: true },
  };
  declare accept: string | undefined;
  declare multiple: boolean;
  declare capture: string | undefined;
  declare disabled: boolean;

  /** Last selected files. */
  files: File[] = [];

  constructor() {
    super();
    this.multiple = this.disabled = false;
  }

  /** Opens the system file picker (ignored while disabled). */
  open() {
    if (!this.disabled) this.renderRoot.querySelector("input")?.click();
  }

  override render() {
    return html`<slot @click=${this.open}></slot>
      <input
        type="file"
        accept=${ifDefined(this.accept)}
        capture=${ifDefined(this.capture)}
        ?multiple=${this.multiple}
        @change=${(e: Event) => {
          const input = e.target as HTMLInputElement;
          this.files = Array.from(input.files ?? []);
          input.value = "";
          this.emit("change", { files: this.files });
        }}
      />`;
  }
}

define("nlc-file-input", nlcFileInput);
define("nlc-file-button", nlcFileButton);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-file-input": nlcFileInput;
    "nlc-file-button": nlcFileButton;
  }
}
