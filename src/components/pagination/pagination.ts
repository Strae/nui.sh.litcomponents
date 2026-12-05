import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { iconChevronLeft, iconChevronRight } from "../../core/icons";
import styles from "./pagination.scss?inline";
import { str } from "../../core/strings";

/**
 * Page numbers to show, with "dots" for gaps: `boundaries`
 * pages at each end and `siblings` around `page`. Once dots appear the item count stays
 * constant (`2 × siblings + 2 × boundaries + 3`), so the buttons do not shift while paging.
 */
export function paginationRange(
  total: number,
  page: number,
  siblings = 1,
  boundaries = 1,
): (number | "dots")[] {
  const range = (a: number, b: number) =>
    Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const totalShown = siblings * 2 + 3 + boundaries * 2;
  if (totalShown >= total) return range(1, total);
  const left = Math.max(page - siblings, boundaries);
  const right = Math.min(page + siblings, total - boundaries);
  const showLeftDots = left > boundaries + 2;
  const showRightDots = right < total - (boundaries + 1);
  if (!showLeftDots && showRightDots) {
    const count = siblings * 2 + boundaries + 2;
    return [
      ...range(1, count),
      "dots",
      ...range(total - boundaries + 1, total),
    ];
  }
  if (showLeftDots && !showRightDots) {
    const count = boundaries + 1 + 2 * siblings;
    return [...range(1, boundaries), "dots", ...range(total - count, total)];
  }
  return [
    ...range(1, boundaries),
    "dots",
    ...range(left, right),
    "dots",
    ...range(total - boundaries + 1, total),
  ];
}

/**
 * Pagination control.
 *
 * Attributes: `total` (pages), `value` (current page, 1-based), `siblings` (1),
 * `boundaries` (1), `with-edges` (first/last buttons), `with-controls` (prev/next,
 * default true), `text-controls` (prev/next show "Previous" / "Next" instead of the chevrons),
 * `size`, `radius`, `color`, `disabled`, `label` (nav aria-label).
 *
 * @csspart nav / list / control / page / dots
 * @cssprop --nlc-pagination-gap / --nlc-pagination-radius / --nlc-pagination-bg / --nlc-accent
 * @fires change - `detail: { value }`
 */
export class nlcPagination extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    total: { type: Number },
    value: { type: Number, reflect: true },
    siblings: { type: Number },
    boundaries: { type: Number },
    withEdges: { type: Boolean, attribute: "with-edges" },
    withControls: {
      attribute: "with-controls",
      converter: (v: string | null) => v !== "false",
    },
    textControls: { type: Boolean, attribute: "text-controls", reflect: true },
    disabled: { type: Boolean, reflect: true },
    label: {},
  };
  declare total: number;
  declare value: number;
  declare siblings: number;
  declare boundaries: number;
  declare withEdges: boolean;
  declare withControls: boolean;
  declare textControls: boolean;
  declare disabled: boolean;
  declare label: string;

  constructor() {
    super();
    this.total = 1;
    this.value = 1;
    this.siblings = this.boundaries = 1;
    this.withEdges = this.disabled = this.textControls = false;
    this.withControls = true;
    this.label = str("pagination");
  }

  /** Goes to a page (clamped) and fires `change`. */
  setPage(page: number) {
    const p = Math.min(Math.max(1, page), Math.max(1, this.total));
    if (p === this.value) return;
    this.value = p;
    this.emit("change", { value: p });
  }

  #control(label: string, content: unknown, page: number, disabled: boolean) {
    return html`<li>
      <button
        part="control"
        type="button"
        aria-label=${label}
        ?disabled=${this.disabled || disabled}
        @click=${() => this.setPage(page)}
      >
        ${content}
      </button>
    </li>`;
  }

  override render() {
    const first = this.value <= 1;
    const last = this.value >= this.total;
    return html`<nav part="nav" aria-label=${this.label}>
      <ul part="list">
        ${this.withEdges ? this.#control(str("firstPage"), "«", 1, first) : ""}
        ${
          this.withControls
            ? this.#control(
                str("previousPage"),
                this.textControls ? str("previous") : iconChevronLeft,
                this.value - 1,
                first,
              )
            : ""
        }
        ${paginationRange(
          this.total,
          this.value,
          this.siblings,
          this.boundaries,
        ).map((p) =>
          p === "dots"
            ? html`<li class="dots" part="dots" aria-hidden="true">…</li>`
            : html`<li>
                <button
                  part="page"
                  type="button"
                  aria-label=${`Pagina ${p}`}
                  aria-current=${p === this.value ? "page" : "false"}
                  ?disabled=${this.disabled}
                  @click=${() => this.setPage(p)}
                >
                  ${p}
                </button>
              </li>`,
        )}
        ${
          this.withControls
            ? this.#control(
                str("nextPage"),
                this.textControls ? str("next") : iconChevronRight,
                this.value + 1,
                last,
              )
            : ""
        }
        ${this.withEdges ? this.#control(str("lastPage"), "»", this.total, last) : ""}
      </ul>
    </nav>`;
  }
}

define("nlc-pagination", nlcPagination);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-pagination": nlcPagination;
  }
}
