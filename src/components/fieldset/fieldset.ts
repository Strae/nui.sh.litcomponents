import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./fieldset.scss?inline";

/**
 * Groups related fields under a legend. `disabled` disables every nested form control
 * (native and nlc), and restores only those it disabled itself.
 *
 * Attributes: `legend`, `variant` (`default|filled|unstyled`), `radius`, `disabled`.
 *
 * @slot - Fields
 * @slot legend - Legend content (overrides `legend`)
 * @csspart fieldset / legend / content
 * @cssprop --nlc-fieldset-padding / --nlc-fieldset-gap / --nlc-fieldset-bg / --nlc-fieldset-radius
 */
export class nlcFieldset extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    legend: {},
    variant: { reflect: true },
    disabled: { type: Boolean, reflect: true },
  };
  declare legend: string;
  declare variant: "default" | "filled" | "unstyled";
  declare disabled: boolean;

  #disabledByUs = new WeakSet<Element>();

  constructor() {
    super();
    this.legend = "";
    this.variant = "default";
    this.disabled = false;
  }

  /** Descendants with a `disabled` property (native and nlc controls), except `<option>`. */
  #controls() {
    return Array.from(
      this.querySelectorAll<HTMLElement & { disabled: boolean }>("*"),
    ).filter((el) => "disabled" in el && !(el instanceof HTMLOptionElement));
  }

  /**
   * Propagates `disabled` to the slotted controls, remembering which ones it disabled so
   * that re-enabling never enables a control that was disabled on its own.
   */
  protected override updated(changed: PropertyValues) {
    if (
      !changed.has("disabled") ||
      (changed.get("disabled") === undefined && !this.disabled)
    )
      return;
    for (const el of this.#controls()) {
      if (this.disabled && !el.disabled) {
        el.disabled = true;
        this.#disabledByUs.add(el);
      } else if (!this.disabled && this.#disabledByUs.has(el)) {
        el.disabled = false;
        this.#disabledByUs.delete(el);
      }
    }
  }

  override render() {
    return html`<fieldset part="fieldset" ?disabled=${this.disabled}>
      ${
        this.legend || this.hasSlot("legend")
          ? html`<legend part="legend">
              <slot name="legend">${this.legend}</slot>
            </legend>`
          : nothing
      }
      <div class="content" part="content"><slot></slot></div>
    </fieldset>`;
  }
}

define("nlc-fieldset", nlcFieldset);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-fieldset": nlcFieldset;
  }
}
