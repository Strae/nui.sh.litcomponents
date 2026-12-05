import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { base, define, nextId } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import { ClickAwayController } from "../../core/click-away";
import { showFloating } from "../../core/floating";
import {
  iconCheck,
  iconChevronDown,
  iconChevronRight,
  iconClose,
} from "../../core/icons";
import { findPath, type TreeNode } from "../../core/tree-utils";
import styles from "./cascader.scss?inline";
import { str } from "../../core/strings";

/**
 * Hierarchical select with one menu column per level (e.g. country → region → city).
 * Keyboard: ↑/↓ in a column, → or Enter opens the next level, ← goes back,
 * Enter on a leaf selects it, Esc closes.
 *
 * Attributes: all field attributes plus `data` (tree nodes), `value` (selected node
 * value), `change-on-select` (allow picking non-leaf nodes), `expand-trigger`
 * (`click|hover`), `separator` (label separator, default ` / `), `clearable`,
 * `placeholder`, `max-dropdown-height`, `variant`, `radius`.
 * Property `path` gives the selected nodes from the root.
 *
 * @slot label / helper / error / left-section
 * @csspart root / label / wrapper / input / helper / error / dropdown / column / option / clear
 * @cssprop --nlc-cascader-column-width (160px)
 * @fires change / input
 */
export class nlcCascader extends nlcFormControl {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    data: { type: Array },
    changeOnSelect: { type: Boolean, attribute: "change-on-select" },
    expandTrigger: { attribute: "expand-trigger" },
    separator: {},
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
    _open: { state: true },
    _col: { state: true },
  };
  declare data: TreeNode[];
  declare changeOnSelect: boolean;
  declare expandTrigger: "click" | "hover";
  declare separator: string;
  declare clearable: boolean;
  declare placeholder: string;
  declare maxDropdownHeight: number;
  declare variant: string;
  declare radius: string | undefined;
  declare dropdownOpened: boolean;
  /** Values of the open node in each column. */
  declare _open: string[];
  /** Keyboard column. */
  declare _col: number;

  #hide: ((animate?: boolean) => Promise<void>) | null = null;
  #id = nextId("nlc-cascader");

  constructor() {
    super();
    this.data = [];
    this.changeOnSelect = this.clearable = this.dropdownOpened = false;
    this.expandTrigger = "click";
    this.separator = " / ";
    this.placeholder = "";
    this.maxDropdownHeight = 280;
    this.variant = "default";
    this._open = [];
    this._col = 0;
    new ClickAwayController(this, () => (this.dropdownOpened = false));
  }

  /** Selected node and its ancestors. */
  get path(): TreeNode[] {
    return this.value ? (findPath(this.data, this.value) ?? []) : [];
  }

  /** Root column plus one column per open node that has children. */
  #columns(): TreeNode[][] {
    const cols = [this.data];
    let level = this.data;
    for (const v of this._open) {
      const node = level.find((n) => n.value === v);
      if (!node?.children?.length) break;
      cols.push(node.children);
      level = node.children;
    }
    return cols;
  }

  /** Opens on the selected path (keyboard column = its last level), else the first enabled root. */
  #open() {
    if (this.disabled || this.readonly) return;
    this._open = this.path.map((n) => n.value);
    this._col = Math.max(0, this._open.length - 1);
    if (!this._open.length && this.data[0])
      this._open = [this.data.find((n) => !n.disabled)?.value ?? ""];
    this.dropdownOpened = true;
  }

  #close() {
    this.dropdownOpened = false;
  }

  /** Opens `node` in column `col`, collapsing the deeper columns. */
  #hover(col: number, node: TreeNode) {
    if (node.disabled) return;
    this._open = [...this._open.slice(0, col), node.value];
    this._col = col;
  }

  /**
   * A leaf commits the value, closes and refocuses the control; a branch moves the keyboard
   * to the next column (and also commits with `change-on-select`).
   */
  #choose(col: number, node: TreeNode) {
    if (node.disabled) return;
    this.#hover(col, node);
    const leaf = !node.children?.length;
    if (leaf || this.changeOnSelect) this.commit(node.value, true);
    if (leaf) {
      this.#close();
      this.renderRoot.querySelector<HTMLElement>(".control")?.focus();
    } else this._col = col + 1;
  }

  /**
   * Closed: ArrowDown / Enter / Space open. Open: Up/Down cycle the enabled nodes of the
   * current column, Right enters the children, Left goes back a column, Enter chooses
   * (and on a branch opens its first child), Escape and Tab close.
   */
  #onKey(e: KeyboardEvent) {
    if (!this.dropdownOpened) {
      if (["ArrowDown", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        this.#open();
      }
      return;
    }
    const cols = this.#columns();
    const col = Math.min(this._col, cols.length - 1);
    const items = cols[col]!.filter((n) => !n.disabled);
    const cur = items.findIndex((n) => n.value === this._open[col]);
    const node = items[cur];
    let handled = true;
    switch (e.key) {
      case "ArrowDown":
        this.#hover(col, items[(cur + 1) % items.length]!);
        break;
      case "ArrowUp":
        this.#hover(col, items[(cur - 1 + items.length) % items.length]!);
        break;
      case "ArrowRight":
        if (node?.children?.length) {
          const first = node.children.find((n) => !n.disabled);
          if (first)
            this._open = [...this._open.slice(0, col + 1), first.value];
          this._col = col + 1;
        }
        break;
      case "ArrowLeft":
        if (col > 0) {
          this._open = this._open.slice(0, col);
          this._col = col - 1;
        }
        break;
      case "Enter":
        if (node) this.#choose(col, node);
        if (node?.children?.length) {
          const first = node.children.find((n) => !n.disabled);
          if (first)
            this._open = [...this._open.slice(0, col + 1), first.value];
        }
        break;
      case "Escape":
        this.#close();
        break;
      case "Tab":
        this.#close();
        handled = false;
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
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
    const labels = this.path
      .map((n) => n.label ?? n.value)
      .join(this.separator);
    const activeId =
      this.dropdownOpened && this._open[this._col]
        ? `${this.#id}-${this._col}-${this._open[this._col]}`
        : "";
    const control = html`<div
      class="control"
      part="input"
      id=${this.fieldId}
      role="combobox"
      tabindex=${this.disabled ? -1 : 0}
      aria-expanded=${this.dropdownOpened}
      aria-controls=${`${this.#id}-0`}
      aria-activedescendant=${activeId || nothing}
      aria-labelledby=${`${this.fieldId}-label ${this.fieldId}`}
      aria-describedby=${this.describedBy}
      @click=${() => (this.dropdownOpened ? this.#close() : this.#open())}
      @keydown=${this.#onKey}
    >
      ${labels || html`<span class="placeholder">${this.placeholder}</span>`}
    </div>`;
    const right = html`${
        this.clearable && this.value && !this.disabled
          ? html`<button
              class="action"
              part="clear"
              type="button"
              aria-label=${str("clear")}
              @click=${(e: Event) => {
                e.stopPropagation();
                this.commit("", true);
              }}
            >
              ${iconClose}
            </button>`
          : nothing
      }<span class="chevron">${iconChevronDown}</span>`;
    const selected = new Set(this.path.map((n) => n.value));
    return html`${this.renderField(this.renderWrapper(control, right))}
      <div
        class="dropdown"
        part="dropdown"
        popover="manual"
        style=${`--_mh:${this.maxDropdownHeight}px`}
        @pointerdown=${(e: Event) => e.preventDefault()}
      >
        ${this.#columns().map(
          (nodes, col) =>
            html`<div
              class="column"
              part="column"
              role="listbox"
              id=${`${this.#id}-${col}`}
            >
              ${nodes.map((node) => {
                const has = !!node.children?.length;
                const open = this._open[col] === node.value;
                return html`<div
                  class="option"
                  part="option"
                  role="option"
                  id=${`${this.#id}-${col}-${node.value}`}
                  aria-selected=${selected.has(node.value) ? "true" : "false"}
                  aria-expanded=${has ? String(open) : nothing}
                  aria-disabled=${node.disabled ? "true" : "false"}
                  ?data-active=${open && this._col === col}
                  @click=${() => this.#choose(col, node)}
                  @pointerenter=${() => this.expandTrigger === "hover" && has && this.#hover(col, node)}
                >
                  <span class="check" aria-hidden="true"
                    >${selected.has(node.value) && !has ? iconCheck : nothing}</span
                  >
                  <span class="option-label">${node.label ?? node.value}</span>
                  ${has ? html`<span class="next">${iconChevronRight}</span>` : nothing}
                </div>`;
              })}
            </div>`,
        )}
      </div>`;
  }
}

define("nlc-cascader", nlcCascader);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-cascader": nlcCascader;
  }
}
