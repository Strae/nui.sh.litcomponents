import { html, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define, nextId } from "../../core/nlc-element";
import { iconChevronDown } from "../../core/icons";
import "../collapse/collapse";
import styles from "./accordion.scss?inline";
import itemStyles from "./accordion-item.scss?inline";

/**
 * Accordion item. Must be a child of `nlc-accordion`.
 *
 * Attributes: `value` (identifier), `label`, `disabled`, `opened` (managed by the parent).
 *
 * @slot - Panel content
 * @slot label - Control content (overrides `label`)
 * @slot icon - Icon before the label
 * @slot chevron - Custom chevron
 * @csspart control / chevron / panel
 */
export class nlcAccordionItem extends nlcElement {
  static override styles = [base, unsafeCSS(itemStyles)];
  static override properties = {
    value: { reflect: true },
    label: {},
    opened: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };
  declare value: string;
  declare label: string;
  declare opened: boolean;
  declare disabled: boolean;

  #id = nextId("nlc-acc");

  constructor() {
    super();
    this.value = this.label = "";
    this.opened = this.disabled = false;
  }

  /** The header button (for keyboard navigation). */
  get control() {
    return this.renderRoot.querySelector<HTMLButtonElement>("[part=control]");
  }

  override render() {
    return html`<button
        part="control"
        type="button"
        id=${`${this.#id}-control`}
        aria-expanded=${this.opened}
        aria-controls=${`${this.#id}-panel`}
        ?disabled=${this.disabled}
        @click=${() => this.emit("nlc-accordion-toggle")}
      >
        <slot name="icon"></slot>
        <span class="label"><slot name="label">${this.label}</slot></span>
        <span part="chevron"
          ><slot name="chevron">${iconChevronDown}</slot></span
        >
      </button>
      <nlc-collapse ?opened=${this.opened}>
        <div
          part="panel"
          id=${`${this.#id}-panel`}
          role="region"
          aria-labelledby=${`${this.#id}-control`}
        >
          <slot></slot>
        </div>
      </nlc-collapse>`;
  }
}

/**
 * Accordion: a list of expandable items. One open at a time unless `multiple`.
 * Keyboard: ↑/↓ move between headers, Home/End jump to first/last.
 *
 * Attributes: `value` (open item value; with `multiple` a JSON array), `multiple`,
 * `variant` (`default|contained|separated|filled`), `chevron-position` (`right|left`).
 *
 * @slot - `nlc-accordion-item` elements
 * @fires change - `detail: { value }` after the open items change
 */
export class nlcAccordion extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    value: {
      converter: (v: string | null) => {
        if (!v) return [];
        try {
          const parsed = JSON.parse(v);
          return Array.isArray(parsed) ? parsed : [String(parsed)];
        } catch {
          return [v];
        }
      },
    },
    multiple: { type: Boolean },
    variant: { reflect: true },
    chevronPosition: { attribute: "chevron-position" },
  };
  /** Values of the open items. */
  declare value: string[];
  declare multiple: boolean;
  declare variant: "default" | "contained" | "separated" | "filled";
  declare chevronPosition: "right" | "left";

  constructor() {
    super();
    this.value = [];
    this.multiple = false;
    this.variant = "default";
    this.chevronPosition = "right";
    this.addEventListener("nlc-accordion-toggle", (e) => {
      e.stopPropagation();
      this.#toggle(e.target as nlcAccordionItem);
    });
    this.addEventListener("keydown", this.#onKey);
  }

  get #items() {
    return Array.from(
      this.querySelectorAll<nlcAccordionItem>(":scope > nlc-accordion-item"),
    );
  }

  /** Opens or closes an item (single mode closes the others) and fires `change`. */
  #toggle(item: nlcAccordionItem) {
    const v = item.value;
    const open = this.value.includes(v);
    this.value = open
      ? this.value.filter((x) => x !== v)
      : this.multiple
        ? [...this.value, v]
        : [v];
    this.emit("change", { value: this.value });
  }

  /** ArrowUp/ArrowDown (wrapping) and Home/End move focus between the enabled item headers. */
  #onKey = (e: KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const items = this.#items.filter((i) => !i.disabled);
    const current = items.findIndex(
      (i) => i.contains(e.target as Node) || i === e.target,
    );
    // Only when focus is on a header, not inside panel content.
    const path = e.composedPath();
    if (current < 0 || !path.includes(items[current]!.control!)) return;
    e.preventDefault();
    const next =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? items.length - 1
          : (current + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
            items.length;
    items[next]?.control?.focus();
  };

  /** Opens the items listed in `value` (items without a value get their index). */
  protected override updated(_: PropertyValues) {
    this.#items.forEach((item, i) => {
      if (!item.value) item.value = String(i);
      item.opened = this.value.includes(item.value);
      item.setAttribute("data-variant", this.variant);
      item.setAttribute("data-chevron-position", this.chevronPosition);
    });
  }

  override render() {
    return html`<slot @slotchange=${() => this.requestUpdate()}></slot>`;
  }
}

define("nlc-accordion", nlcAccordion);
define("nlc-accordion-item", nlcAccordionItem);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-accordion": nlcAccordion;
    "nlc-accordion-item": nlcAccordionItem;
  }
}
