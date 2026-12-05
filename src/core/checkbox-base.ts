import { html, nothing, type PropertyValues } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { nlcFormControl } from "./form-control";
import { iconCheck, iconMinus } from "./icons";

// Behavior of checkbox-like controls and their groups (no styles): shared by
// nlc-checkbox, nlc-switch, nlc-chip and their groups.

/** Checkbox behavior (no styles): see `nlc-checkbox` for the attributes. */
export class nlcCheckboxBase extends nlcFormControl {
  static override properties = {
    ...nlcFormControl.properties,
    checked: { type: Boolean, reflect: true },
    indeterminate: { type: Boolean, reflect: true },
  };
  declare checked: boolean;
  declare indeterminate: boolean;

  #defaultChecked = false;
  protected inputRole: string | undefined = undefined;

  constructor() {
    super();
    this.value = "on";
    this.checked = this.indeterminate = false;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#defaultChecked = this.hasAttribute("checked");
  }

  override formResetCallback() {
    this.checked = this.#defaultChecked;
    this._nativeError = "";
  }

  /** Restored state: any submitted value means the box was checked. */
  override formStateRestoreCallback(state: string | File | FormData | null) {
    this.checked = state != null;
  }

  protected override formValue() {
    return this.checked ? this.value : null;
  }

  protected override hasValue() {
    return this.checked;
  }

  /** Toggles the checked state like a user click. */
  toggle() {
    this.checked = !this.checked;
  }

  /** User toggle: clears `indeterminate` and re-dispatches `input` / `change` from the host. */
  #onChange(e: Event) {
    const input = e.target as HTMLInputElement;
    this.checked = input.checked;
    this.indeterminate = false;
    this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    // `indeterminate` exists only as a DOM property, not as an attribute.
    const input = this.renderRoot.querySelector("input");
    if (input) input.indeterminate = this.indeterminate;
  }

  /** Native checkbox plus icon; `nlc-switch` overrides it (with `inputRole="switch"`). */
  protected renderControl() {
    return html`<input
        part="input"
        id=${this.fieldId}
        type="checkbox"
        role=${ifDefined(this.inputRole)}
        .checked=${live(this.checked)}
        ?disabled=${this.disabled}
        ?required=${this.required}
        aria-invalid=${this.invalid ? "true" : "false"}
        aria-describedby=${this.describedBy}
        @change=${this.#onChange}
      /><span part="icon"
        ><slot name="icon"
          >${this.indeterminate ? iconMinus : iconCheck}</slot
        ></span
      >`;
  }

  override render() {
    const hasLabel = this.label || this.hasSlot("label");
    return html`<div class="root body" part="root">
      <span class="inner">${this.renderControl()}</span>
      <div class="labels">
        ${
          hasLabel
            ? html`<label part="label" for=${this.fieldId}
                ><slot name="label">${this.label}</slot></label
              >`
            : nothing
        }
        ${
          this.helper || this.hasSlot("helper")
            ? html`<div part="helper" id=${`${this.fieldId}-helper`}>
                <slot name="helper">${this.helper}</slot>
              </div>`
            : nothing
        }
        ${
          this.invalid
            ? html`<div part="error" id=${`${this.fieldId}-error`} role="alert">
                <slot name="error">${this.error || this._nativeError}</slot>
              </div>`
            : nothing
        }
      </div>
    </div>`;
  }
}

/** Group behavior (no styles): see `nlc-checkbox-group` for the attributes. */
export class nlcCheckboxGroupBase extends nlcFormControl<string[]> {
  static override properties = {
    ...nlcFormControl.properties,
    value: { type: Array },
    orientation: { reflect: true },
  };
  declare orientation: "vertical" | "horizontal";

  #defaultGroupValue: string[] = [];

  constructor() {
    super();
    this.value = [];
    this.orientation = "vertical";
    this.internals.role = "group";
    this.addEventListener("change", this.#onChildChange);
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#defaultGroupValue = [...this.value];
  }

  /** Checkbox-like descendants with a `value` (any element exposing `checked`). */
  get #items() {
    return Array.from(this.querySelectorAll<nlcCheckboxBase>("[value]")).filter(
      (el) => "checked" in el,
    );
  }

  /** A child's `change` is swallowed and re-fired by the group with the new value array. */
  #onChildChange = (e: Event) => {
    if (e.target === this) return;
    e.stopPropagation();
    this.value = this.#items.filter((i) => i.checked).map((i) => i.value);
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  };

  override formResetCallback() {
    this.value = [...this.#defaultGroupValue];
    this._nativeError = "";
  }

  /** One form entry per checked value under `name` (nothing without a name). */
  protected override formValue() {
    if (!this.name) return null;
    const fd = new FormData();
    for (const v of this.value) fd.append(this.name, v);
    return fd;
  }

  protected override get validationTarget() {
    return this.#items[0] ?? null;
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    // The group value is the source of truth: push it down to the children.
    for (const item of this.#items) {
      item.checked = this.value.includes(item.value);
      if (changed.has("disabled") && this.disabled) item.disabled = true;
    }
    this.internals.ariaLabel = this.label || null;
  }

  override render() {
    return this.renderField(
      html`<div part="items" @slotchange=${() => this.requestUpdate()}>
        <slot></slot>
      </div>`,
    );
  }
}
