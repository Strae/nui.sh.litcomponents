import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { base, define } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import { ClickAwayController } from "../../core/click-away";
import { showFloating } from "../../core/floating";
import { iconChevronDown, iconClose } from "../../core/icons";
import { findPath, type TreeNode } from "../../core/tree-utils";
import type { nlcTree } from "../tree/tree";
import "../tree/tree";
import "../pill/pill";
import styles from "./tree-select.scss?inline";
import { str } from "../../core/strings";

/**
 * Select whose options are a tree. Single: pick any node (or only leaves with
 * `leaves-only`). `multiple`: checkboxes with cascade, `value` = checked leaves.
 *
 * Attributes: all field attributes plus `data` (tree nodes), `value` (string, or JSON
 * array with `multiple`), `multiple`, `leaves-only`, `expanded` (JSON array),
 * `clearable`, `placeholder`, `max-dropdown-height`, `variant`, `radius`.
 *
 * @slot label / helper / error / left-section
 * @csspart root / label / wrapper / input / helper / error / dropdown / pill / clear
 * @fires change / input
 */
export class nlcTreeSelect extends nlcFormControl<string | string[]> {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    value: {
      converter: (v: string | null) => {
        if (v?.startsWith("[")) {
          try {
            return JSON.parse(v);
          } catch {
            /* plain */
          }
        }
        return v ?? "";
      },
    },
    data: { type: Array },
    multiple: { type: Boolean, reflect: true },
    leavesOnly: { type: Boolean, attribute: "leaves-only" },
    expanded: { type: Array },
    clearable: { type: Boolean },
    placeholder: {},
    maxDropdownHeight: { type: Number, attribute: "max-dropdown-height" },
    variant: { reflect: true },
    radius: { reflect: true },
    dropdownOpened: {
      type: Boolean,
      attribute: "dropdown-opened",
      reflect: true,
    },
  };
  declare data: TreeNode[];
  declare multiple: boolean;
  declare leavesOnly: boolean;
  declare expanded: string[];
  declare clearable: boolean;
  declare placeholder: string;
  declare maxDropdownHeight: number;
  declare variant: string;
  declare radius: string | undefined;
  declare dropdownOpened: boolean;

  #hide: ((animate?: boolean) => Promise<void>) | null = null;

  constructor() {
    super();
    this.value = "";
    this.data = [];
    this.multiple =
      this.leavesOnly =
      this.clearable =
      this.dropdownOpened =
        false;
    this.expanded = [];
    this.placeholder = "";
    this.maxDropdownHeight = 300;
    this.variant = "default";
    new ClickAwayController(this, () => (this.dropdownOpened = false));
  }

  /** Selected values as an array (works for single and multiple). */
  get values(): string[] {
    return Array.isArray(this.value)
      ? this.value
      : this.value
        ? [this.value]
        : [];
  }

  #label(value: string) {
    const path = findPath(this.data, value);
    return path?.at(-1)?.label ?? value;
  }

  /** Single: the value. Multiple: one entry per checked value under `name`. */
  protected override formValue() {
    if (!this.multiple) return (this.value as string) || null;
    if (!this.name) return null;
    const fd = new FormData();
    for (const v of this.values) fd.append(this.name, v);
    return fd;
  }

  /** Opens the dropdown with the ancestors of the selected nodes expanded and focuses the tree. */
  #open() {
    if (this.disabled || this.readonly) return;
    this.dropdownOpened = true;
    // Reveal the selected nodes.
    const toExpand = this.values.flatMap((v) =>
      (findPath(this.data, v) ?? []).slice(0, -1).map((n) => n.value),
    );
    this.expanded = [...new Set([...this.expanded, ...toExpand])];
    this.updateComplete.then(() =>
      this.renderRoot.querySelector<nlcTree>("nlc-tree")?.focus(),
    );
  }

  #close(refocus = true) {
    if (!this.dropdownOpened) return;
    this.dropdownOpened = false;
    if (refocus)
      this.renderRoot.querySelector<HTMLElement>(".control")?.focus();
  }

  /** Single selection from the tree; with `leaves-only`, parent nodes are not selectable. */
  #onTreeChange(e: CustomEvent<{ value: string }>) {
    e.stopPropagation();
    const v = e.detail.value;
    const node = findPath(this.data, v)?.at(-1);
    if (this.leavesOnly && node?.children?.length) return;
    this.commit(v, true);
    this.#close();
  }

  #onTreeCheck(e: CustomEvent<{ checked: string[] }>) {
    e.stopPropagation();
    this.commit([...e.detail.checked], true);
  }

  #onKey(e: KeyboardEvent) {
    if (["ArrowDown", "Enter", " "].includes(e.key) && !this.dropdownOpened) {
      e.preventDefault();
      this.#open();
    }
  }

  /** Escape closes and refocuses the field; Tab closes and lets focus move on. */
  #onDropdownKey(e: KeyboardEvent) {
    if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      this.#close(e.key === "Escape");
    }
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
        matchWidth: true,
        transition: "fade",
      });
    else if (this.#hide) {
      void this.#hide();
      this.#hide = null;
    }
  }

  override render() {
    const values = this.values;
    const shown = this.multiple
      ? html`<div class="values">
          ${
            values.length
              ? values.map(
                  (v) =>
                    html`<nlc-pill
                      part="pill"
                      size="xs"
                      ?with-remove-button=${!this.disabled}
                      @nlc-remove=${(e: Event) => {
                        e.stopPropagation();
                        this.commit(
                          values.filter((x) => x !== v),
                          true,
                        );
                      }}
                      >${this.#label(v)}</nlc-pill
                    >`,
                )
              : html`<span class="placeholder">${this.placeholder}</span>`
          }
        </div>`
      : nothing;
    const control = html`<div
      class="control"
      part="input"
      id=${this.fieldId}
      role="combobox"
      tabindex=${this.disabled ? -1 : 0}
      aria-haspopup="tree"
      aria-expanded=${this.dropdownOpened}
      aria-labelledby=${`${this.fieldId}-label ${this.fieldId}`}
      aria-describedby=${this.describedBy}
      aria-disabled=${this.disabled ? "true" : "false"}
      style=${this.multiple ? "display:contents" : "display:flex;align-items:center"}
      @click=${() => (this.dropdownOpened ? this.#close() : this.#open())}
      @keydown=${this.#onKey}
    >
      ${
        this.multiple
          ? shown
          : values.length
            ? this.#label(values[0]!)
            : html`<span class="placeholder">${this.placeholder}</span>`
      }
    </div>`;
    const right = html`${
        this.clearable && values.length && !this.disabled
          ? html`<button
              class="action"
              part="clear"
              type="button"
              aria-label=${str("clear")}
              @click=${(e: Event) => {
                e.stopPropagation();
                this.commit(this.multiple ? [] : "", true);
              }}
            >
              ${iconClose}
            </button>`
          : nothing
      }<span class="chevron">${iconChevronDown}</span>`;
    return html`${this.renderField(this.renderWrapper(control, right))}
      <div
        class="dropdown"
        part="dropdown"
        popover="manual"
        style=${`--_mh:${this.maxDropdownHeight}px`}
        @keydown=${this.#onDropdownKey}
      >
        <nlc-tree
          .data=${this.data}
          .expanded=${this.expanded}
          .value=${this.multiple ? [] : values}
          .checked=${this.multiple ? values : []}
          ?with-checkboxes=${this.multiple}
          label=${this.label}
          @change=${this.#onTreeChange}
          @nlc-check=${this.#onTreeCheck}
          @nlc-expand=${(e: CustomEvent<{ expanded: string[] }>) => (this.expanded = e.detail.expanded)}
        ></nlc-tree>
      </div>`;
  }
}

define("nlc-tree-select", nlcTreeSelect);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-tree-select": nlcTreeSelect;
  }
}
