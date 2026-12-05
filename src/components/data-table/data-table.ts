import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { VirtualItem, Virtualizer } from "@tanstack/virtual-core";
import { nlcElement, base, define } from "../../core/nlc-element";
import { str, type NlcStrings } from "../../core/strings";
import { defaultLocale } from "../../core/date";
import {
  iconChevronDown,
  iconChevronLeft,
  iconChevronRight,
  iconChevronUp,
  iconClose,
} from "../../core/icons";
import {
  type DateGranularity,
  type ListDataSource,
  type ListQuery,
  type ListResponse,
  type ListSortDir,
  applyListQuery,
  readPath,
} from "../../core/list-query";
import {
  type DataTableAggregate,
  type DataTableColumn,
  type DataTableFilter,
  type DataTableFilterValue,
  type DataTableGroup,
  type DataTableGrouping,
  type DataTablePin,
  type DateFilterMode,
  type DateFilterValue,
  type NumberFilterValue,
  DATES,
  DATE_GRANULARITIES,
  DATE_MODES,
  NUMERIC,
  bucketLabel,
  cellValue,
  columnAggregates,
  defaultAggregate,
  filterToQuery,
  formatAggregate,
  formatValue,
  isActive,
  isGroupable,
  groupRowMarks,
  optionOf,
  expandColumns,
  SEGMENT_MAX_OPTIONS,
} from "./data-table-model";
import {
  DataTableEngine,
  type DataTableEngineGroup,
} from "./data-table-engine";
import "../table/table";
import "../checkbox/checkbox";
import "../chip/chip";
import "../native-select/native-select";
import "../text-input/text-input";
import "../number-input/number-input";
import "../date-input/date-input";
import "../button/button";
import "../icon-button/icon-button";
import "../tooltip/tooltip";
import "../popover/popover";
import "../menu/menu";
import "../badge/badge";
import "../pagination/pagination";
import "../loader/loader";
import "../empty-state/empty-state";
import styles from "./data-table.scss?inline";

export * from "./data-table-model";
export * from "../../core/list-query";

export type DataTableDensity = "compact" | "normal" | "comfortable";

/** A row or bulk action: a menu item (row) or a button (bulk). */
export interface DataTableAction {
  key: string;
  label: string;
  /** Draws a menu divider at this position instead of an actionable menu item (row actions only). */
  separator?: boolean;
  /** Theme color, e.g. `danger` (bulk default `primary`). */
  color?: string;
  /**
   * Bulk actions: the `nlc-button` variant (`filled|light|outline|subtle|default`, default `light`); `filled` with the
   * default color is the theme's primary button.
   */
  variant?: string;
  disabled?: boolean;
  /**
   * Icon shown before the label (a Lit template, e.g. an inline `svg`, or a short text such
   * as an emoji). A row with a single action shows it as an icon button with a tooltip; a bulk action shows it in the
   * button's left section.
   */
  icon?: unknown;
}

/** `plain` (default): toolbar, table and footer on the page; `cards`: the toolbar and the table in two framed cards, the footer a tinted bar at the bottom of the table's card. */
export type DataTableAppearance = "plain" | "cards";

/** Where the row-actions column sits: before the data columns (default) or after them. */
export type DataTableActionsPosition = "start" | "end";

/** The view a user builds (columns, grouping, density, filters, page size, sort). */
export interface DataTableState {
  order: string[];
  hidden: string[];
  pins: Record<string, DataTablePin>;
  aggregates: Record<string, DataTableAggregate>;
  /** Grouping levels, outermost first (empty: no grouping). */
  groups: DataTableGrouping[];
  density: DataTableDensity;
  limit: number;
  sortBy?: string;
  sortDir?: ListSortDir;
  filters: Record<string, DataTableFilterValue>;
}

type Labels = Partial<NlcStrings>;
const STORAGE_PREFIX = "nlc-data-table:";
/** Most grouping levels a view can have. */
const MAX_GROUP_LEVELS = 3;
const AGG_LABEL: Record<DataTableAggregate, keyof NlcStrings> = {
  none: "dtNone",
  sum: "dtSum",
  avg: "dtAvg",
  min: "dtMinimum",
  max: "dtMaximum",
  count: "dtCount",
  distinct: "dtDistinct",
};
const MODE_LABEL: Record<DateFilterMode, keyof NlcStrings> = {
  day: "dtDay",
  week: "dtWeek",
  month: "dtMonth",
  quarter: "dtQuarter",
  year: "dtYear",
  range: "dtRangeMode",
};
const iconReload = html`<svg
  viewBox="0 0 24 24"
  width="1em"
  height="1em"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d="M21 12a9 9 0 1 1-3-6.7"></path>
  <path d="M21 3v6h-6"></path>
</svg>`;
const iconDots = html`<svg
  viewBox="0 0 24 24"
  width="1em"
  height="1em"
  fill="currentColor"
  aria-hidden="true"
>
  <circle cx="12" cy="5" r="1.8" />
  <circle cx="12" cy="12" r="1.8" />
  <circle cx="12" cy="19" r="1.8" />
</svg>`;
const iconFilter = html`<svg
  viewBox="0 0 24 24"
  width="1em"
  height="1em"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d="M4 5h16l-6 8v5l-4 2v-7z" />
</svg>`;
const iconColumns = html`<svg
  viewBox="0 0 24 24"
  width="1em"
  height="1em"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <rect x="3" y="4" width="18" height="16" rx="2" />
  <path d="M9 4v16M15 4v16" />
</svg>`;
const iconSearch = html`<svg
  viewBox="0 0 24 24"
  width="1em"
  height="1em"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  aria-hidden="true"
>
  <circle cx="11" cy="11" r="7" />
  <path d="m20 20-3.5-3.5" />
</svg>`;
const iconRows = html`<svg
  viewBox="0 0 24 24"
  width="1em"
  height="1em"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  aria-hidden="true"
>
  <path d="M4 6h16M4 12h16M4 18h16" />
</svg>`;

const parseJson = <T>(v: string | null, fallback: T): T => {
  try {
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};

/** Display-only components: a click on them still opens the row (`clickable-rows`). */
const PASSIVE = new Set([
  "NLC-BADGE",
  "NLC-TEXT",
  "NLC-PILL",
  "NLC-CODE",
  "NLC-STATUS-STAMP",
  "NLC-NUMBER-FORMATTER",
  "NLC-TOKEN-TAG",
]);
const isPassive = (el: HTMLElement) =>
  PASSIVE.has(el.tagName) && !el.hasAttribute("href");

/**
 * Data table for lists: quick and advanced filters, sorting, column visibility, order
 * and pinning, client-side grouping with subtotals, page totals, density, row selection
 * with bulk actions, row actions and pagination. It speaks the standard list query
 * (`ListQuery` / `ListResponse`, see `nui.sh.litcomponents/core`).
 *
 * Data, three ways:
 * - `dataSource`: a function `(query, { signal }) => Promise<ListResponse>` written by
 *   the app (its HTTP client, its authentication); the table calls it on every query change;
 * - `rows` + `total`, set by the app on `nlc-query-change` (server-side paging by the app);
 * - `rows` with `local`: every row in memory; the table filters, sorts and pages them.
 *
 * Groups and totals are computed on the rows of the current page. Rows can be grouped by up to three levels (e.g. the
 * month of a date, then the seller): each group heading shows its name, its row count and the collapse toggle; the
 * group's aggregates are in a subtotal row after its rows, still shown when the group is collapsed.
 *
 * Attributes: `row-key` (default `id`), `local`, `loading`, `error`, `selectable`,
 * `page-size` (20), `page-sizes` (JSON, `[10,20,50,100]`), `sort-by`, `sort-dir`,
 * `group-by` (`key` or `key:month`; levels separated by commas, e.g. `quoteDate:month,seller`), `groupable` (default true), `column-manager`
 * (default true), `searchable` (free-text `q`), `density` (`compact|normal|comfortable`),
 * `state-key` (keeps the view in `localStorage`), `clickable-rows`, `mobile`
 * (`scroll|stack`), `locale`, `total`, `actions-position` (`start` default: the row-actions
 * column sits on the left, right after the selection column; `end` moves it to the right),
 * `appearance` (`plain` default, `cards`: toolbar and table in framed cards, footer as a tinted bar, pagination with
 * "Previous" / "Next").
 * A row with a single action shows it as an icon button (its `icon`, or the label) with a
 * tooltip instead of the ⋮ menu.
 * Properties: `columns`, `filters`, `rows`, `dataSource`, `rowActions` (array or
 * `(row) => DataTableAction[]`), `groupings` (the fields offered for grouping when they
 * differ from the columns), `bulkActions`, `totals` (grand totals by column key,
 * e.g. from a statistics endpoint), `labels` (per-instance strings), `selected` (row keys),
 * `query` and `state` (read only).
 *
 * Row detail (`expandable` with a `rowDetail` render hook): a chevron button in the first data cell opens a detail row
 * under the row (`aria-expanded`, `aria-controls`); with `expand-on-row-click` a click anywhere on the row (not on the
 * selection or actions cells, nor on links, buttons and inputs) or Enter / Space on the focused row toggles it too.
 * `expanded` holds the open row keys (kept across pages); each change fires `nlc-row-toggle`. Hosts that select nested
 * rows may show a row checkbox as partly selected (`indeterminateKeys`) and set the count of the selection bar
 * (`selectionCount`, which also shows the bar while no row of the table itself is selected).
 *
 * A single `select` filter with `display: "segments"` shows its options as a row of buttons ("All", then one per
 * option with its `count` in brackets), first in the toolbar: e.g. the states of a document.
 *
 * Cell helpers (classes for the content of `render`): `dt-strong` (bold), `dt-code` (bold, mono font), `dt-person`
 * (an `nlc-avatar` and a name on one line), `dt-sub` (a second, smaller and muted line under the value).
 *
 * @slot actions - App actions at the end of the toolbar (export, new…)
 * @slot bulk-actions - Extra controls in the selection bar
 * @slot empty - Replaces the empty state
 * @csspart toolbar / filters / segments / tools / advanced / selection / frame / table / footer / error / loading / row-detail
 * @cssprop --nlc-data-table-max-height - Height of the scroll area (sticky header inside)
 * @cssprop --nlc-data-table-pinned-shadow - Edge shadow of pinned columns
 * @cssprop --nlc-data-table-group-indent - Indent of the group name and of the first column per nesting level (default 18px)
 * @cssprop --nlc-table-group-bg-1 / --nlc-table-group-bg-2 / --nlc-table-group-bg-3 - Theme tokens: tint of the rows of a
 * group by nesting level (heading, rows and subtotal; deeper levels use the third)
 * @cssprop --nlc-table-group-bar-1 / --nlc-table-group-bar-2 / --nlc-table-group-bar-3 - Theme tokens: the vertical bar
 * of each containing level on the start edge of grouped rows
 * @cssprop --nlc-table-group-stripe - Theme token: overlay of the alternate rows inside a group (restarting per group)
 * @cssprop --nlc-data-table-toolbar-bg / --nlc-data-table-gap
 * @cssprop --nlc-data-table-cell-py / --nlc-data-table-cell-px - Cell padding of the normal density (default 0.8rem)
 * @cssprop --nlc-data-table-card-bg / --nlc-data-table-card-radius / --nlc-data-table-card-shadow - Cards appearance
 * @cssprop --nlc-data-table-footer-bg - Footer bar of the cards appearance (default the muted color)
 * @cssprop --nlc-table-text-scale - Factor of all the table's text (default 1)
 * @cssprop --nlc-data-table-detail-bg - Background of an open row detail (default the muted surface)
 * @fires nlc-query-change - `{ query }` page, sort, search or filters changed
 * @fires nlc-view-change - `{ state }` columns, grouping, totals or density changed
 * @fires nlc-selection-change - `{ keys, rows }`
 * @fires nlc-row-click - `{ row, key }` (with `clickable-rows`; not from controls)
 * @fires nlc-row-toggle - `{ key, row, expanded }` a row detail opened or closed (`expandable`)
 * @fires nlc-row-action - `{ action, row }`
 * @fires nlc-bulk-action - `{ action, keys, rows }`
 * @fires nlc-reload - the user asked to load the data again (reload button or `reload()`); `nlc-query-change` follows
 * @fires nlc-load-error - `{ error }` the data source failed
 */
export class nlcDataTable<T = any> extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    columns: { attribute: false },
    filters: { attribute: false },
    rows: { attribute: false },
    dataSource: { attribute: false },
    rowActions: { attribute: false },
    actionsPosition: { attribute: "actions-position", reflect: true },
    groupings: { attribute: false },
    groupLabel: { attribute: false },
    groupActions: { attribute: false },
    groupFooter: { attribute: false },
    toolbarHidden: { type: Boolean, attribute: "toolbar-hidden" },
    pageTotals: { type: Boolean, attribute: "page-totals" },
    emptyGroups: { attribute: false },
    rowExcluded: { attribute: false },
    bulkActions: { attribute: false },
    totals: { attribute: false },
    labels: { attribute: false },
    appearance: { reflect: true },
    total: { type: Number },
    rowKey: { attribute: "row-key" },
    local: { type: Boolean },
    loading: { type: Boolean, reflect: true },
    error: {},
    selectable: { type: Boolean, reflect: true },
    pageSize: { type: Number, attribute: "page-size" },
    pageSizes: {
      attribute: "page-sizes",
      converter: (v: string | null) =>
        parseJson(v, [10, 20, 50, 100, 200, 300, 500]),
    },
    sortBy: { attribute: "sort-by" },
    sortDir: { attribute: "sort-dir" },
    groupBy: { attribute: "group-by" },
    groupable: { converter: (v: string | null) => v !== "false" },
    reloadable: { converter: (v: string | null) => v !== "false" },
    columnManager: {
      attribute: "column-manager",
      converter: (v: string | null) => v !== "false",
    },
    searchable: { type: Boolean },
    searchFields: { attribute: false },
    searchPlaceholder: { attribute: "search-placeholder" },
    density: { reflect: true },
    stateKey: { attribute: "state-key" },
    clickableRows: { type: Boolean, attribute: "clickable-rows" },
    expandable: { type: Boolean, reflect: true },
    expandOnRowClick: { type: Boolean, attribute: "expand-on-row-click" },
    rowDetail: { attribute: false },
    indeterminateKeys: { attribute: false },
    selectionCount: { attribute: false },
    virtual: { type: Boolean, reflect: true },
    rowHeight: { type: Number, attribute: "row-height" },
    mobile: { reflect: true },
    locale: {},
    _view: { state: true },
    _values: { state: true },
    _q: { state: true },
    _page: { state: true },
    _selected: { state: true },
    _collapsed: { state: true },
    _expanded: { state: true },
    _advanced: { state: true },
    _response: { state: true },
    _busy: { state: true },
    _failure: { state: true },
  };
  declare columns: DataTableColumn<T>[];
  declare filters: DataTableFilter[];
  declare rows: T[];
  declare dataSource: ListDataSource<T> | undefined;
  declare rowActions:
    DataTableAction[] | ((row: T) => DataTableAction[]) | undefined;
  /** Side of the row-actions column: `start` (default, after the selection column) or `end`. */
  declare actionsPosition: DataTableActionsPosition;
  /**
   * The fields the user may group the rows by, independent of the columns (a column may show several fields, e.g. a
   * code with its date under it: grouping is by field, not by what a column displays). Same shape as the columns
   * (`key`, `label`, `type`, `value` / `path`, `options`, `format`); numeric ones are left out unless `groupable`.
   * Default: the groupable columns.
   */
  declare groupings: DataTableColumn<T>[] | undefined;
  /** Custom heading of a group row (default: the group value and the row count badge). */
  declare groupLabel: ((group: DataTableGroup<T>) => unknown) | undefined;
  /** Extra content at the end of the heading of a group row (e.g. an "add" link). */
  declare groupActions: ((group: DataTableGroup<T>) => unknown) | undefined;
  /**
   * Label of the subtotal row after the rows of every group (the aggregates of the group; default "Total <group>",
   * shown when some column has a value). The group heading never carries values.
   */
  declare groupFooter: ((group: DataTableGroup<T>) => unknown) | undefined;
  /** Hides the toolbar (search, filters and tools); the host shows it again on demand. */
  declare toolbarHidden: boolean;
  /** Shows the "page total" row under the table when columns aggregate (default true). */
  declare pageTotals: boolean;
  /** Group keys shown even without rows (grouped view only), after the groups that have rows. */
  declare emptyGroups: string[] | undefined;
  /** Rows left out (shown struck through and muted, and not counted in the subtotals). */
  declare rowExcluded: ((row: T) => boolean) | undefined;
  declare bulkActions: DataTableAction[];
  declare totals: Record<string, unknown> | undefined;
  declare labels: Labels;
  declare appearance: DataTableAppearance;
  declare total: number;
  declare rowKey: string;
  declare local: boolean;
  declare loading: boolean;
  declare error: string;
  declare selectable: boolean;
  declare pageSize: number;
  declare pageSizes: number[];
  declare sortBy: string | undefined;
  declare sortDir: ListSortDir | undefined;
  declare groupBy: string | undefined;
  declare groupable: boolean;
  /** Shows the reload button of the toolbar (default true; `reloadable="false"` hides it). */
  declare reloadable: boolean;
  declare columnManager: boolean;
  declare searchable: boolean;
  /**
   * The fields the free-text search (`searchable`) looks into: row paths of a `local` table; a server table passes
   * them on with the query (`q`) as its app decides. Default: every text value of the row.
   */
  declare searchFields: string[] | undefined;
  /** Placeholder of the free-text search (default "Search…"). */
  declare searchPlaceholder: string | undefined;
  declare density: DataTableDensity;
  declare stateKey: string | undefined;
  declare clickableRows: boolean;
  /** Rows open a detail row under them (`rowDetail`), from the chevron of their first data cell. */
  declare expandable: boolean;
  /** With `expandable`: a click on the row (not on its controls, selection or actions cells) toggles its detail. */
  declare expandOnRowClick: boolean;
  /** Content of the detail row of an open row (`expandable`). */
  declare rowDetail: ((row: T, key: string) => unknown) | undefined;
  /** Keys of rows whose checkbox shows a partial selection (e.g. some of their nested rows selected by the host). */
  declare indeterminateKeys: string[] | undefined;
  /**
   * The count of the selection bar, when the host counts more than the selected rows (e.g. nested rows); the bar is
   * also shown while it is above 0 with no row selected. Default: the selected rows.
   */
  declare selectionCount: number | undefined;
  /**
   * Draws only the rows in view (TanStack Virtual, loaded on demand): for long pages. The table scrolls inside its
   * frame, `--nlc-data-table-max-height` high (default `70vh`).
   */
  declare virtual: boolean;
  /** Estimated height of a row in pixels for the virtual mode, before the rows are measured (default 40). */
  declare rowHeight: number;
  declare mobile: "scroll" | "stack";
  declare locale: string;
  declare _view: DataTableState;
  declare _values: Record<string, DataTableFilterValue>;
  declare _q: string;
  declare _page: number;
  declare _selected: Map<string, T>;
  declare _collapsed: Set<string>;
  declare _expanded: Set<string>;
  declare _advanced: boolean;
  declare _response: ListResponse<T> | undefined;
  declare _busy: boolean;
  declare _failure: string;

  #restored = false;
  #expandedFrom: DataTableColumn<T>[] | undefined;
  #expanded: Array<DataTableColumn<T> & { partOf?: string }> = [];
  #request: AbortController | undefined;
  #searchTimer = 0;
  #resize = new ResizeObserver(() => {
    this.#measurePins();
    this.#syncQuickScroll();
  });
  /** Column layout, selection, grouping and aggregates (TanStack Table), fed on every update. */
  #engine = new DataTableEngine<T>((keys) => {
    const page = new Map(this.#rows.map((r) => [this.#key(r), r]));
    this.#select(
      new Map(keys.map((k) => [k, page.get(k) ?? this._selected.get(k)!])),
    );
  });
  /** Shift held on the last click of a row checkbox (ranges). */
  #shift = false;
  /** Virtual mode: the virtualizer (once its module is loaded) and the rows of the body. */
  #virtualizer: Virtualizer<HTMLElement, HTMLElement> | undefined;
  #virtualStop: (() => void) | undefined;
  #virtualLoading = false;
  #itemCount = 0;
  /** Indexes of the body rows drawn by the last render (virtual mode). */
  #shown: number[] = [];

  constructor() {
    super();
    this.columns = [];
    this.filters = [];
    this.rows = [];
    this.bulkActions = [];
    this.labels = {};
    this.appearance = "plain";
    this.total = 0;
    this.rowKey = "id";
    this.local = this.loading = this.selectable = false;
    this.searchable = this.clickableRows = false;
    this.expandable = this.expandOnRowClick = false;
    this.groupable = this.columnManager = this.reloadable = true;
    this.pageTotals = true;
    this.error = "";
    this.pageSize = 20;
    this.pageSizes = [10, 20, 50, 100, 200, 300, 500];
    this.density = "normal";
    this.actionsPosition = "start";
    this.mobile = "scroll";
    this.virtual = false;
    this.rowHeight = 40;
    this.locale = defaultLocale();
    this._view = {
      order: [],
      hidden: [],
      pins: {},
      aggregates: {},
      groups: [],
      density: "normal",
      limit: 20,
      filters: {},
    };
    this._values = {};
    this._q = "";
    this._page = 1;
    this._selected = new Map();
    this._collapsed = new Set();
    this._expanded = new Set();
    this._advanced = false;
    this._busy = false;
    this._failure = "";
  }

  /** The columns with the parts of the composite columns (`parts`) as columns of their own. */
  get #cols(): Array<DataTableColumn<T> & { partOf?: string }> {
    if (this.#expandedFrom !== this.columns) {
      this.#expandedFrom = this.columns;
      this.#expanded = expandColumns(this.columns);
    }
    return this.#expanded;
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  /** The current standard list query. */
  get query(): ListQuery {
    const v = this._view;
    return {
      page: this._page,
      limit: v.limit,
      ...(v.sortBy ? { sortBy: v.sortBy, sortDir: v.sortDir ?? "asc" } : {}),
      ...(this._q.trim() ? { q: this._q.trim() } : {}),
      filters: this.filters.flatMap((f) =>
        filterToQuery(f, this._values[f.key]),
      ),
    };
  }

  /** The view (columns, grouping, totals, density, page size, sort, filter values). */
  get state(): DataTableState {
    return { ...this._view, filters: { ...this._values } };
  }

  /** Keys of the selected rows (also on other pages). */
  get selected(): string[] {
    return [...this._selected.keys()];
  }
  set selected(keys: string[]) {
    const rows = new Map(this.#rows.map((r) => [this.#key(r), r]));
    this._selected = new Map(
      keys.map((k) => [k, rows.get(k) ?? this._selected.get(k)!]),
    );
  }

  /** Keys of the rows whose detail is open (`expandable`), also on other pages. */
  get expanded(): string[] {
    return [...this._expanded];
  }
  set expanded(keys: string[]) {
    this._expanded = new Set(keys ?? []);
  }

  /**
   * Opens or closes the detail of a row (`expandable`; `force` sets the state) and fires `nlc-row-toggle`. The row is
   * looked up on the current page; returns the new state.
   */
  toggleExpanded(key: string, force?: boolean): boolean {
    const open = force ?? !this._expanded.has(key);
    if (open === this._expanded.has(key)) return open;
    const next = new Set(this._expanded);
    if (open) next.add(key);
    else next.delete(key);
    this._expanded = next;
    const row = this.#rows.find((r) => this.#key(r) === key);
    this.emit("nlc-row-toggle", { key, row, expanded: open });
    return open;
  }

  /** Loads the current page again (with a `dataSource`), or re-fires `nlc-query-change`. */
  reload() {
    this.dispatchEvent(
      new CustomEvent("nlc-reload", { bubbles: true, composed: true }),
    );
    this.#queryChanged();
  }

  clearFilters() {
    this._values = {};
    this._q = "";
    this.#filtersChanged();
  }

  clearSelection() {
    this.#select(new Map());
  }

  /** Back to the columns, grouping, totals and density given by the app. */
  resetView() {
    this._view = {
      ...this.#defaults(),
      limit: this._view.limit,
      sortBy: this._view.sortBy,
      sortDir: this._view.sortDir,
      filters: {},
    };
    this._collapsed = new Set();
    this.#viewChanged();
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has("columns") || !this.#restored) this.#syncColumns();
    if (changed.has("density") && !changed.has("_view"))
      this._view = { ...this._view, density: this.density };
    this.#syncEngine();
  }

  // The virtualizer follows the rows listed by the last render and the height of the header above them.
  #syncVirtual() {
    const v = this.#virtualizer;
    if (!v) return;
    const head = this.renderRoot.querySelector("thead") as HTMLElement | null;
    const count = this.#itemCount;
    const scrollMargin = head?.offsetHeight ?? 0;
    if (count !== v.options.count || scrollMargin !== v.options.scrollMargin) {
      v.setOptions({ ...v.options, count, scrollMargin });
      this.requestUpdate();
    }
    v._willUpdate();
    // Each item draws one row: number them (the virtualizer measures them by index, assistive technologies read their
    // position in the whole list: the header is row 1).
    // (not the rows of a plain table drawn inside a row detail)
    const rows = Array.from(
      this.renderRoot.querySelectorAll<HTMLElement>("tbody:not(.spacer) > tr"),
    ).filter((tr) => !tr.parentElement?.closest(".row-detail"));
    rows.forEach((tr, i) => {
      const index = this.#shown[i];
      if (index === undefined) return;
      tr.dataset.index = String(index);
      tr.setAttribute("aria-rowindex", String(index + 2));
      v.measureElement(tr);
    });
  }

  async #startVirtual() {
    if (this.#virtualizer || this.#virtualLoading) return;
    this.#virtualLoading = true;
    try {
      const vc = await import("@tanstack/virtual-core");
      if (!this.virtual || !this.isConnected || this.#virtualizer) return;
      const v = new vc.Virtualizer<HTMLElement, HTMLElement>({
        count: this.#itemCount,
        getScrollElement: () =>
          (this.renderRoot
            .querySelector("nlc-table")
            ?.shadowRoot?.querySelector(
              '[part="scroll"]',
            ) as HTMLElement | null) ?? null,
        estimateSize: () => this.rowHeight || 40,
        overscan: 10,
        observeElementRect: vc.observeElementRect,
        observeElementOffset: vc.observeElementOffset,
        scrollToFn: vc.elementScroll,
        measureElement: vc.measureElement,
        onChange: () => this.requestUpdate(),
      });
      this.#virtualizer = v;
      this.#virtualStop = v._didMount();
      this.requestUpdate();
    } finally {
      this.#virtualLoading = false;
    }
  }

  #stopVirtual() {
    this.#virtualStop?.();
    this.#virtualizer = this.#virtualStop = undefined;
  }

  #syncEngine() {
    const v = this._view;
    const page = this.#page;
    this.#engine.sync({
      columns: this.#cols,
      groups: v.groups.flatMap((grouping) => {
        const column = this.#groupColumn(grouping.key);
        return column ? [{ column, grouping }] : [];
      }),
      order: v.order,
      hidden: v.hidden,
      pins: v.pins,
      aggregates: Object.fromEntries(
        this.#cols.map((c) => [c.key, this.#agg(c)]),
      ),
      sortBy: v.sortBy,
      sortDir: v.sortDir,
      rows: page.data,
      page: this._page,
      limit: v.limit,
      total: page.total,
      rowKey: this.rowKey,
      selected: [...this._selected.keys()],
    });
  }

  protected override firstUpdated() {
    this.#queryChanged();
  }

  protected override updated(changed: PropertyValues) {
    if (changed.has("dataSource") && changed.get("dataSource") !== undefined)
      this.#queryChanged();
    const table = this.renderRoot.querySelector("table");
    if (table) this.#resize.observe(table);
    for (const el of this.renderRoot.querySelectorAll(
      ".quick-scroll, .quick-controls",
    ))
      this.#resize.observe(el);
    this.#syncQuickScroll();
    this.#measurePins();
    if (!this.virtual) this.#stopVirtual();
    else if (this.#virtualizer) this.#syncVirtual();
    else void this.#startVirtual();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#stopVirtual();
    this.#request?.abort();
    this.#resize.disconnect();
    clearTimeout(this.#searchTimer);
  }

  // ── State ──────────────────────────────────────────────────────────────────

  #t(key: keyof NlcStrings, values: Record<string, string | number> = {}) {
    let text = this.labels[key] ?? str(key);
    for (const [k, v] of Object.entries(values))
      text = text.replace(`{${k}}`, String(v));
    return text;
  }

  get #fmt() {
    return { yes: this.#t("dtYes"), no: this.#t("dtNo") };
  }

  #key(row: T): string {
    return String(readPath(row, this.rowKey) ?? "");
  }

  #defaults(): Omit<DataTableState, "filters" | "limit"> {
    const groups = (this.groupBy ?? "")
      .split(",")
      .map((level) => level.trim())
      .filter(Boolean)
      .slice(0, MAX_GROUP_LEVELS)
      .map((level) => ({
        key: level.split(":")[0]!,
        granularity: level.split(":")[1] as DateGranularity | undefined,
      }));
    return {
      order: this.#cols.map((c) => c.key),
      hidden: this.#cols.filter((c) => c.hidden).map((c) => c.key),
      pins: Object.fromEntries(
        this.#cols.filter((c) => c.pinned).map((c) => [c.key, c.pinned!]),
      ),
      aggregates: Object.fromEntries(
        this.#cols.map((c) => [c.key, defaultAggregate(c)]),
      ),
      groups,
      density: this.density,
    };
  }

  // Columns given by the app: new ones get their defaults, known ones keep the user's
  // choices. The saved view (state-key) is read once, when the first columns arrive.
  #syncColumns() {
    if (!this.columns.length) return;
    const defaults = this.#defaults();
    const keys = new Set(this.#cols.map((c) => c.key));
    let view: DataTableState = this._view;
    if (!this.#restored) {
      this.#restored = true;
      const saved = this.#load();
      view = {
        ...defaults,
        limit: this.pageSize,
        sortBy: this.sortBy,
        sortDir: this.sortDir,
        filters: {},
        ...saved,
      };
      this._values = saved?.filters ?? {};
    }
    const known = view.order.filter((k) => keys.has(k));
    const added = defaults.order.filter((k) => !known.includes(k));
    const fresh = (k: string) => added.includes(k);
    this._view = {
      ...view,
      order: [...known, ...added],
      hidden: [
        ...view.hidden.filter((k) => keys.has(k)),
        ...defaults.hidden.filter(fresh),
      ],
      pins: Object.fromEntries(
        Object.entries({ ...defaults.pins, ...view.pins }).filter(
          ([k, p]) => keys.has(k) && (p || fresh(k)),
        ),
      ),
      aggregates: { ...defaults.aggregates, ...view.aggregates },
      groups: view.groups.every((g) => this.#groupColumn(g.key))
        ? view.groups
        : defaults.groups,
    };
  }

  #load(): Partial<DataTableState> | undefined {
    if (!this.stateKey) return undefined;
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + this.stateKey);
      if (!raw) return undefined;
      // Views saved before the grouping levels kept one `group` (or null).
      const saved = JSON.parse(raw) as Partial<DataTableState> & {
        group?: DataTableGrouping | null;
      };
      if (!saved.groups && "group" in saved)
        saved.groups = saved.group ? [saved.group] : [];
      delete saved.group;
      return saved;
    } catch {
      return undefined;
    }
  }

  #save() {
    if (!this.stateKey) return;
    try {
      localStorage.setItem(
        STORAGE_PREFIX + this.stateKey,
        JSON.stringify(this.state),
      );
    } catch {
      // Storage full or blocked: the view is simply not kept.
    }
  }

  #setView(patch: Partial<DataTableState>) {
    this._view = { ...this._view, ...patch };
    this.#viewChanged();
  }

  #viewChanged() {
    this.#save();
    this.emit("nlc-view-change", { state: this.state });
  }

  #filtersChanged() {
    this._page = 1;
    this._selected = new Map();
    this.#save();
    this.#queryChanged();
  }

  #queryChanged() {
    this.emit("nlc-query-change", { query: this.query });
    if (this.dataSource) void this.#fetch();
  }

  async #fetch() {
    this.#request?.abort();
    const request = (this.#request = new AbortController());
    this._busy = true;
    try {
      const response = await this.dataSource!(this.query, {
        signal: request.signal,
      });
      if (request.signal.aborted) return;
      this._response = response;
      this._failure = "";
    } catch (error) {
      if (request.signal.aborted) return;
      this._failure = this.#t("dtError");
      this.emit("nlc-load-error", { error });
    } finally {
      if (this.#request === request) this._busy = false;
    }
  }

  // Rows of the current page, whatever the source.
  get #page(): ListResponse<T> {
    if (this.dataSource)
      return (
        this._response ?? {
          data: [],
          total: 0,
          page: this._page,
          limit: this._view.limit,
        }
      );
    if (this.local) {
      const byKey = new Map(this.#cols.map((c) => [c.key, c]));
      // In memory a choice (a select or yes/no filter) matches its value exactly, not as a text that contains it.
      const exact = new Set(
        this.filters
          .filter((f) => f.type === "select" || f.type === "boolean")
          .map((f) => f.key),
      );
      const query = this.query;
      return applyListQuery(
        this.rows,
        {
          ...query,
          filters: query.filters.map((f) =>
            f.op === "eq" && exact.has(f.field)
              ? { ...f, op: "in" as const, value: [f.value as string] }
              : f,
          ),
        },
        {
          get: (row, field) => {
            const c = byKey.get(field);
            return c ? cellValue(c, row) : readPath(row, field);
          },
          search: this.searchFields,
        },
      );
    }
    return {
      data: this.rows,
      total: this.total || this.rows.length,
      page: this._page,
      limit: this._view.limit,
    };
  }

  get #rows() {
    return this.#page.data;
  }

  #setPage(page: number) {
    if (page === this._page) return;
    this._page = page;
    this.#queryChanged();
  }

  #sort(key: string, dir: ListSortDir | "") {
    this.#setView(
      dir
        ? { sortBy: key, sortDir: dir }
        : { sortBy: undefined, sortDir: undefined },
    );
    this._page = 1;
    this.#queryChanged();
  }

  #setFilter(key: string, value: DataTableFilterValue | undefined) {
    const next = { ...this._values };
    if (value === undefined || !isActive(value)) {
      // Keep the chosen date mode even without a date.
      if (value && typeof value === "object" && "mode" in value)
        next[key] = value;
      else delete next[key];
    } else next[key] = value;
    const changed =
      JSON.stringify(filterToQuery(this.#filter(key)!, this._values[key])) !==
      JSON.stringify(filterToQuery(this.#filter(key)!, next[key]));
    this._values = next;
    if (changed) this.#filtersChanged();
    else this.#save();
  }

  #filter(key: string) {
    return this.filters.find((f) => f.key === key);
  }

  #select(next: Map<string, T>) {
    this._selected = next;
    this.emit("nlc-selection-change", {
      keys: [...next.keys()],
      rows: [...next.values()],
    });
  }

  /** A row checkbox: Shift + click selects (or clears) the range from the previous row clicked. */
  #toggleRow(row: T, on: boolean) {
    this.#engine.toggle(this.#key(row), on, { shiftKey: this.#shift });
    this.#shift = false;
  }

  #toggleAll(on: boolean) {
    this.#engine.togglePage(on);
  }

  // Visible columns in display order: pinned at the start, free, pinned at the end.
  get #visible(): DataTableColumn<T>[] {
    return this.#engine.visible();
  }

  #agg(c: DataTableColumn<T>): DataTableAggregate {
    const a = this._view.aggregates[c.key] ?? defaultAggregate(c);
    return columnAggregates(c).includes(a) ? a : "none";
  }

  #move(key: string, by: -1 | 1) {
    const order = [...this._view.order];
    const i = order.indexOf(key);
    const j = i + by;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j]!, order[i]!];
    this.#setView({ order });
  }

  // Sticky offsets of the pinned columns, from the rendered header widths.
  #measurePins() {
    const table = this.renderRoot.querySelector("table");
    if (!table) return;
    const heads = Array.from(
      table.querySelectorAll<HTMLElement>("thead tr:first-child > [data-pin]"),
    );
    let start = 0;
    for (const th of heads.filter((h) => h.dataset.pin === "start")) {
      table.style.setProperty(`--_o${th.dataset.i}`, `${start}px`);
      start += th.getBoundingClientRect().width;
    }
    // width of the leading cells (selection, actions on the left): summary labels stick after them
    const lead = heads
      .filter(
        (h) =>
          h.dataset.i === "s" ||
          (h.dataset.i === "a" && h.dataset.pin === "start"),
      )
      .reduce((w, h) => w + h.getBoundingClientRect().width, 0);
    table.style.setProperty("--_ol", `${lead}px`);
    let end = 0;
    for (const th of heads.filter((h) => h.dataset.pin === "end").reverse()) {
      table.style.setProperty(`--_o${th.dataset.i}`, `${end}px`);
      end += th.getBoundingClientRect().width;
    }
  }

  // ── Rendering: search and options panel ─────────────────────────────────────
  //
  // One card above the table:
  //   [ quick search (one line): search · quick filters · Advanced search · Refresh ] [ actions · Options ]
  //   [ advanced filters, under the quick search, in the same column                ]
  //   [ grouping levels · result count (50%)                ] [ page size · pagination (50%) ]
  // Filters carry no label of their own: a text field shows it as its placeholder, the others as a small label
  // resting on their top border, which takes no room.

  /** A control with its label resting on the top-left border. */
  #float(label: string, content: unknown, cls = "") {
    return html`<div class=${`float ${cls}`}>
      <span class="float-label" aria-hidden="true">${label}</span>${content}
    </div>`;
  }

  /** A text box in the look of the quick search: rounded, sunken, an optional search icon. */
  #textBox(o: {
    label: string;
    placeholder: string;
    value: string;
    icon?: boolean;
    onText: (text: string) => void;
  }) {
    return html`<label class=${o.icon ? "search with-icon" : "search"}>
      ${o.icon ? iconSearch : nothing}
      <input
        type="search"
        placeholder=${o.placeholder}
        aria-label=${o.label}
        .value=${o.value}
        @input=${(e: Event) => {
          // Read now: the target of an event that came out of a shadow tree is gone once the event has been handled.
          const text = (e.target as HTMLInputElement).value;
          this.#debounce(() => o.onText(text));
        }}
        @change=${(e: Event) => o.onText((e.target as HTMLInputElement).value)}
      />
    </label>`;
  }

  /** A single select or a yes/no filter shown as one switch: by choice, or in the quick search with few options. */
  #isSegments(f: DataTableFilter, quick: boolean) {
    if (f.type === "boolean") return f.display !== "select";
    if (f.type !== "select" || f.multiple) return false;
    if (f.display) return f.display === "segments";
    return quick && (f.options?.length ?? 0) <= SEGMENT_MAX_OPTIONS;
  }

  #renderFilter(f: DataTableFilter, quick: boolean) {
    const value = this._values[f.key];
    const size = "xs";
    if (this.#isSegments(f, quick))
      return this.#renderSegments(f, typeof value === "string" ? value : "");
    switch (f.type) {
      case "select":
        if (f.multiple) {
          const list = Array.isArray(value) ? value : [];
          return this.#float(
            f.label,
            html`<div class="chips" role="group" aria-label=${f.label}>
              ${(f.options ?? []).map(
                (o) =>
                  html`<nlc-chip
                    size=${size}
                    value=${o.value}
                    color=${o.color ?? "primary"}
                    .checked=${list.includes(o.value)}
                    @change=${(e: Event) => {
                      const on = (e.target as HTMLInputElement).checked;
                      this.#setFilter(
                        f.key,
                        on
                          ? [...list, o.value]
                          : list.filter((v) => v !== o.value),
                      );
                    }}
                    >${o.label}</nlc-chip
                  >`,
              )}
            </div>`,
            "boxed",
          );
        }
      // falls through: single select
      case "boolean": {
        const data =
          f.type === "boolean"
            ? [
                { value: "true", label: this.#t("dtYes") },
                { value: "false", label: this.#t("dtNo") },
              ]
            : (f.options ?? []);
        return this.#float(
          f.label,
          html`<nlc-native-select
            size=${size}
            aria-label=${f.label}
            .data=${[{ value: "", label: this.#t("dtAny") }, ...data]}
            .value=${typeof value === "string" ? value : ""}
            @change=${(e: Event) =>
              this.#setFilter(f.key, (e.target as HTMLSelectElement).value)}
          ></nlc-native-select>`,
        );
      }
      case "number": {
        const v = (value as NumberFilterValue | undefined) ?? {};
        const set = (patch: NumberFilterValue) =>
          this.#setFilter(f.key, { ...v, ...patch });
        return this.#float(
          f.label,
          html`<div class="pair" role="group" aria-label=${f.label}>
            <nlc-number-input
              size=${size}
              hide-controls
              placeholder=${this.#t("dtMin")}
              aria-label=${`${f.label} ${this.#t("dtMin")}`}
              .value=${v.min ?? ""}
              @change=${(e: Event) =>
                set({ min: (e.target as HTMLInputElement).value })}
            ></nlc-number-input>
            <nlc-number-input
              size=${size}
              hide-controls
              placeholder=${this.#t("dtMax")}
              aria-label=${`${f.label} ${this.#t("dtMax")}`}
              .value=${v.max ?? ""}
              @change=${(e: Event) =>
                set({ max: (e.target as HTMLInputElement).value })}
            ></nlc-number-input>
          </div>`,
        );
      }
      case "date":
      case "datetime":
        return this.#float(
          f.label,
          this.#renderDateFilter(f, value as DateFilterValue | undefined),
        );
      default:
        return this.#textBox({
          label: f.label,
          placeholder: f.placeholder ?? f.label,
          value: typeof value === "string" ? value : "",
          onText: (text) => this.#setFilter(f.key, text),
        });
    }
  }

  #renderDateFilter(f: DataTableFilter, value: DateFilterValue | undefined) {
    const modes = f.modes ?? DATE_MODES;
    const v: DateFilterValue = value ?? { mode: modes[0] ?? "day" };
    return html`<div class="pair" role="group" aria-label=${f.label}>
      ${
        modes.length > 1
          ? html`<nlc-native-select
              size="xs"
              aria-label=${`${f.label}: ${this.#t("dtGranularity")}`}
              .data=${modes.map((m) => ({
                value: m,
                label: this.#t(MODE_LABEL[m]),
              }))}
              .value=${v.mode}
              @change=${(e: Event) =>
                this.#setFilter(f.key, {
                  ...v,
                  mode: (e.target as HTMLSelectElement).value as DateFilterMode,
                })}
            ></nlc-native-select>`
          : nothing
      }
      ${
        v.mode === "range"
          ? html`<nlc-date-input
              size="xs"
              type="range"
              clearable
              locale=${this.locale}
              aria-label=${f.label}
              placeholder=${`${this.#t("dtFrom")} – ${this.#t("dtTo")}`}
              .value=${[v.from ?? "", v.to ?? ""].filter(Boolean)}
              @change=${(e: Event) => {
                const [from, to] = (e.target as unknown as { value: string[] })
                  .value;
                this.#setFilter(f.key, { mode: "range", from, to });
              }}
            ></nlc-date-input>`
          : html`<nlc-date-input
              size="xs"
              clearable
              locale=${this.locale}
              aria-label=${f.label}
              placeholder=${f.placeholder ?? ""}
              .value=${v.date ?? ""}
              @change=${(e: Event) =>
                this.#setFilter(f.key, {
                  mode: v.mode,
                  date: (e.target as HTMLInputElement).value,
                })}
            ></nlc-date-input>`
      }
    </div>`;
  }

  #debounce(fn: () => void) {
    clearTimeout(this.#searchTimer);
    this.#searchTimer = window.setTimeout(fn, 300);
  }

  #syncQuickScroll() {
    const viewport =
      this.renderRoot.querySelector<HTMLElement>(".quick-scroll");
    if (!viewport) return;
    const position = Math.abs(viewport.scrollLeft);
    const remaining = viewport.scrollWidth - viewport.clientWidth - position;
    viewport.parentElement?.toggleAttribute("data-more-start", position > 1);
    viewport.parentElement?.toggleAttribute("data-more-end", remaining > 1);
  }

  #scrollQuick(direction: number) {
    const viewport =
      this.renderRoot.querySelector<HTMLElement>(".quick-scroll");
    if (!viewport) return;
    const sign = getComputedStyle(viewport).direction === "rtl" ? -1 : 1;
    viewport.scrollBy({ left: sign * direction * 160 });
  }

  #wheelQuick(event: WheelEvent) {
    const viewport = event.currentTarget as HTMLElement;
    if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const sign = getComputedStyle(viewport).direction === "rtl" ? -1 : 1;
    const position = Math.abs(viewport.scrollLeft);
    const remaining = viewport.scrollWidth - viewport.clientWidth - position;
    if (event.deltaY > 0 ? remaining <= 1 : position <= 1) return;
    event.preventDefault();
    const scale =
      event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? viewport.clientWidth
          : 1;
    viewport.scrollBy({ left: sign * event.deltaY * scale });
  }

  #renderToolbar() {
    // The switches lead the quick search, after the free-text search: e.g. "State: All (138) · Draft (14) · …".
    const quickAll = this.filters.filter((f) => f.quick);
    const quick = [
      ...quickAll.filter((f) => this.#isSegments(f, true)),
      ...quickAll.filter((f) => !this.#isSegments(f, true)),
    ];
    const advanced = this.filters.filter((f) => !f.quick);
    const activeAdvanced = advanced.filter((f) =>
      isActive(this._values[f.key]),
    ).length;
    const anyActive =
      !!this._q.trim() ||
      this.filters.some((f) => isActive(this._values[f.key]));
    const open = this._advanced && advanced.length > 0;
    return html`<div part="toolbar" class="panel">
      <div class="panel-search">
        <div part="filters" class="quick">
          <div class="quick-strip">
            <div
              class="quick-scroll"
              @scroll=${this.#syncQuickScroll}
              @wheel=${this.#wheelQuick}
            >
              <div class="quick-controls">
                ${
                  this.searchable
                    ? this.#textBox({
                        label: this.#t("dtSearch"),
                        placeholder:
                          this.searchPlaceholder ??
                          this.#t("dtSearchPlaceholder"),
                        value: this._q,
                        icon: true,
                        onText: (q) => {
                          this._q = q;
                          this.#filtersChanged();
                        },
                      })
                    : nothing
                }
                ${quick.map((f) => this.#renderFilter(f, true))}
              </div>
            </div>
            <button
              type="button"
              class="quick-arrow start"
              aria-hidden="true"
              tabindex="-1"
              @click=${() => this.#scrollQuick(-1)}
            >
              ${iconChevronLeft}
            </button>
            <button
              type="button"
              class="quick-arrow end"
              aria-hidden="true"
              tabindex="-1"
              @click=${() => this.#scrollQuick(1)}
            >
              ${iconChevronRight}
            </button>
          </div>
          <span class="quick-end">
            ${
              anyActive
                ? html`<nlc-icon-button
                    size="sm"
                    variant="subtle"
                    color="neutral"
                    label=${this.#t("dtClearFilters")}
                    title=${this.#t("dtClearFilters")}
                    @click=${() => this.clearFilters()}
                    >${iconClose}</nlc-icon-button
                  >`
                : nothing
            }
            ${
              advanced.length
                ? html`<nlc-button
                    size="xs"
                    part="advanced-toggle"
                    variant=${open ? "light" : "default"}
                    aria-expanded=${open ? "true" : "false"}
                    title=${this.#t("dtAdvanced")}
                    @click=${() => (this._advanced = !this._advanced)}
                    ><span slot="left-section">${iconFilter}</span
                    ><span class="advanced-label">${this.#t("dtAdvanced")}</span
                    >${
                      activeAdvanced
                        ? html`<nlc-badge slot="right-section" size="xs" circle
                            >${activeAdvanced}</nlc-badge
                          >`
                        : nothing
                    }</nlc-button
                  >`
                : nothing
            }
            ${this.reloadable ? this.#renderReload() : nothing}
          </span>
        </div>
        ${open ? html`<div part="advanced">${this.#renderAdvanced(advanced)}</div>` : nothing}
      </div>
      <div part="tools">
        <slot name="actions"></slot>
        ${this.columnManager ? this.#renderOptions() : nothing}
      </div>
      ${this.#renderMeta()}
    </div>`;
  }

  /** A single select as one switch: "All" (with the sum of the counts, when every option has one), then the options. */
  #renderSegments(f: DataTableFilter, value: string) {
    const options =
      f.type === "boolean" && !f.options?.length
        ? [
            { value: "true", label: this.#t("dtYes") },
            { value: "false", label: this.#t("dtNo") },
          ]
        : (f.options ?? []);
    const counts = options.map((o) => (o as { count?: number }).count);
    const all = counts.every((n) => typeof n === "number")
      ? (counts as number[]).reduce((a, b) => a + b, 0)
      : undefined;
    const button = (key: string, label: string, count: number | undefined) =>
      html`<button
        type="button"
        class="segment"
        data-value=${key}
        aria-pressed=${key === value ? "true" : "false"}
        @click=${() => key !== value && this.#setFilter(f.key, key)}
      >
        ${label}${
          count === undefined
            ? nothing
            : html`<span class="segment-count"
                >(${count.toLocaleString(this.locale)})</span
              >`
        }
      </button>`;
    return this.#float(
      f.label,
      html`<div
        part="segments"
        class="segment-group"
        role="group"
        aria-label=${f.label}
      >
        ${button("", this.#t("dtAll"), all)}
        ${options.map((o) =>
          button(o.value, o.label, (o as { count?: number }).count),
        )}
      </div>`,
      "segments",
    );
  }

  #renderAdvanced(filters: DataTableFilter[]) {
    const groups = new Map<string, DataTableFilter[]>();
    for (const f of filters) {
      const g = f.group ?? "";
      groups.set(g, [...(groups.get(g) ?? []), f]);
    }
    return [...groups].map(
      ([name, list]) =>
        html`<section class="filter-group" aria-label=${name || nothing}>
          ${name ? html`<h3>${name}</h3>` : nothing}
          <div class="filter-grid">
            ${list.map((f) => this.#renderFilter(f, false))}
          </div>
        </section>`,
    );
  }

  /** Repeats the server call with the current query (page, sort, search and filters): the last control of the quick search. */
  #renderReload() {
    const busy = this.loading || this._busy;
    return html`<nlc-button
      size="xs"
      variant="default"
      part="reload"
      title=${this.#t("dtReload")}
      ?disabled=${busy}
      @click=${() => this.reload()}
      ><span slot="left-section">${iconReload}</span>${this.#t(
        "dtRefresh",
      )}</nlc-button
    >`;
  }

  /**
   * Second line of the panel: the grouping on the left half; the result count, the page size and the pages on the
   * right half, aligned to the right.
   */
  #renderMeta() {
    const page = this.#page;
    const grouping = this.groupable ? this.#renderGrouping() : nothing;
    return html`<div part="meta" class="meta">
      <div class="meta-half">${grouping}</div>
      <div class="meta-half end">
        <span class="count" role="status"
          >${this.#t("dtResults", {
            total: page.total.toLocaleString(this.locale),
          })}</span
        >
        ${this.#renderPager(true)}
      </div>
    </div>`;
  }

  /** The fields offered for grouping: `groupings`, else the columns. */
  #groupColumns(): DataTableColumn<T>[] {
    return (this.groupings ?? this.#cols).filter(isGroupable);
  }

  #groupColumn(key: string): DataTableColumn<T> | undefined {
    return (this.groupings ?? this.#cols).find((c) => c.key === key);
  }

  /**
   * Grouping in cascade: one selector per level, then one more ("Then by") while there are levels and fields left; a
   * date level also picks its interval. Clearing a level drops the levels after it.
   */
  #renderGrouping() {
    const options = this.#groupColumns();
    if (!options.length) return nothing;
    const levels = this._view.groups;
    const setLevels = (groups: DataTableGrouping[]) => {
      this._collapsed = new Set();
      this.#setView({ groups });
    };
    const shown =
      levels.length < MAX_GROUP_LEVELS && levels.length < options.length
        ? levels.length + 1
        : levels.length;
    return html`<span
      class="grouping"
      role="group"
      aria-label=${this.#t("dtGroupBy")}
      >${Array.from({ length: Math.max(1, shown) }, (_, i) => {
        const level = levels[i];
        const column = level && this.#groupColumn(level.key);
        const taken = new Set(
          levels.filter((_, j) => j !== i).map((g) => g.key),
        );
        return html`${i ? html`<span class="cascade" aria-hidden="true">›</span>` : nothing}<nlc-native-select
            size="xs"
            aria-label=${this.#t(i ? "dtThenBy" : "dtGroupBy")}
            .data=${[
              {
                value: "",
                label: i ? `${this.#t("dtThenBy")}…` : this.#t("dtNoGrouping"),
              },
              ...options
                .filter((c) => !taken.has(c.key))
                .map((c) => ({ value: c.key, label: c.label })),
            ]}
            .value=${level?.key ?? ""}
            @change=${(e: Event) => {
              const key = (e.target as HTMLSelectElement).value;
              setLevels(
                key
                  ? [
                      ...levels.slice(0, i),
                      { key, granularity: "month" },
                      ...levels.slice(i + 1),
                    ]
                  : levels.slice(0, i),
              );
            }}
          ></nlc-native-select>
          ${
            column && DATES.has(column.type ?? "text")
              ? html`<nlc-native-select
                  size="xs"
                  aria-label=${this.#t("dtGranularity")}
                  .data=${DATE_GRANULARITIES.map((g) => ({
                    value: g,
                    label: this.#t(MODE_LABEL[g]),
                  }))}
                  .value=${level!.granularity ?? "month"}
                  @change=${(e: Event) =>
                    setLevels(
                      levels.map((g, j) =>
                        j === i
                          ? {
                              key: g.key,
                              granularity: (e.target as HTMLSelectElement)
                                .value as DateGranularity,
                            }
                          : g,
                      ),
                    )}
                ></nlc-native-select>`
              : nothing
          }`;
      })}</span
    >`;
  }

  /** *Options*: the density as a switch, then the columns (visibility, order, pin, summary) with the parts of composite columns under them. */
  #renderOptions() {
    const byKey = new Map(this.#cols.map((c) => [c.key, c]));
    const hidden = new Set(this._view.hidden);
    const order = this._view.order.filter((k) => byKey.has(k));
    return html`<nlc-popover placement="bottom-end" trap-focus>
      <nlc-button slot="target" size="xs" variant="default" part="options"
        ><span slot="left-section">${iconColumns}</span>${this.#t(
          "dtOptions",
        )}</nlc-button
      >
      <div class="columns" role="group" aria-label=${this.#t("dtOptions")}>
        ${this.#renderDensity()}
        <div class="columns-head" aria-hidden="true">
          <span>${this.#t("dtColumns")}</span><span></span
          ><span>${this.#t("dtPin")}</span><span>${this.#t("dtSummary")}</span>
        </div>
        ${order.map((key, i) => {
          const c = byKey.get(key)!;
          const aggs = columnAggregates(c);
          const parent = c.partOf ? byKey.get(c.partOf) : undefined;
          return html`<div
            class="columns-row"
            ?data-part=${!!parent}
            title=${parent ? this.#t("dtColumnParts", { column: parent.label }) : nothing}
          >
            <nlc-checkbox
              size="xs"
              label=${c.label}
              ?disabled=${c.hideable === false}
              .checked=${!hidden.has(key)}
              @change=${(e: Event) => {
                const on = (e.target as HTMLInputElement).checked;
                this.#setView({
                  hidden: on
                    ? this._view.hidden.filter((k) => k !== key)
                    : [...this._view.hidden, key],
                });
              }}
            ></nlc-checkbox>
            <span class="move">
              <nlc-icon-button
                size="xs"
                label=${`${this.#t("dtMoveUp")}: ${c.label}`}
                ?disabled=${i === 0}
                @click=${() => this.#move(key, -1)}
                >${iconChevronUp}</nlc-icon-button
              ><nlc-icon-button
                size="xs"
                label=${`${this.#t("dtMoveDown")}: ${c.label}`}
                ?disabled=${i === order.length - 1}
                @click=${() => this.#move(key, 1)}
                >${iconChevronDown}</nlc-icon-button
              >
            </span>
            <nlc-native-select
              size="xs"
              aria-label=${`${this.#t("dtPin")}: ${c.label}`}
              .data=${[
                { value: "", label: "–" },
                { value: "start", label: this.#t("dtPinStart") },
                { value: "end", label: this.#t("dtPinEnd") },
              ]}
              .value=${this._view.pins[key] ?? ""}
              @change=${(e: Event) => {
                const pin = (e.target as HTMLSelectElement).value;
                const pins = { ...this._view.pins };
                if (pin) pins[key] = pin as DataTablePin;
                else delete pins[key];
                this.#setView({ pins });
              }}
            ></nlc-native-select>
            <nlc-native-select
              size="xs"
              aria-label=${`${this.#t("dtSummary")}: ${c.label}`}
              .data=${["none", ...aggs].map((a) => ({
                value: a,
                label: this.#t(AGG_LABEL[a as DataTableAggregate]),
              }))}
              .value=${this.#agg(c)}
              @change=${(e: Event) =>
                this.#setView({
                  aggregates: {
                    ...this._view.aggregates,
                    [key]: (e.target as HTMLSelectElement)
                      .value as DataTableAggregate,
                  },
                })}
            ></nlc-native-select>
          </div>`;
        })}
        <div class="columns-foot">
          <nlc-button
            size="xs"
            variant="subtle"
            @click=${() => this.resetView()}
            >${this.#t("dtReset")}</nlc-button
          >
        </div>
      </div>
    </nlc-popover>`;
  }

  /** The density as an inline switch, first in *Options*. */
  #renderDensity() {
    const items: DataTableDensity[] = ["compact", "normal", "comfortable"];
    const names = {
      compact: "dtCompact",
      normal: "dtNormal",
      comfortable: "dtComfortable",
    } as const;
    return html`<div class="density">
      <span class="density-label" id="density-label"
        ><span aria-hidden="true">${iconRows}</span
        >${this.#t("dtDensity")}</span
      >
      <div
        class="segment-group"
        role="radiogroup"
        aria-labelledby="density-label"
      >
        ${items.map(
          (d) =>
            html`<button
              type="button"
              class="segment"
              role="radio"
              data-density=${d}
              aria-checked=${this._view.density === d ? "true" : "false"}
              aria-pressed=${this._view.density === d ? "true" : "false"}
              @click=${() => this.#setView({ density: d })}
            >
              ${this.#t(names[d])}
            </button>`,
        )}
      </div>
    </div>`;
  }

  // ── Rendering: table ───────────────────────────────────────────────────────

  #pinAttrs(c: DataTableColumn<T> | "select" | "actions", i: number) {
    const pin =
      c === "select"
        ? "start"
        : c === "actions"
          ? this.#actionsSide
          : this._view.pins[c.key];
    return { pin, style: pin ? `--_o:var(--_o${i})` : undefined };
  }

  #renderHead(cols: DataTableColumn<T>[], actions: boolean) {
    const rows = this.#rows;
    const selection = this.#engine.pageSelection();
    const partial = this.indeterminateKeys?.length
      ? new Set(this.indeterminateKeys)
      : undefined;
    const all = selection.all;
    const some =
      selection.some ||
      (!all && !!partial && rows.some((r) => partial.has(this.#key(r))));
    const lastStart = cols
      .map((c) => this._view.pins[c.key])
      .lastIndexOf("start");
    const firstEnd = cols.findIndex((c) => this._view.pins[c.key] === "end");
    return html`<thead>
      <tr>
        ${
          this.selectable
            ? html`<th
                data-select
                data-pin="start"
                data-i="s"
                style="--_o:var(--_os)"
              >
                <nlc-checkbox
                  size="xs"
                  class="bare"
                  label=${this.#t("dtSelectAll")}
                  .checked=${all}
                  .indeterminate=${some}
                  ?disabled=${!rows.length}
                  @change=${(e: Event) =>
                    this.#toggleAll((e.target as HTMLInputElement).checked)}
                ></nlc-checkbox>
              </th>`
            : nothing
        }
        ${actions && this.#actionsSide === "start" ? this.#actionsHead(lastStart < 0) : nothing}
        ${cols.map((c, i) => {
          const { pin, style } = this.#pinAttrs(c, i);
          const sortable = c.sortable !== false;
          const dir = this.#engine.sortOf(c.key);
          return html`<th
            scope="col"
            data-key=${c.key}
            data-i=${i}
            data-pin=${pin ?? nothing}
            ?data-edge=${i === lastStart || i === firstEnd}
            ?data-numeric=${NUMERIC.has(c.type ?? "text")}
            data-sort=${sortable ? dir : nothing}
            aria-sort=${
              sortable
                ? dir === "asc"
                  ? "ascending"
                  : dir === "desc"
                    ? "descending"
                    : "none"
                : nothing
            }
            tabindex=${sortable ? "0" : nothing}
            style=${c.width ? `width:${c.width};${style ?? ""}` : (style ?? nothing)}
          >
            ${c.label}${
              c.header === undefined
                ? nothing
                : html`<div
                    class="th-extra"
                    @click=${(e: Event) => e.stopPropagation()}
                    @keydown=${(e: Event) => e.stopPropagation()}
                  >
                    ${c.header}
                  </div>`
            }
          </th>`;
        })}
        ${actions && this.#actionsSide === "end" ? this.#actionsHead(false) : nothing}
      </tr>
    </thead>`;
  }

  #renderValue(c: DataTableColumn<T>, row: T) {
    const value = cellValue(c, row);
    if (c.render) return c.render(value, row);
    const text = formatValue(c, value, row, this.locale, this.#fmt);
    const option = (c.type ?? "text") === "enum" && optionOf(c.options, value);
    return option && option.color
      ? html`<nlc-badge variant="light" color=${option.color}
          >${text}</nlc-badge
        >`
      : text;
  }

  get #actionsSide(): DataTableActionsPosition {
    return this.actionsPosition === "end" ? "end" : "start";
  }

  #actionsHead(edge: boolean) {
    const side = this.#actionsSide;
    return html`<th
      data-actions
      data-pin=${side}
      data-i="a"
      ?data-edge=${edge}
      style="--_o:var(--_oa)"
    >
      <span class="vh">${this.#t("dtRowActions")}</span>
    </th>`;
  }

  /** An empty actions cell (summary rows), on the configured side. */
  #actionsBlank(side: DataTableActionsPosition) {
    return this.#actionsSide === side
      ? html`<td data-actions data-pin=${side} style="--_o:var(--_oa)"></td>`
      : nothing;
  }

  #actionsOf(row: T): DataTableAction[] {
    const a = this.rowActions;
    return typeof a === "function" ? a(row) : (a ?? []);
  }

  #renderRow(
    row: T,
    cols: DataTableColumn<T>[],
    actions: boolean,
    hidden: boolean,
    /** Inside a group: its level and the row's index among the group's rows. */
    group?: { level: number; index: number },
  ) {
    const marks = group && groupRowMarks(group.level, group.index);
    const key = this.#key(row);
    const selected = this._selected.has(key);
    const lastStart = cols
      .map((c) => this._view.pins[c.key])
      .lastIndexOf("start");
    const firstEnd = cols.findIndex((c) => this._view.pins[c.key] === "end");
    const expandable = this.expandable && !!this.rowDetail;
    const expanded = expandable && this._expanded.has(key);
    const toggles = expandable && this.expandOnRowClick;
    const open = (e: Event) => {
      if (!this.clickableRows && !toggles) return;
      // only the nodes between the target and the row: the host itself is an `NLC-*` element
      const path = e.composedPath();
      const upTo = path.indexOf(e.currentTarget as EventTarget);
      if (
        path.slice(0, upTo < 0 ? path.length : upTo).some(
          (n) =>
            n instanceof HTMLElement &&
            (/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(n.tagName) ||
              // the selection and actions cells are controls as a whole
              n.hasAttribute("data-select") ||
              n.hasAttribute("data-actions") ||
              (n.tagName.startsWith("NLC-") && !isPassive(n))),
        )
      )
        return;
      if (toggles) this.toggleExpanded(key);
      if (this.clickableRows) this.emit("nlc-row-click", { row, key });
    };
    const partial = !selected && !!this.indeterminateKeys?.includes(key);
    return html`<tr
      data-row-key=${key}
      ?data-excluded=${!!this.rowExcluded?.(row)}
      ?data-selected=${selected}
      ?hidden=${hidden}
      ?data-clickable=${this.clickableRows || toggles}
      ?data-expanded=${expanded}
      aria-expanded=${expandable ? String(expanded) : nothing}
      data-depth=${marks?.depth ?? nothing}
      ?data-stripe=${!!marks?.stripe}
      style=${marks ? `--_level:${group!.level}` : nothing}
      tabindex=${this.clickableRows || toggles ? "0" : nothing}
      @click=${open}
      @keydown=${(e: KeyboardEvent) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || (toggles && e.key === " ")) {
          e.preventDefault();
          open(e);
        }
      }}
    >
      ${
        this.selectable
          ? html`<td
              data-select
              data-pin="start"
              style="--_o:var(--_os)"
              @click=${(e: MouseEvent) => (this.#shift = e.shiftKey)}
            >
              <nlc-checkbox
                size="xs"
                class="bare"
                label=${this.#t("dtSelectRow")}
                .checked=${selected}
                .indeterminate=${partial}
                @change=${(e: Event) =>
                  this.#toggleRow(row, (e.target as HTMLInputElement).checked)}
              ></nlc-checkbox>
            </td>`
          : nothing
      }
      ${actions && this.#actionsSide === "start" ? this.#renderRowActions(row, lastStart < 0) : nothing}
      ${cols.map((c, i) => {
        const { pin, style } = this.#pinAttrs(c, i);
        return html`<td
          data-label=${c.label}
          ?data-first-col=${i === 0}
          data-pin=${pin ?? nothing}
          ?data-edge=${i === lastStart || i === firstEnd}
          style=${style ?? nothing}
          ?data-numeric=${NUMERIC.has(c.type ?? "text")}
        >
          ${
            expandable && i === 0
              ? html`<button
                  type="button"
                  class="row-expander"
                  data-row-expander
                  aria-expanded=${String(expanded)}
                  aria-controls=${this.#detailId(key)}
                  aria-label=${this.#t(expanded ? "dtCollapseRow" : "dtExpandRow")}
                  title=${this.#t(expanded ? "dtCollapseRow" : "dtExpandRow")}
                  @click=${() => this.toggleExpanded(key)}
                >
                  ${iconChevronRight}
                </button>`
              : nothing
          }${this.#renderValue(c, row)}
        </td>`;
      })}
      ${actions && this.#actionsSide === "end" ? this.#renderRowActions(row, false) : nothing}
    </tr>`;
  }

  #detailId(key: string) {
    return `row-detail-${encodeURIComponent(key)}`;
  }

  /** The detail row of an open row: one cell across the whole table, with the content of `rowDetail`. */
  #renderDetail(
    row: T,
    cols: DataTableColumn<T>[],
    actions: boolean,
    hidden: boolean,
  ) {
    const key = this.#key(row);
    const span = cols.length + (this.selectable ? 1 : 0) + (actions ? 1 : 0);
    return html`<tr
      data-detail
      data-detail-of=${key}
      id=${this.#detailId(key)}
      ?hidden=${hidden}
      ?data-selected=${this._selected.has(key)}
    >
      <td colspan=${Math.max(1, span)} class="row-detail-cell">
        <div part="row-detail" class="row-detail">
          ${this.rowDetail?.(row, key)}
        </div>
      </td>
    </tr>`;
  }

  /** The drawers of a record row and, when open, of its detail row. */
  #rowItems(
    row: T,
    cols: DataTableColumn<T>[],
    actions: boolean,
    hidden: boolean,
    group?: { level: number; index: number },
  ): Array<() => unknown> {
    const items = [() => this.#renderRow(row, cols, actions, hidden, group)];
    if (this.expandable && this.rowDetail && this._expanded.has(this.#key(row)))
      items.push(() => this.#renderDetail(row, cols, actions, hidden));
    return items;
  }

  #renderRowActions(row: T, edge: boolean) {
    const list = this.#actionsOf(row);
    const side = this.#actionsSide;
    // one action with an icon is a button of its own; a text action stays in the menu (its label does not fit the column)
    const only = list.length === 1 && list[0]!.icon ? list[0]! : undefined;
    return html`<td
      data-actions
      data-pin=${side}
      ?data-edge=${edge}
      style="--_o:var(--_oa)"
    >
      ${
        only
          ? html`<nlc-tooltip label=${only.label}
              ><nlc-icon-button
                size="sm"
                label=${only.label}
                color=${only.color ?? nothing}
                ?disabled=${only.disabled}
                @click=${() => this.emit("nlc-row-action", { action: only, row })}
                >${only.icon ?? html`<span class="action-text">${only.label}</span>`}</nlc-icon-button
              ></nlc-tooltip
            >`
          : list.length
            ? html`<nlc-menu
                placement=${side === "start" ? "bottom-start" : "bottom-end"}
                @nlc-item-click=${(e: CustomEvent<{ value: string }>) => {
                  const action = list.find((a) => a.key === e.detail.value);
                  if (action) this.emit("nlc-row-action", { action, row });
                }}
              >
                <nlc-icon-button
                  slot="target"
                  size="sm"
                  label=${this.#t("dtRowActions")}
                  >${iconDots}</nlc-icon-button
                >
                ${list.map((a) =>
                  a.separator
                    ? html`<nlc-menu-divider></nlc-menu-divider>`
                    : html`<nlc-menu-item
                        value=${a.key}
                        color=${a.color ?? nothing}
                        ?disabled=${a.disabled}
                        >${
                          a.icon
                            ? html`<span slot="left-section" class="action-icon"
                                >${a.icon}</span
                              >`
                            : nothing
                        }${a.label}</nlc-menu-item
                      >`,
                )}
              </nlc-menu>`
            : nothing
      }
    </td>`;
  }

  // A summary row (group header, page total, grand total): the label spans the columns
  // before the first one with a value.
  #renderSummary(
    cols: DataTableColumn<T>[],
    actions: boolean,
    label: unknown,
    valueOf: (c: DataTableColumn<T>) => string,
    attrs: {
      group?: string;
      expanded?: boolean;
      /** Level of a group heading or subtotal (0: outermost). */
      level?: number;
      /** A group subtotal: closes the group of its level. */
      end?: boolean;
    } = {},
  ) {
    const values = cols.map(valueOf);
    const first = values.findIndex((v) => v !== "");
    const span = first === -1 ? Math.max(1, cols.length) : Math.max(1, first);
    const cells = cols.slice(span).map((c, j) => {
      const i = j + span;
      const { pin, style } = this.#pinAttrs(c, i);
      const kind = this.#agg(c);
      return html`<td
        data-pin=${pin ?? nothing}
        style=${style ?? nothing}
        ?data-numeric=${values[i] !== ""}
        title=${values[i] && kind !== "none" ? this.#t(AGG_LABEL[kind]) : nothing}
      >
        ${values[i]}
      </td>`;
    });
    const group = attrs.group !== undefined;
    const marks =
      attrs.level !== undefined ? groupRowMarks(attrs.level) : undefined;
    return html`<tr
      ?data-group=${group}
      ?data-summary=${!group}
      ?data-group-end=${!!attrs.end}
      data-level=${attrs.level ?? nothing}
      data-depth=${marks?.depth ?? nothing}
      aria-expanded=${group ? String(attrs.expanded) : nothing}
      data-group-key=${attrs.group ?? nothing}
      style=${attrs.level ? `--_level:${attrs.level}` : nothing}
    >
      ${
        this.selectable
          ? html`<td data-select data-pin="start" style="--_o:var(--_os)"></td>`
          : nothing
      }
      ${actions ? this.#actionsBlank("start") : nothing}
      <td
        colspan=${span}
        data-label-cell
        data-pin="start"
        style="--_o:var(--_o0, var(--_ol, 0px))"
      >
        <span class="summary-label-cell">
          <span class="summary-label"
            >${
              group
                ? html`<button
                    type="button"
                    class="group-toggle"
                    data-group-toggle
                    aria-expanded=${String(attrs.expanded)}
                    aria-label=${this.#t(
                      attrs.expanded ? "dtCollapseGroup" : "dtExpandGroup",
                    )}
                  >
                    ${iconChevronDown}
                  </button>`
                : nothing
            }${label}</span
          >
          ${
            first === 0
              ? html`<span
                  class="summary-value"
                  title=${this.#agg(cols[0]!) !== "none" ? this.#t(AGG_LABEL[this.#agg(cols[0]!)]) : nothing}
                  >${values[0]}</span
                >`
              : nothing
          }
        </span>
      </td>
      ${cells} ${actions ? this.#actionsBlank("end") : nothing}
    </tr>`;
  }

  /** The groups of the rows, then those named in `emptyGroups` that have none (outermost level). */
  #withEmptyGroups(
    groups: DataTableEngineGroup<T>[],
  ): DataTableEngineGroup<T>[] {
    const missing = (this.emptyGroups ?? []).filter(
      (key) => key && !groups.some((g) => g.key === key),
    );
    return [
      ...groups,
      ...missing.map((key) => ({
        key,
        path: key,
        level: 0,
        value: key,
        rows: [] as T[],
        records: [],
        children: [],
      })),
    ];
  }

  /**
   * The body as a flat list of rows to draw (records, group headings, group subtotals), each drawn on demand: the
   * virtual mode draws only those in view. A group is its heading (name, row count, collapse toggle), its rows or
   * nested groups, then its subtotal row (the aggregates of its rows; `groupFooter` may give its label). Rows of a
   * collapsed group are listed hidden (left out in virtual mode, so they take no room); its subtotal stays visible.
   */
  #bodyItems(
    cols: DataTableColumn<T>[],
    actions: boolean,
  ): Array<() => unknown> {
    const rows = this.#rows;
    const levels = this._view.groups.flatMap((grouping) => {
      const column = this.#groupColumn(grouping.key);
      return column ? [{ column, grouping }] : [];
    });
    if (!levels.length)
      return rows.flatMap((r) => this.#rowItems(r, cols, actions, false));
    const items: Array<() => unknown> = [];
    const add = (g: DataTableEngineGroup<T>, hidden: boolean) => {
      const { column, grouping } = levels[g.level]!;
      const collapsed = this._collapsed.has(g.path);
      const kept = this.rowExcluded
        ? g.records.filter((r) => !this.rowExcluded!(r.original))
        : g.records;
      const values = (c: DataTableColumn<T>) =>
        formatAggregate(
          c,
          this.#agg(c),
          this.#engine.aggregate(c.key, kept),
          this.locale,
          this.#fmt,
        );
      const text = !g.key
        ? this.#t("dtEmptyGroup")
        : DATES.has(column.type ?? "text")
          ? bucketLabel(g.key, grouping.granularity ?? "month", this.locale, {
              week: this.#t("dtWeekLabel"),
              quarter: this.#t("dtQuarterLabel"),
            })
          : formatValue(column, g.value, g.rows[0], this.locale, this.#fmt);
      if (!hidden || !this.virtual)
        items.push(() =>
          this.#renderSummary(
            cols,
            actions,
            html`${
              this.groupLabel?.(g) ??
              html`<span class="group-label">${text}</span>
                <nlc-badge size="xs" variant="light" color="neutral"
                  >${g.rows.length}</nlc-badge
                >`
            }${this.groupActions?.(g)}`,
            () => "",
            { group: g.path, expanded: !collapsed, level: g.level },
          ),
        );
      const inner = hidden || collapsed;
      if (g.children.length) for (const child of g.children) add(child, inner);
      else if (!inner || !this.virtual)
        g.rows.forEach((r, index) =>
          items.push(
            ...this.#rowItems(r, cols, actions, inner, {
              level: g.level,
              index,
            }),
          ),
        );
      // The subtotal: the app's label, else "Total <group>" when some column has a value for the group.
      const footer = this.groupFooter?.(g);
      if (
        g.rows.length &&
        (!hidden || !this.virtual) &&
        (footer !== undefined || cols.some((c) => values(c) !== ""))
      )
        items.push(() =>
          this.#renderSummary(
            cols,
            actions,
            footer ?? this.#t("dtGroupTotal", { group: text }),
            values,
            { level: g.level, end: true },
          ),
        );
    };
    const dirOf = (level: number) => {
      const key = levels[level]?.column.key;
      return this._view.sortBy === key ? (this._view.sortDir ?? "asc") : "asc";
    };
    for (const g of this.#withEmptyGroups(this.#engine.groups(dirOf)))
      add(g, false);
    return items;
  }

  #renderBody(cols: DataTableColumn<T>[], actions: boolean) {
    const items = this.#bodyItems(cols, actions);
    this.#itemCount = items.length;
    if (!this.virtual)
      return html`<tbody>
        ${items.map((draw) => draw())}
      </tbody>`;
    // Only the rows in view (and a few around them), between two spacers as tall as the rows left out. The spacers
    // are tbodies of their own: nlc-table hides the rows after a collapsed group up to the end of their tbody.
    // Until the virtualizer is loaded, the first screenful at the estimated height.
    const v = this.#virtualizer;
    const height = this.rowHeight || 40;
    const shown: Array<Pick<VirtualItem, "index" | "key" | "start" | "end">> = v
      ? v.getVirtualItems()
      : items.slice(0, 30).map((_, index) => ({
          index,
          key: index,
          start: index * height,
          end: (index + 1) * height,
        }));
    this.#shown = shown.map((item) => item.index);
    const margin = v?.options.scrollMargin ?? 0;
    const before = shown[0]?.start ?? margin;
    // item offsets count the header above the rows (scrollMargin), the total size does not
    const total = v ? v.getTotalSize() : items.length * height;
    const after = total - ((shown.at(-1)?.end ?? margin) - margin);
    const span = cols.length + (this.selectable ? 1 : 0) + (actions ? 1 : 0);
    const spacer = (height: number) =>
      height > 0
        ? html`<tbody aria-hidden="true" class="spacer">
            <tr>
              <td colspan=${span} style=${`height:${height}px`}></td>
            </tr>
          </tbody>`
        : nothing;
    return html`${spacer(before - margin)}
      <tbody>
        ${repeat(
          shown,
          (item) => item.key,
          (item) => html`${items[item.index]!()}`,
        )}
      </tbody>
      ${spacer(after)}`;
  }

  #renderFoot(cols: DataTableColumn<T>[], actions: boolean) {
    const rows = this.#rows;
    const pageTotals =
      this.pageTotals &&
      cols.some((c) => this.#agg(c) !== "none") &&
      rows.length > 0;
    const totals = this.totals;
    if (!pageTotals && !totals) return nothing;
    return html`<tfoot>
      ${
        pageTotals
          ? this.#renderSummary(cols, actions, this.#t("dtPageTotal"), (c) =>
              formatAggregate(
                c,
                this.#agg(c),
                this.#engine.aggregate(c.key, this.#engine.rows()),
                this.locale,
                this.#fmt,
              ),
            )
          : nothing
      }
      ${
        totals
          ? this.#renderSummary(cols, actions, this.#t("dtTotal"), (c) =>
              c.key in totals
                ? formatAggregate(
                    c,
                    NUMERIC.has(c.type ?? "text") ? "sum" : "count",
                    totals[c.key] as number | string | undefined,
                    this.locale,
                    this.#fmt,
                  )
                : "",
            )
          : nothing
      }
    </tfoot>`;
  }

  #renderSelection() {
    const count = this.selectionCount ?? this._selected.size;
    if (!this.selectable || !count) return nothing;
    const keys = [...this._selected.keys()];
    const rows = [...this._selected.values()];
    return html`<div part="selection" role="status">
      <span>${this.#t("dtSelected", { count })}</span>
      ${this.bulkActions.map(
        (a) =>
          html`<nlc-button
            size="xs"
            variant=${a.variant ?? "light"}
            color=${a.color ?? "primary"}
            ?disabled=${a.disabled}
            data-action=${a.key}
            @click=${() => this.emit("nlc-bulk-action", { action: a, keys, rows })}
            >${
              a.icon
                ? html`<span
                    slot="left-section"
                    class="action-icon"
                    aria-hidden="true"
                    >${a.icon}</span
                  >`
                : nothing
            }${a.label}</nlc-button
          >`,
      )}
      <slot name="bulk-actions"></slot>
      <nlc-button
        size="xs"
        variant="subtle"
        color="neutral"
        @click=${() => this.clearSelection()}
        >${this.#t("dtClearSelection")}</nlc-button
      >
    </div>`;
  }

  /** Page size and pages (`compact`: the panel's line, after the result count; else the footer's). */
  #renderPager(compact = false) {
    const limit = this._view.limit;
    const { count: pages } = this.#engine.pages();
    const sizes = [...new Set([...this.pageSizes, limit])].sort(
      (a, b) => a - b,
    );
    return html`<span class=${compact ? "pager start" : "pager"}>
      <nlc-native-select
        size="xs"
        aria-label=${this.#t("dtRowsPerPage")}
        .data=${sizes.map((s) => ({ value: String(s), label: String(s) }))}
        .value=${String(limit)}
        @change=${(e: Event) => {
          this._page = 1;
          this.#setView({
            limit: Number((e.target as HTMLSelectElement).value),
          });
          this.#queryChanged();
        }}
      ></nlc-native-select>
      ${
        pages > 1
          ? html`<nlc-pagination
              size="xs"
              ?text-controls=${!compact && this.appearance === "cards"}
              total=${pages}
              .value=${this._page}
              @change=${(e: CustomEvent<{ value: number }>) =>
                this.#setPage(e.detail.value)}
            ></nlc-pagination>`
          : nothing
      }
    </span>`;
  }

  #renderFooter(page: ListResponse<T>) {
    const { from, to } = this.#engine.pages();
    // The numbers of the page in bold: the text around them comes from `dtRange`.
    const parts = (this.labels.dtRange ?? str("dtRange")).split(
      /(\{(?:from|to|total)\})/,
    );
    const values: Record<string, string> = {
      "{from}": from.toLocaleString(this.locale),
      "{to}": to.toLocaleString(this.locale),
      "{total}": page.total.toLocaleString(this.locale),
    };
    return html`<div part="footer">
      <span class="range"
        >${parts.map((p) =>
          p === "{from}" || p === "{to}"
            ? html`<strong>${values[p]}</strong>`
            : (values[p] ?? p),
        )}</span
      >
      ${this.#renderPager()}
    </div>`;
  }

  override render() {
    const page = this.#page;
    const cols = this.#visible;
    const actions = !!this.rowActions;
    const busy = this.loading || this._busy;
    const failure = this.error || this._failure;
    const density = this._view.density;
    // drawn first: it counts the body rows (aria-rowcount of the virtual mode)
    const body = this.#renderBody(cols, actions);
    return html`${this.toolbarHidden ? nothing : this.#renderToolbar()}
      ${this.#renderSelection()}
      ${
        failure
          ? html`<div part="error" role="alert">
              <span>${failure}</span>
              ${
                this.dataSource
                  ? html`<nlc-button
                      size="xs"
                      variant="subtle"
                      color="danger"
                      @click=${() => this.reload()}
                      >${this.#t("dtRetry")}</nlc-button
                    >`
                  : nothing
              }
            </div>`
          : nothing
      }
      <div class="frame" part="frame">
        <div class="body">
          <nlc-table
            ?striped=${!this._view.groups.length && !this.expandable}
            part="table"
            sticky-header
            highlight-on-hover
            mobile=${this.mobile}
            class=${density}
            @nlc-sort=${(
              e: CustomEvent<{ key: string; direction: ListSortDir | "" }>,
            ) => {
              e.preventDefault();
              this.#sort(e.detail.key, e.detail.direction);
            }}
            @nlc-group-toggle=${(
              e: CustomEvent<{ row: HTMLElement; expanded: boolean }>,
            ) => {
              const key = e.detail.row.dataset.groupKey ?? "";
              const next = new Set(this._collapsed);
              if (e.detail.expanded) next.delete(key);
              else next.add(key);
              this._collapsed = next;
            }}
          >
            <table
              aria-busy=${busy ? "true" : "false"}
              aria-rowcount=${this.virtual ? this.#itemCount + 1 : nothing}
            >
              ${this.#renderHead(cols, actions)} ${body}
              ${this.#renderFoot(cols, actions)}
            </table>
          </nlc-table>
          ${
            !page.data.length && !busy
              ? html`<slot name="empty"
                  ><nlc-empty-state
                    heading=${this.#t("dtEmpty")}
                  ></nlc-empty-state
                ></slot>`
              : nothing
          }
          ${
            busy
              ? html`<div part="loading">
                  <nlc-loader size="sm"></nlc-loader>
                </div>`
              : nothing
          }
        </div>
        ${this.#renderFooter(page)}
      </div>`;
  }
}

define("nlc-data-table", nlcDataTable);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-data-table": nlcDataTable;
  }
}
