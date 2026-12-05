import { html, unsafeCSS, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { base, define } from "../../core/nlc-element";
import { iconCheck } from "../../core/icons";
import {
  nlcCheckboxBase,
  nlcCheckboxGroupBase,
} from "../../core/checkbox-base";
import styles from "./chip.scss?inline";
import groupStyles from "./chip-group.scss?inline";

/**
 * Toggleable chip (a checkbox with a pill look). Same API as `nlc-checkbox`.
 *
 * Attributes: `checked`, `value`, `name`, `disabled`, `variant` (`outline|filled|light`),
 * `color`, `size`, `radius` (default `full`).
 *
 * @slot - Chip label
 * @slot icon - Icon shown when checked (default: check mark)
 * @csspart input / label / icon
 * @cssprop --nlc-chip-height / --nlc-chip-padding-x / --nlc-chip-radius / --nlc-accent
 * @fires change / input
 */
export class nlcChip extends nlcCheckboxBase {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcCheckboxBase.properties,
    variant: { reflect: true },
  };
  declare variant: "outline" | "filled" | "light";

  constructor() {
    super();
    this.variant = "outline";
  }

  override render() {
    return html`<input
        part="input"
        id=${this.fieldId}
        type="checkbox"
        .checked=${live(this.checked)}
        ?disabled=${this.disabled}
        ?required=${this.required}
        @change=${(e: Event) => {
          this.checked = (e.target as HTMLInputElement).checked;
          this.dispatchEvent(
            new Event("input", { bubbles: true, composed: true }),
          );
          this.dispatchEvent(
            new Event("change", { bubbles: true, composed: true }),
          );
        }}
      /><label part="label" for=${this.fieldId}
        ><span part="icon"><slot name="icon">${iconCheck}</slot></span
        ><slot></slot
      ></label>`;
  }
}

/**
 * Group of chips. Single selection by default; add `multiple` for many.
 * `value` is always an array of selected values (at most one without `multiple`).
 *
 * Attributes: everything from `nlc-checkbox-group` plus `multiple`.
 *
 * @slot - `nlc-chip` elements
 */
export class nlcChipGroup extends nlcCheckboxGroupBase {
  static override styles = [base, unsafeCSS(groupStyles)];
  static override properties = {
    ...nlcCheckboxGroupBase.properties,
    multiple: { type: Boolean },
  };
  declare multiple: boolean;

  constructor() {
    super();
    this.multiple = false;
    this.orientation = "horizontal";
    // Runs before the inherited listener: in single mode keep only the clicked chip.
    this.addEventListener(
      "change",
      (e) => {
        const chip = e.target as nlcChip;
        if (e.target === this || this.multiple || !chip.checked) return;
        for (const c of this.querySelectorAll<nlcChip>("nlc-chip"))
          if (c !== chip) c.checked = false;
      },
      { capture: true },
    );
  }

  protected override updated(changed: PropertyValues) {
    if (!this.multiple && this.value.length > 1)
      this.value = this.value.slice(-1);
    super.updated(changed);
  }
}

define("nlc-chip", nlcChip);
define("nlc-chip-group", nlcChipGroup);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-chip": nlcChip;
    "nlc-chip-group": nlcChipGroup;
  }
}
