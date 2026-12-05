import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { nlcElement, nextId } from "./nlc-element";

let focusTaken = false;

export type FieldPart = "label" | "input" | "helper" | "error";
const PARTS: FieldPart[] = ["label", "input", "helper", "error"];

/**
 * Base class for form-associated controls (participates in `<form>`, validation, reset,
 * `fieldset[disabled]`). Field-like controls also get `renderField()`, which lays out
 * label / input / helper / error in the order given by the `order` attribute, each part
 * replaceable through a slot of the same name, plus a `badge` slot next to the label.
 */
export class nlcFormControl<V = string> extends nlcElement {
  static formAssociated = true;
  static override shadowRootOptions = {
    ...nlcElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties = {
    name: { reflect: true },
    value: {},
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    label: {},
    helper: {},
    error: {},
    order: {},
    size: { reflect: true },
    _nativeError: { state: true },
  };

  declare name: string;
  declare value: V;
  declare disabled: boolean;
  declare required: boolean;
  declare readonly: boolean;
  /** Label text (or use the `label` slot). */
  declare label: string;
  /** Helper/description text (or use the `helper` slot). */
  declare helper: string;
  /** Error message: marks the control invalid (visual + aria), does not block submit. */
  declare error: string;
  /** Space-separated order of the parts, default `"label input helper error"`. */
  declare order: string;
  declare size: "xs" | "sm" | "md" | "lg" | "xl";
  /** Native validation message shown after a failed submit. */
  declare _nativeError: string;

  protected readonly internals = this.attachInternals();
  protected readonly fieldId = nextId("nlc-field");
  #defaultValue: string | null = null;

  constructor() {
    super();
    this.name = "";
    this.value = "" as V;
    this.disabled = this.required = this.readonly = false;
    this.label = this.helper = this.error = "";
    this.order = PARTS.join(" ");
    this.size = "md";
    this._nativeError = "";
    this.addEventListener("invalid", (e) => {
      // Native validation bubbles nothing visible inside shadow DOM: show it in the error part.
      e.preventDefault();
      this._nativeError = this.internals.validationMessage;
      // Only the first invalid control of a submit gets focus (events fire synchronously).
      if (!focusTaken) {
        focusTaken = true;
        this.focus();
        queueMicrotask(() => (focusTaken = false));
      }
    });
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#defaultValue ??= this.getAttribute("value");
  }

  // ---- Form-associated callbacks -------------------------------------------------------

  /** Called by the browser when an ancestor `<fieldset disabled>` toggles. */
  formDisabledCallback(disabled: boolean) {
    this.disabled = disabled;
  }

  /** Form reset: restores the initial `value` attribute and clears the native error. */
  formResetCallback() {
    this.value = (this.#defaultValue ?? "") as V;
    this._nativeError = "";
  }

  /** Back/forward cache and autofill restore; only string states map back to `value`. */
  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state === "string") this.value = state as V;
  }

  // ---- Public validation API (mirrors native inputs) ------------------------------------

  get form() {
    return this.internals.form;
  }
  get validity() {
    return this.internals.validity;
  }
  get validationMessage() {
    return this.internals.validationMessage;
  }
  get willValidate() {
    return this.internals.willValidate;
  }
  checkValidity() {
    return this.internals.checkValidity();
  }
  reportValidity() {
    return this.internals.reportValidity();
  }
  setCustomValidity(message: string) {
    this.#customMessage = message;
    this.updateValidity();
  }
  #customMessage = "";

  // ---- Hooks for subclasses ------------------------------------------------------------

  /** Value submitted with the form. Override for non-string values. */
  protected formValue(): string | File | FormData | null {
    return this.value == null ? null : String(this.value);
  }

  /** Native element whose validity is mirrored (and used as anchor for the bubble). */
  protected get validationTarget(): HTMLElement | null {
    return this.renderRoot?.querySelector?.("[part~=input]") ?? null;
  }

  /**
   * Recomputes validity. Precedence: a `setCustomValidity()` message, then the native
   * `validationTarget`'s own validity, then the `required` check through `hasValue()`.
   * A valid result also clears the native error shown after a failed submit.
   */
  protected updateValidity() {
    const target = this.validationTarget as
      | (HTMLElement & { validity?: ValidityState; validationMessage?: string })
      | null;
    if (this.#customMessage) {
      this.internals.setValidity(
        { customError: true },
        this.#customMessage,
        target ?? undefined,
      );
    } else if (target?.validity && !target.validity.valid) {
      this.internals.setValidity(
        target.validity,
        target.validationMessage,
        target,
      );
    } else if (this.required && !this.hasValue()) {
      this.internals.setValidity(
        { valueMissing: true },
        "Compila questo campo.",
        target ?? undefined,
      );
    } else {
      this.internals.setValidity({});
    }
    if (this.internals.validity.valid) this._nativeError = "";
  }

  /** Used by the default `required` check for controls without a native input. */
  protected hasValue() {
    const v = this.value as unknown;
    return Array.isArray(v) ? v.length > 0 : v !== "" && v != null;
  }

  /** After every render: syncs the submitted value, validity and `data-invalid`. */
  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.internals.setFormValue(this.formValue());
    this.updateValidity();
    this.toggleAttribute("data-invalid", this.invalid);
  }

  /** Call from subclasses on user input: updates value and fires native-like events. */
  protected commit(value: V, change = false) {
    this.value = value;
    this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    if (change)
      this.dispatchEvent(
        new Event("change", { bubbles: true, composed: true }),
      );
  }

  /** Enter in a single-line field submits the owning form, like native inputs. */
  protected submitOnEnter(e: KeyboardEvent) {
    if (e.key === "Enter" && !e.isComposing)
      this.internals.form?.requestSubmit();
  }

  // ---- Field layout --------------------------------------------------------------------

  /** True when an `error` is set or a native validation message is showing. */
  get invalid() {
    return !!this.error || !!this._nativeError;
  }

  /** `aria-describedby` for the control: ids of the helper and error parts, if rendered. */
  protected get describedBy() {
    const ids = [];
    if (this.helper || this.hasSlot("helper"))
      ids.push(`${this.fieldId}-helper`);
    if (this.invalid || this.hasSlot("error"))
      ids.push(`${this.fieldId}-error`);
    return ids.join(" ") || nothing;
  }

  /**
   * Renders label / input / helper / error in `order`.
   * `input` is the control template (usually wrapped by `renderWrapper`).
   */
  protected renderField(input: TemplateResult, labelFor = this.fieldId) {
    const label =
      this.label || this.hasSlot("label")
        ? html`<label
            part="label"
            for=${labelFor}
            id=${`${this.fieldId}-label`}
            class=${this.required ? "required" : ""}
            ><slot name="label">${this.label}</slot></label
          >`
        : nothing;
    const parts: Record<FieldPart, unknown> = {
      // A `badge` slot (e.g. "Auto-generated") sits at the end of the label row.
      label: this.hasSlot("badge")
        ? html`<div class="label-row" part="label-row">
            ${label}<slot name="badge"></slot>
          </div>`
        : label,
      input,
      helper:
        this.helper || this.hasSlot("helper")
          ? html`<div part="helper" id=${`${this.fieldId}-helper`}>
              <slot name="helper">${this.helper}</slot>
            </div>`
          : nothing,
      error:
        this.invalid || this.hasSlot("error")
          ? html`<div
              part="error"
              id=${`${this.fieldId}-error`}
              role="alert"
              ?hidden=${!this.invalid}
            >
              <slot name="error">${this.error || this._nativeError}</slot>
            </div>`
          : nothing,
    };
    const order = this.order
      .split(/\s+/)
      .filter((p): p is FieldPart => p in parts);
    // Parts left out of `order` are appended, so nothing silently disappears.
    for (const p of PARTS) if (!order.includes(p)) order.push(p);
    return html`<div class="root" part="root">
      ${order.map((p) => parts[p])}
    </div>`;
  }

  /** Box with left/right sections around a native control. */
  protected renderWrapper(control: TemplateResult, extraRight?: unknown) {
    return html`<div class="wrapper" part="wrapper">
      <slot name="left-section"></slot>
      ${control}
      <slot name="right-section"></slot>
      ${extraRight ?? nothing}
    </div>`;
  }
}
