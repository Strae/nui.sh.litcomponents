import { css, html, nothing, render } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { textAreaScale } from "../../core/text-area-scale";

// Chevron mask for group rows and sort arrows (light DOM: no shadow icon available).
const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") center/contain no-repeat`;
const ICON =
  "content:'';display:inline-block;width:0.9em;height:0.9em;vertical-align:-0.1em;background:currentColor;" +
  `-webkit-mask:${CHEVRON};mask:${CHEVRON};transition:transform var(--nlc-motion-duration-fast)`;

// Light-DOM <table> markup can't be styled from a shadow root: like nlc-typography,
// the rules are adopted once by the document, scoped with :where(nlc-table).
const T = ":where(nlc-table)";
const R = (sel: string, body: string) => `${T}${sel}{${body}}`;
const global = [
  R(
    " table",
    "width:100%;border-collapse:collapse;font-size:var(--_fs,calc(var(--nlc-font-size-sm) + (var(--nlc-font-size-xs) - var(--nlc-font-size-sm)) * var(--nlc-table-font-step,0)));line-height:1.45",
  ),
  R(
    " :is(th,td)",
    "padding:calc(var(--_vs,var(--nlc-space-xs)) * var(--nlc-density-scale,1)) calc(var(--_hs,var(--nlc-space-sm)) * var(--nlc-density-scale,1));text-align:start;vertical-align:top",
  ),
  R(
    " th",
    "font-weight:var(--nlc-table-header-weight,var(--nlc-font-weight-bold));white-space:nowrap;color:var(--nlc-table-header-color,inherit);text-transform:var(--nlc-table-header-transform,none);letter-spacing:var(--nlc-table-header-tracking,normal);font-size:var(--nlc-table-header-size,inherit)",
  ),
  R(
    ":not([with-row-borders=false]) :is(thead tr,tbody tr:not(:last-child),tfoot tr)",
    "border-bottom:1px solid var(--nlc-color-border)",
  ),
  R(
    ":not([with-row-borders=false]) tbody",
    "border-bottom:1px solid var(--nlc-color-border)",
  ),
  R(
    " caption",
    "padding:var(--nlc-space-xs);color:var(--nlc-color-text-muted);font-size:var(--nlc-font-size-xs);caption-side:bottom",
  ),
  R("[caption-side=top] caption", "caption-side:top"),
  R(
    "[striped] tbody tr:nth-child(odd)",
    "background:var(--nlc-table-striped-bg,var(--nlc-color-surface))",
  ),
  R("[striped=even] tbody tr:nth-child(odd)", "background:none"),
  R(
    "[striped=even] tbody tr:nth-child(even)",
    "background:var(--nlc-table-striped-bg,var(--nlc-color-surface))",
  ),
  R(
    "[highlight-on-hover] tbody tr:hover",
    "background:var(--nlc-table-hover-bg,color-mix(in srgb,var(--nlc-color-text) 6%,transparent))",
  ),
  R(
    " tr:is([data-selected],[aria-selected=true])",
    "background:var(--nlc-table-selected-bg,var(--nlc-color-primary-light))",
  ),
  R("[with-table-border] table", "border:1px solid var(--nlc-color-border)"),
  R(
    "[with-column-borders] :is(th,td):not(:last-child)",
    "border-inline-end:1px solid var(--nlc-color-border)",
  ),
  R("[layout=fixed] table", "table-layout:fixed"),
  // Figures: end aligned; values (not column headers) tabular, in the mono font.
  R(" :is(th,td)[data-numeric]", "text-align:end;white-space:nowrap"),
  R(
    " :is(td,tfoot th)[data-numeric]",
    "font-family:var(--nlc-table-numeric-font,var(--nlc-font-family-mono));font-variant-numeric:tabular-nums",
  ),
  // Group rows (`<tr data-group>`, collapsible with aria-expanded).
  R(
    " tr[data-group]",
    "background:var(--nlc-table-group-bg,var(--nlc-color-muted));color:var(--nlc-table-group-color,inherit);text-transform:var(--nlc-table-group-transform,none);letter-spacing:var(--nlc-table-group-tracking,normal);font-size:var(--nlc-font-size-xs);font-weight:var(--nlc-font-weight-bold)",
  ),
  // Without a toggle button the whole row toggles (chevron drawn in its first cell); with a `[data-group-toggle]`
  // button only the button does.
  R(
    " tr[data-group][aria-expanded]:not(:has([data-group-toggle]))",
    "cursor:pointer;user-select:none",
  ),
  R(
    " tr[data-group][aria-expanded]:not(:has([data-group-toggle]))>:first-child::before",
    `${ICON};margin-inline-end:var(--nlc-space-xs)`,
  ),
  R(
    " tr[data-group][aria-expanded=false]>:first-child::before",
    "transform:rotate(-90deg)",
  ),
  R(
    " [data-group-toggle]",
    "display:inline-grid;place-items:center;flex:none;width:1.75em;height:1.75em;margin:-0.25em 0;margin-inline-end:var(--nlc-space-xs);padding:0;vertical-align:middle;border:1px solid transparent;border-radius:var(--nlc-radius-sm);background:none;color:inherit;font:inherit;cursor:pointer",
  ),
  R(
    " [data-group-toggle]:hover",
    "border-color:var(--nlc-color-border);background:var(--nlc-color-muted)",
  ),
  R(
    " [data-group-toggle]:focus-visible",
    "outline:2px solid var(--nlc-color-focus-ring);outline-offset:1px",
  ),
  R(" [data-group-toggle]:empty::before", ICON),
  R(
    " [data-group-toggle][aria-expanded=false]:empty::before",
    "transform:rotate(-90deg)",
  ),
  R(" [data-group-toggle][aria-expanded=false]>*", "transform:rotate(-90deg)"),
  R(
    " [data-group-toggle]>*",
    "transition:transform var(--nlc-motion-duration-fast)",
  ),
  `@media (prefers-reduced-motion:reduce){${R(" [data-group-toggle]>*", "transition:none")}${R(" [data-group-toggle]::before", "transition:none")}${R(" tr[data-group]>:first-child::before", "transition:none")}}`,
  R(
    " tr[data-group]:focus-visible",
    "outline:2px solid var(--nlc-color-focus-ring);outline-offset:-2px",
  ),
  // Sortable headers (`<th data-sort="asc|desc|">`).
  R(" th[data-sort]", "cursor:pointer;user-select:none"),
  R(
    " th[data-sort]:hover",
    "background:var(--nlc-table-hover-bg,color-mix(in srgb,var(--nlc-color-text) 6%,transparent))",
  ),
  R(
    " th[data-sort]:focus-visible",
    "outline:2px solid var(--nlc-color-focus-ring);outline-offset:-2px",
  ),
  R(
    " th[data-sort]::after",
    `${ICON};margin-inline-start:var(--nlc-space-xs);opacity:0.35`,
  ),
  R(" th:is([data-sort=asc],[data-sort=desc])::after", "opacity:1"),
  R(" th[data-sort=asc]::after", "transform:rotate(180deg)"),
  // Row actions (`<td data-actions>`): compact, end aligned; on hover with `actions-on-hover`.
  R(" td[data-actions]", "width:1%;text-align:end;white-space:nowrap"),
  `@media (hover:hover){${R("[actions-on-hover] tbody tr:not(:hover,:focus-within) td[data-actions]>*", "opacity:0")}}`,
  R(
    "[sticky-footer] tfoot",
    "position:sticky;bottom:0;z-index:1;background:var(--nlc-table-footer-bg,var(--nlc-color-bg));box-shadow:0 -1px 0 var(--nlc-color-border)",
  ),
  R(
    "[sticky-header] thead",
    "position:sticky;top:var(--nlc-table-sticky-offset,0);z-index:1;background:var(--nlc-table-header-bg,var(--nlc-color-bg));box-shadow:0 1px 0 var(--nlc-color-border)",
  ),
  ...["xs", "sm", "md", "lg", "xl"].flatMap((s) => [
    R(`[vertical-spacing=${s}]`, `--_vs:var(--nlc-space-${s})`),
    R(`[horizontal-spacing=${s}]`, `--_hs:var(--nlc-space-${s})`),
    R(`[size=${s}]`, `--_fs:var(--nlc-font-size-${s})`),
  ]),
  // Mobile first "stack" mode: each row becomes a card with label/value pairs.
  `@media (max-width:575.98px){` +
    R(
      "[mobile=stack] thead",
      "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)",
    ) +
    R("[mobile=stack] :is(table,tbody,tr,td)", "display:block;width:100%") +
    R(
      "[mobile=stack] tbody tr",
      "padding:var(--nlc-space-xs) 0;border-bottom:1px solid var(--nlc-color-border)",
    ) +
    R(
      "[mobile=stack] td",
      "display:grid;grid-template-columns:40% 1fr;gap:var(--nlc-space-sm);border:0!important",
    ) +
    R(
      "[mobile=stack] td::before",
      "content:attr(data-label);font-weight:var(--nlc-font-weight-bold)",
    ) +
    `}`,
].join("");

let sheet: CSSStyleSheet | undefined;

export interface TableData {
  caption?: string;
  head?: string[];
  body: (string | number)[][];
  foot?: (string | number)[];
}

/**
 * Styles a native `<table>` placed inside it (or renders one from `data`). The table
 * scrolls horizontally on small screens; with `mobile="stack"` rows become label/value
 * cards below 576px instead.
 *
 * Attributes: `striped` (`""`/`odd` or `even`), `highlight-on-hover`, `with-table-border`,
 * `with-column-borders`, `with-row-borders="false"`, `sticky-header`, `layout="fixed"`,
 * `vertical-spacing` / `horizontal-spacing` / `size` (`xs..xl`), `caption-side="top"`,
 * `mobile` (`scroll|stack`), `no-scroll` (no scroll container: needed for a sticky header
 * that sticks to the page), `sticky-footer` (the `<tfoot>` sticks to the bottom of the
 * scroll container, e.g. totals), `actions-on-hover`. Property `data: { caption, head, body, foot }`.
 *
 * Markup conventions on the `<table>`:
 * - selected rows: `<tr data-selected>` or `aria-selected="true"`;
 * - group rows: `<tr data-group>` (one cell with `colspan`); with `aria-expanded` they are
 *   collapsible (click/Enter toggles the rows up to the next group) and fire `nlc-group-toggle`. A group row holding a
 *   `<button data-group-toggle aria-expanded>` toggles from that button only (the row is not focusable then; an empty
 *   button gets the chevron, rotated when closed); nested groups carry
 *   `data-level` (0 outermost) and may end with a `<tr data-group-end data-level>` row (a subtotal) that stays shown
 *   when its own group is collapsed;
 * - sortable headers: `<th data-sort>` (`asc`, `desc` or empty) with an optional
 *   `data-key`; click/Enter cycles asc → desc → none, sets `aria-sort` and fires `nlc-sort`
 *   (cancelable; sorting the rows is up to the app);
 * - figures: `data-numeric` on `th`/`td` (end aligned, mono, tabular numbers);
 * - row actions: `<td data-actions>` (compact; with `actions-on-hover` shown on row hover
 *   or focus on hover-capable devices).
 *
 * @slot - A `<table>` element
 * @slot toolbar - Bar above the table (counter, "N selected", export/print actions)
 * @slot footer - Bar below the table (results summary, pagination)
 * @csspart toolbar / scroll / footer - Toolbar, horizontal scroll container, footer
 * @cssprop --nlc-table-striped-bg / --nlc-table-hover-bg / --nlc-table-selected-bg
 * @cssprop --nlc-table-header-bg / --nlc-table-sticky-offset / --nlc-table-max-height
 * @cssprop --nlc-table-group-bg / --nlc-table-footer-bg / --nlc-table-numeric-font
 * @cssprop --nlc-table-bar-bg - Toolbar and footer background
 * @cssprop --nlc-table-font-step - Text size of the cells without `size`: 0 the `sm` size (default), 1 the `xs` size
 * @cssprop --nlc-table-header-size / --nlc-table-header-weight / --nlc-table-header-transform / --nlc-table-header-tracking / --nlc-table-header-color - Header cells
 * @cssprop --nlc-table-text-scale - Factor of all the table's text (default 1)
 * @cssprop --nlc-density-scale - Factor of the cell padding (default 1)
 * @fires nlc-sort - `{ th, key, index, direction: "asc" | "desc" | "" }`, cancelable
 * @fires nlc-group-toggle - `{ row, expanded }`
 */
export class nlcTable extends nlcElement {
  static override styles = [
    textAreaScale("--nlc-table-text-scale"),
    css`
      :host {
        display: block;
      }
      [part="scroll"] {
        max-height: var(--nlc-table-max-height, none);
        overflow: auto;
        -webkit-overflow-scrolling: touch;
      }
      :host([no-scroll]) [part="scroll"] {
        overflow: visible;
      }
      [part="toolbar"],
      [part="footer"] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--nlc-space-sm);
        padding: var(--nlc-space-xs) var(--nlc-space-sm);
        background: var(--nlc-table-bar-bg, var(--nlc-color-surface));
        font-size: var(--nlc-font-size-xs);
        color: var(--nlc-color-text-muted);
      }
      [part="toolbar"] {
        border-bottom: 1px solid var(--nlc-color-border);
      }
      [part="footer"] {
        border-top: 1px solid var(--nlc-color-border);
      }
      [hidden] {
        display: none !important;
      }
    `,
  ];
  static override properties = {
    data: { attribute: false },
    _bars: { state: true },
  };
  declare data: TableData | undefined;
  declare _bars: { toolbar: boolean; footer: boolean };

  constructor() {
    super();
    this._bars = { toolbar: false, footer: false };
    this.addEventListener("click", (e) => this.#activate(e));
    this.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") this.#activate(e);
    });
  }

  // Sortable headers and collapsible group rows of the slotted table. Sorting cycles
  // asc → desc → none; `nlc-sort` is cancelable (preventDefault keeps the current state),
  // and the table only updates the indicators: the app reorders the rows.
  #activate(e: Event) {
    const target = e.target as Element;
    const th = target.closest?.("th[data-sort]");
    if (th && this.contains(th)) {
      e.preventDefault();
      const next =
        { asc: "desc", desc: "" }[th.getAttribute("data-sort")!] ?? "asc";
      const ok = this.emit(
        "nlc-sort",
        {
          th,
          key: th.getAttribute("data-key") ?? th.textContent?.trim() ?? "",
          index: (th as HTMLTableCellElement).cellIndex,
          direction: next,
        },
        true,
      );
      if (!ok) return;
      th.closest("thead")
        ?.querySelectorAll("th[data-sort]")
        .forEach((o) => o !== th && o.setAttribute("data-sort", ""));
      th.setAttribute("data-sort", next);
      this.#decorate();
      return;
    }
    const row = target.closest?.("tr[data-group][aria-expanded]");
    if (!row || !this.contains(row)) return;
    // A row with a toggle button opens and closes from the button only (its click: Enter/Space on the button
    // click it natively); a row without one from anywhere but its controls.
    const toggle = target.closest("[data-group-toggle]");
    if (toggle) {
      if (e.type !== "click") return;
    } else if (
      row.querySelector("[data-group-toggle]") ||
      target.closest("a,button,input,select,textarea")
    )
      return;
    e.preventDefault();
    const expanded = row.getAttribute("aria-expanded") === "false";
    row.setAttribute("aria-expanded", String(expanded));
    row
      .querySelectorAll("[data-group-toggle]")
      .forEach((b) => b.setAttribute("aria-expanded", String(expanded)));
    this.#decorate();
    this.emit("nlc-group-toggle", { row, expanded });
  }

  // aria-sort/tabindex on sortable headers, tabindex on group rows, hides collapsed rows.
  #decorate() {
    const table = this.querySelector("table");
    if (!table) return;
    table.querySelectorAll("th[data-sort]").forEach((th) => {
      const d = th.getAttribute("data-sort");
      const sort =
        d === "asc" ? "ascending" : d === "desc" ? "descending" : "none";
      if (th.getAttribute("aria-sort") !== sort)
        th.setAttribute("aria-sort", sort);
      if (!th.hasAttribute("tabindex")) th.setAttribute("tabindex", "0");
    });
    // Nested groups: `data-level` (0 outermost) on group rows and on the `data-group-end` row closing a group (its
    // subtotal, still shown when that group is collapsed); a row is hidden when any group holding it is collapsed.
    table.querySelectorAll("tbody").forEach((tbody) => {
      const collapsed: boolean[] = [];
      const level = (tr: HTMLTableRowElement) =>
        Math.max(0, Number(tr.getAttribute("data-level")) || 0);
      for (const tr of Array.from(tbody.rows)) {
        let hide: boolean;
        if (tr.hasAttribute("data-group")) {
          collapsed.length = level(tr);
          hide = collapsed.some(Boolean);
          collapsed[level(tr)] = tr.getAttribute("aria-expanded") === "false";
          if (
            tr.hasAttribute("aria-expanded") &&
            !tr.hasAttribute("tabindex") &&
            !tr.querySelector("[data-group-toggle]")
          )
            tr.setAttribute("tabindex", "0");
        } else if (tr.hasAttribute("data-group-end")) {
          collapsed.length = level(tr);
          hide = collapsed.some(Boolean);
        } else hide = collapsed.some(Boolean);
        if (tr.hidden !== hide) tr.hidden = hide;
      }
    });
  }

  #observer = new MutationObserver(() => {
    this.#labelCells();
    this.#decorate();
  });

  override connectedCallback() {
    super.connectedCallback();
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(global);
    }
    const root = this.getRootNode() as Document | ShadowRoot;
    if (!root.adoptedStyleSheets.includes(sheet))
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    this.#observer.observe(this, { childList: true, subtree: true });
    this.#labelCells();
    this.#decorate();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  // For mobile "stack" mode: copy each column header into its cells' data-label.
  #labelCells() {
    const table = this.querySelector("table");
    const heads = Array.from(
      table?.querySelectorAll("thead th") ?? [],
      (th) => th.textContent?.trim() ?? "",
    );
    if (!heads.length) return;
    table!.querySelectorAll("tbody tr:not([data-group])").forEach((tr) =>
      Array.from(tr.children).forEach((td, i) => {
        if (heads[i] && td.getAttribute("data-label") !== heads[i])
          td.setAttribute("data-label", heads[i]!);
      }),
    );
  }

  /** With `data`, renders a plain `<table>` into the light DOM so the shared table styles apply. */
  override updated() {
    if (!this.data) return;
    const d = this.data;
    render(
      html`<table>
        ${
          d.caption
            ? html`<caption>
                ${d.caption}
              </caption>`
            : nothing
        }
        ${
          d.head
            ? html`<thead>
                <tr>
                  ${d.head.map((h) => html`<th scope="col">${h}</th>`)}
                </tr>
              </thead>`
            : nothing
        }
        <tbody>
          ${d.body.map(
            (row) =>
              html`<tr>
                ${row.map((c) => html`<td>${c}</td>`)}
              </tr>`,
          )}
        </tbody>
        ${
          d.foot
            ? html`<tfoot>
                <tr>
                  ${d.foot.map((c) => html`<th>${c}</th>`)}
                </tr>
              </tfoot>`
            : nothing
        }
      </table>`,
      this,
    );
  }

  override render() {
    const bar = (name: "toolbar" | "footer") =>
      html`<div part=${name} ?hidden=${!this._bars[name]}>
        <slot
          name=${name}
          @slotchange=${(e: Event) =>
            (this._bars = {
              ...this._bars,
              [name]: (e.target as HTMLSlotElement).assignedNodes().length > 0,
            })}
        ></slot>
      </div>`;
    return html`${bar("toolbar")}
      <div part="scroll"><slot></slot></div>
      ${bar("footer")}`;
  }
}

define("nlc-table", nlcTable);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-table": nlcTable;
  }
}
