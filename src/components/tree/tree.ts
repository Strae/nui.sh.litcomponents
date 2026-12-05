import { html, nothing, unsafeCSS, type TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import { styleMap } from "lit/directives/style-map.js";
import { nlcElement, base, define } from "../../core/nlc-element";
import { iconChevronRight } from "../../core/icons";
import {
  leafValues,
  type TreeNode,
  type TreeNodeState,
} from "../../core/tree-utils";
import styles from "./tree.scss?inline";

export { findPath, leafValues } from "../../core/tree-utils";
export type { TreeNode, TreeNodeState } from "../../core/tree-utils";

/** Array attributes: a JSON array, a single JSON value, or a comma-separated list. */
const jsonArray = {
  fromAttribute: (v: string | null) => {
    if (!v) return [];
    try {
      const p = JSON.parse(v);
      return Array.isArray(p) ? p : [p];
    } catch {
      return v.split(",").map((s) => s.trim());
    }
  },
  toAttribute: (v: string[]) => JSON.stringify(v),
};

/**
 * Hierarchical list (WAI-ARIA tree): ↑/↓ move, → expand / go to first child,
 * ← collapse / go to parent, Home/End, Enter/Space select (or check), `*` expands siblings,
 * typing jumps to a node.
 *
 * Attributes: `data` (JSON `[{ value, label, disabled, children }]`), `expanded` (JSON
 * array of values), `selectable` (`single|multiple|none`, default `single`), `value`
 * (selected value; JSON array when multiple), `with-checkboxes` + `checked` (JSON array
 * of leaf values; parents show checked/indeterminate), `expand-on-click` (default true),
 * `color`, `label` (aria-label).
 * Property `renderNode: (node, state) => TemplateResult` replaces a node's label content.
 *
 * @csspart node / chevron / checkbox / label (each node row; also `node-selected`)
 * @cssprop --nlc-tree-indent (20px) / --nlc-accent
 * @fires change - Selection changed, `detail: { value }`
 * @fires nlc-check - Checked leaves changed, `detail: { checked }`
 * @fires nlc-expand - Expanded nodes changed, `detail: { expanded }`
 */
export class nlcTree extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    data: { type: Array },
    expanded: { converter: jsonArray },
    selectable: {},
    value: { converter: jsonArray },
    withCheckboxes: { type: Boolean, attribute: "with-checkboxes" },
    checked: { converter: jsonArray },
    expandOnClick: {
      attribute: "expand-on-click",
      converter: (v: string | null) => v !== "false",
    },
    label: {},
    renderNode: { attribute: false },
    _focused: { state: true },
  };
  declare data: TreeNode[];
  declare expanded: string[];
  declare selectable: "single" | "multiple" | "none";
  declare value: string[];
  declare withCheckboxes: boolean;
  declare checked: string[];
  declare expandOnClick: boolean;
  declare label: string;
  declare renderNode:
    ((node: TreeNode, state: TreeNodeState) => TemplateResult) | undefined;
  declare _focused: string;

  #typed = "";
  #typedTimer = 0;

  constructor() {
    super();
    this.data = [];
    this.expanded = [];
    this.selectable = "single";
    this.value = [];
    this.withCheckboxes = false;
    this.checked = [];
    this.expandOnClick = true;
    this.label = "";
    this._focused = "";
  }

  // ---- Public API -----------------------------------------------------------------------

  /** Expands a node (fires `nlc-expand` when it changes). */
  expand(value: string) {
    if (!this.expanded.includes(value))
      this.#setExpanded([...this.expanded, value]);
  }

  /** Collapses a node (fires `nlc-expand`). */
  collapse(value: string) {
    this.#setExpanded(this.expanded.filter((v) => v !== value));
  }

  /** Expands or collapses a node. */
  toggleExpanded(value: string) {
    if (this.expanded.includes(value)) this.collapse(value);
    else this.expand(value);
  }

  /** Expands every node that has children (fires `nlc-expand`). */
  expandAll() {
    const all: string[] = [];
    const walk = (ns: TreeNode[]) =>
      ns.forEach(
        (n) => n.children?.length && (all.push(n.value), walk(n.children)),
      );
    walk(this.data);
    this.#setExpanded(all);
  }

  /** Collapses every node (fires `nlc-expand`). */
  collapseAll() {
    this.#setExpanded([]);
  }

  /** Moves keyboard focus into the tree (selected or first node). */
  override focus() {
    const v = this.value[0] ?? this._focused ?? this.#visible()[0]?.node.value;
    this._focused = v ?? "";
    this.updateComplete.then(() => this.#itemEl(this._focused)?.focus());
  }

  // ---- Internals ------------------------------------------------------------------------

  #setExpanded(values: string[]) {
    this.expanded = values;
    this.emit("nlc-expand", { expanded: values });
  }

  /** Visible nodes in display order with their parent value. */
  #visible() {
    const out: { node: TreeNode; parent?: TreeNode; level: number }[] = [];
    const walk = (ns: TreeNode[], level: number, parent?: TreeNode) => {
      for (const n of ns) {
        out.push({ node: n, parent, level });
        if (n.children?.length && this.expanded.includes(n.value))
          walk(n.children, level + 1, n);
      }
    };
    walk(this.data, 0);
    return out;
  }

  #itemEl(value: string) {
    return this.renderRoot.querySelector<HTMLElement>(
      `li[data-value="${CSS.escape(value)}"]`,
    );
  }

  #focus(value: string) {
    this._focused = value;
    this.#itemEl(value)?.focus();
  }

  /** Single: replaces the selection; multiple: toggles the node. Fires `change`. */
  #select(node: TreeNode) {
    if (node.disabled || this.selectable === "none") return;
    if (this.selectable === "multiple")
      this.value = this.value.includes(node.value)
        ? this.value.filter((v) => v !== node.value)
        : [...this.value, node.value];
    else this.value = [node.value];
    this.emit("change", {
      value: this.selectable === "multiple" ? this.value : this.value[0],
    });
  }

  /** Derived from the checked leaves: all → checked, some → indeterminate. */
  #checkState(node: TreeNode) {
    const leaves = leafValues(node);
    const n = leaves.filter((l) => this.checked.includes(l)).length;
    return {
      checked: n === leaves.length,
      indeterminate: n > 0 && n < leaves.length,
    };
  }

  /** Checks or unchecks all leaves under the node (only leaves are stored in `checked`). */
  #toggleCheck(node: TreeNode) {
    if (node.disabled) return;
    const leaves = leafValues(node);
    const { checked } = this.#checkState(node);
    this.checked = checked
      ? this.checked.filter((v) => !leaves.includes(v))
      : [...new Set([...this.checked, ...leaves])];
    this.emit("nlc-check", { checked: this.checked });
  }

  #activate(node: TreeNode) {
    if (this.withCheckboxes) this.#toggleCheck(node);
    else this.#select(node);
  }

  /**
   * The chevron only toggles; a row click also toggles with `expand-on-click`, and selects
   * (or checks) the node, except parent rows with checkboxes, which only expand.
   */
  #onClick(e: MouseEvent, node: TreeNode) {
    e.stopPropagation();
    this._focused = node.value;
    if ((e.target as Element).closest("[part~=chevron]"))
      return this.toggleExpanded(node.value);
    if (node.children?.length && this.expandOnClick)
      this.toggleExpanded(node.value);
    if (!this.withCheckboxes || !node.children?.length) this.#activate(node);
  }

  /**
   * WAI-ARIA tree keyboard over the visible nodes (see the class doc). Printable keys build
   * a type-ahead prefix (reset after 500 ms) matched from the node after the focused one.
   */
  #onKey = (e: KeyboardEvent) => {
    const items = this.#visible();
    const i = items.findIndex((it) => it.node.value === this._focused);
    const cur = items[i];
    if (!cur) return;
    const { node, parent } = cur;
    const has = !!node.children?.length;
    const open = this.expanded.includes(node.value);
    let handled = true;
    switch (e.key) {
      case "ArrowDown":
        if (items[i + 1]) this.#focus(items[i + 1]!.node.value);
        break;
      case "ArrowUp":
        if (items[i - 1]) this.#focus(items[i - 1]!.node.value);
        break;
      case "ArrowRight":
        if (has && !open) this.expand(node.value);
        else if (has)
          this.updateComplete.then(() => this.#focus(node.children![0]!.value));
        break;
      case "ArrowLeft":
        if (has && open) this.collapse(node.value);
        else if (parent) this.#focus(parent.value);
        break;
      case "Home":
        this.#focus(items[0]!.node.value);
        break;
      case "End":
        this.#focus(items.at(-1)!.node.value);
        break;
      case "Enter":
      case " ":
        this.#activate(node);
        break;
      case "*": {
        const siblings = (parent?.children ?? this.data).filter(
          (n) => n.children?.length,
        );
        this.#setExpanded([
          ...new Set([...this.expanded, ...siblings.map((n) => n.value)]),
        ]);
        break;
      }
      default:
        handled = false;
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          clearTimeout(this.#typedTimer);
          this.#typed += e.key.toLowerCase();
          this.#typedTimer = window.setTimeout(() => (this.#typed = ""), 500);
          const order = [...items.slice(i + 1), ...items.slice(0, i + 1)];
          const hit = order.find((it) =>
            (it.node.label ?? it.node.value)
              .toLowerCase()
              .startsWith(this.#typed),
          );
          if (hit) this.#focus(hit.node.value);
        }
    }
    if (handled) e.preventDefault();
  };

  /** Recursive `treeitem` rows; only the focused node is tabbable (roving tabindex). */
  #renderNodes(nodes: TreeNode[], level: number): TemplateResult {
    return html`${nodes.map((node) => {
      const has = !!node.children?.length;
      const expanded = has && this.expanded.includes(node.value);
      const selected = this.value.includes(node.value);
      const cs = this.withCheckboxes
        ? this.#checkState(node)
        : { checked: false, indeterminate: false };
      const state: TreeNodeState = {
        level,
        expanded,
        selected,
        hasChildren: has,
        ...cs,
      };
      return html`<li
        role="treeitem"
        data-value=${node.value}
        aria-level=${level + 1}
        aria-expanded=${has ? String(expanded) : nothing}
        aria-selected=${this.selectable !== "none" && !this.withCheckboxes ? String(selected) : nothing}
        aria-checked=${this.withCheckboxes ? (cs.indeterminate ? "mixed" : String(cs.checked)) : nothing}
        aria-disabled=${node.disabled ? "true" : nothing}
        tabindex=${node.value === this._focused ? 0 : -1}
        @focus=${(e: FocusEvent) => {
          e.stopPropagation();
          this._focused = node.value;
        }}
      >
        <div
          part=${selected ? "node node-selected" : "node"}
          style=${styleMap({ "--_level": String(level) })}
          @click=${(e: MouseEvent) => this.#onClick(e, node)}
        >
          ${has ? html`<span part="chevron">${iconChevronRight}</span>` : html`<span class="spacer"></span>`}
          ${
            this.withCheckboxes
              ? html`<input
                  type="checkbox"
                  part="checkbox"
                  tabindex="-1"
                  aria-hidden="true"
                  .checked=${live(cs.checked)}
                  .indeterminate=${cs.indeterminate}
                  ?disabled=${node.disabled}
                  @click=${(e: Event) => {
                    e.stopPropagation();
                    this.#toggleCheck(node);
                  }}
                />`
              : nothing
          }
          <span part="label"
            >${this.renderNode ? this.renderNode(node, state) : (node.label ?? node.value)}</span
          >
        </div>
        ${
          expanded
            ? html`<ul role="group">
                ${this.#renderNodes(node.children!, level + 1)}
              </ul>`
            : nothing
        }
      </li>`;
    })}`;
  }

  override willUpdate() {
    // Keep a focusable node (roving tabindex).
    const visible = this.#visible();
    if (!visible.some((v) => v.node.value === this._focused))
      this._focused =
        visible.find((v) => this.value.includes(v.node.value))?.node.value ??
        visible[0]?.node.value ??
        "";
  }

  override render() {
    const labelColor = this.getAttribute("color");
    return html`<ul
      role="tree"
      aria-label=${this.label || nothing}
      aria-multiselectable=${this.selectable === "multiple" || this.withCheckboxes ? "true" : nothing}
      data-color=${labelColor ?? nothing}
      @keydown=${this.#onKey}
    >
      ${this.#renderNodes(this.data, 0)}
    </ul>`;
  }
}

define("nlc-tree", nlcTree);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-tree": nlcTree;
  }
}
