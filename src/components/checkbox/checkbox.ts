import { unsafeCSS } from "lit";
import { base, define } from "../../core/nlc-element";
import {
  nlcCheckboxBase,
  nlcCheckboxGroupBase,
} from "../../core/checkbox-base";
import styles from "./checkbox.scss?inline";
import groupStyles from "./checkbox-group.scss?inline";

/**
 * Checkbox built on a native `<input type="checkbox">` (native semantics and keyboard).
 * Submits `value` (default `"on"`) when checked.
 *
 * Attributes: `checked`, `indeterminate`, `value`, `name`, `label`, `helper`, `error`,
 * `required`, `disabled`, `color`, `size` (`xs..xl`), `label-position` (`right|left`).
 *
 * @slot label / helper / error - Replace the corresponding text
 * @slot icon - Custom check icon
 * @csspart root / input / icon / label / helper / error
 * @cssprop --nlc-checkbox-radius / --nlc-checkbox-border-color / --nlc-accent
 * @fires change / input
 */
export class nlcCheckbox extends nlcCheckboxBase {
  static override styles = [base, unsafeCSS(styles)];
}

/**
 * Groups checkboxes (or switches) with a shared label/helper/error. Its `value` is the
 * array of checked children's values; it submits one form entry per value under `name`.
 * Children should not have their own `name`.
 *
 * Attributes: `name`, `label`, `helper`, `error`, `order`, `required` (at least one),
 * `disabled`, `orientation` (`vertical|horizontal`), `value` (JSON array).
 *
 * @slot - Checkboxes / switches
 * @slot label / helper / error
 * @csspart root / label / items / helper / error
 * @fires change - When the selection changes
 */
export class nlcCheckboxGroup extends nlcCheckboxGroupBase {
  static override styles = [base, unsafeCSS(groupStyles)];
}

define("nlc-checkbox", nlcCheckbox);
define("nlc-checkbox-group", nlcCheckboxGroup);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-checkbox": nlcCheckbox;
    "nlc-checkbox-group": nlcCheckboxGroup;
  }
}
