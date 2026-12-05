import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define, nextId } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import styles from "./radio.scss?inline";
import groupStyles from "./radio-group.scss?inline";

/**
 * A radio option. Must be placed inside `nlc-radio-group`, which owns the value,
 * the form submission and keyboard navigation (arrows, roving tabindex).
 *
 * Attributes: `value`, `label`, `helper`, `disabled`, `color`, `size`, `label-position`.
 *
 * @slot label / helper
 * @csspart root / radio / label / helper
 * @cssprop --nlc-radio-border-color / --nlc-accent
 */
export class nlcRadio extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    value: {},
    label: {},
    helper: {},
    checked: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };
  declare value: string;
  declare label: string;
  declare helper: string;
  declare checked: boolean;
  declare disabled: boolean;

  #internals = this.attachInternals();
  #id = nextId("nlc-radio");

  constructor() {
    super();
    this.value = this.label = this.helper = "";
    this.checked = this.disabled = false;
    this.#internals.role = "radio";
    this.addEventListener("click", () => {
      if (!this.disabled) this.emit("nlc-radio-select");
    });
  }

  override willUpdate() {
    this.#internals.ariaChecked = String(this.checked);
    this.#internals.ariaDisabled = String(this.disabled);
    this.#internals.ariaLabel = this.label || null;
  }

  override render() {
    return html`<div class="body" part="root">
      <span class="inner"><span class="circle" part="radio"></span></span>
      <div class="labels">
        ${
          this.label || this.hasSlot("label")
            ? html`<span part="label" id=${this.#id}
                ><slot name="label">${this.label}</slot></span
              >`
            : nothing
        }
        ${
          this.helper || this.hasSlot("helper")
            ? html`<div part="helper">
                <slot name="helper">${this.helper}</slot>
              </div>`
            : nothing
        }
      </div>
    </div>`;
  }
}

/**
 * Radio group: holds the selected `value`, submits it under `name`, and handles keyboard
 * navigation like native radios (arrow keys move and select; Tab enters/leaves the group).
 *
 * Attributes: `name`, `value`, `label`, `helper`, `error`, `order`, `required`, `disabled`,
 * `orientation` (`vertical|horizontal`).
 *
 * @slot - `nlc-radio` elements
 * @slot label / helper / error
 * @csspart root / label / items / helper / error
 * @fires change / input
 */
export class nlcRadioGroup extends nlcFormControl {
  static override styles = [base, unsafeCSS(groupStyles)];
  static override properties = {
    ...nlcFormControl.properties,
    orientation: { reflect: true },
  };
  declare orientation: "vertical" | "horizontal";

  // Focus goes to the roving radio, not to the group itself.
  static override shadowRootOptions = {
    ...nlcElement.shadowRootOptions,
    delegatesFocus: false,
  };

  constructor() {
    super();
    this.orientation = "vertical";
    this.internals.role = "radiogroup";
    this.addEventListener("nlc-radio-select", (e) =>
      this.#select(e.target as nlcRadio),
    );
    this.addEventListener("keydown", this.#onKey);
  }

  get #radios() {
    return Array.from(this.querySelectorAll<nlcRadio>("nlc-radio"));
  }

  /** Selects an enabled radio (optionally focusing it), committing `input` + `change`. */
  #select(radio: nlcRadio, focus = false) {
    if (this.disabled || radio.disabled) return;
    if (focus) radio.focus();
    if (radio.value === this.value) return;
    this.commit(radio.value, true);
  }

  /** Arrow keys move and select (wrapping, skipping disabled radios); Space selects. */
  #onKey = (e: KeyboardEvent) => {
    const keys = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", " "];
    if (!keys.includes(e.key)) return;
    const radios = this.#radios.filter((r) => !r.disabled);
    const current = radios.indexOf(e.target as nlcRadio);
    if (current === -1) return;
    e.preventDefault();
    if (e.key === " ") return this.#select(radios[current]!);
    const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    const next = radios[(current + dir + radios.length) % radios.length]!;
    this.#select(next, true);
  };

  /** Focuses the checked radio, or the first enabled one. */
  override focus(options?: FocusOptions) {
    const radios = this.#radios.filter((r) => !r.disabled);
    (radios.find((r) => r.checked) ?? radios[0])?.focus(options);
  }

  protected override get validationTarget() {
    return this.#radios[0] ?? null;
  }

  /** Syncs `checked` / `disabled` to the radios and keeps exactly one in the tab order. */
  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    const radios = this.#radios;
    const focusable =
      radios.find((r) => r.value === this.value && !r.disabled) ??
      radios.find((r) => !r.disabled);
    for (const r of radios) {
      r.checked = r.value === this.value;
      if (this.disabled) r.disabled = true;
      r.tabIndex = r === focusable && !this.disabled ? 0 : -1;
    }
    this.internals.ariaLabel = this.label || null;
    this.internals.ariaRequired = String(this.required);
  }

  override render() {
    return this.renderField(
      html`<div part="items" @slotchange=${() => this.requestUpdate()}>
        <slot></slot>
      </div>`,
    );
  }
}

define("nlc-radio", nlcRadio);
define("nlc-radio-group", nlcRadioGroup);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-radio": nlcRadio;
    "nlc-radio-group": nlcRadioGroup;
  }
}
