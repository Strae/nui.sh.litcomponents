// Headless engine of nlc-data-table on TanStack Table (`@tanstack/table-core`): column order, visibility and
// pinning, sort and page state, row selection (with Shift ranges), grouping and aggregates. The component keeps the
// view it saves (`DataTableState`) and its rendering; the engine is fed that state on every `sync()` (controlled
// slices) and answers the questions the rendering asks. Sorting, filtering and paging stay server-side (`manual*`):
// the engine never sorts, filters or slices the rows of the page.
import {
  type Column,
  type Row,
  type RowSelectionState,
  type Table,
  type Updater,
  columnGroupingFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnVisibilityFeature,
  constructAggregationFn,
  constructTable,
  createGroupedRowModel,
  functionalUpdate,
  rowAggregationFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
} from "@tanstack/table-core";
import { storeReactivityBindings } from "@tanstack/table-core/store-reactivity-bindings";
import {
  type DateGranularity,
  compareValues,
  dateBucket,
  readPath,
} from "../../core/list-query";
import {
  type DataTableAggregate,
  type DataTableColumn,
  type DataTableGroup,
  type DataTableGrouping,
  type DataTablePin,
  DATES,
  aggregate,
  cellValue,
} from "./data-table-model";

const KINDS: DataTableAggregate[] = [
  "sum",
  "avg",
  "min",
  "max",
  "count",
  "distinct",
];

/** The columns the rows are grouped by, one per level (a field of `groupings` or a column): never shown. */
const GROUP = "__nlc_group";
// The id names the level, the field and its interval: TanStack caches the grouping value of each row by column id, so
// a level grouped by another field must not reuse the id (it would keep the old values).
const groupId = (level: number, g: DataTableGrouping) =>
  `${GROUP}${level}:${g.key}:${g.granularity ?? ""}`;
/** Separator of the levels in the path key of a nested group. */
export const GROUP_PATH_SEP = "\u001f";

/** The key a value groups by: objects (a related record) by their `id` (else their JSON), not `[object Object]`. */
function groupKey(value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "object") {
    const id = (value as { id?: unknown }).id;
    return id !== undefined && id !== null ? String(id) : JSON.stringify(value);
  }
  return String(value);
}

interface Meta {
  def: DataTableColumn;
}

const features = tableFeatures({
  coreReactivityFeature: storeReactivityBindings(),
  columnOrderingFeature,
  columnVisibilityFeature,
  columnPinningFeature,
  rowSortingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  columnGroupingFeature,
  groupedRowModel: createGroupedRowModel(),
  rowAggregationFeature,
  // One function per aggregate of the table, over the rows it is given (the group's, the page's).
  aggregationFns: Object.fromEntries(
    KINDS.map((kind) => [
      kind,
      constructAggregationFn({
        aggregate: ({ rows, column }) =>
          aggregate(
            (column.columnDef.meta as Meta).def,
            rows.map((r) => r.original),
            kind,
          ),
      }),
    ]),
  ) as Record<DataTableAggregate, ReturnType<typeof constructAggregationFn>>,
});

type F = typeof features;

/** What the engine needs from the component, on every `sync()`. */
export interface DataTableEngineInput<T> {
  columns: DataTableColumn<T>[];
  /** Levels of the current grouping (outermost first), each with its column (or `groupings` field). */
  groups: Array<{ column: DataTableColumn<T>; grouping: DataTableGrouping }>;
  order: string[];
  hidden: string[];
  pins: Record<string, DataTablePin>;
  aggregates: Record<string, DataTableAggregate>;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  /** Rows of the current page (already filtered, sorted and sliced by whoever owns the data). */
  rows: T[];
  page: number;
  limit: number;
  total: number;
  rowKey: string;
  /** Keys of the selected rows (also rows of other pages). */
  selected: string[];
}

/** A group of the page rows, with its nested groups when the rows are grouped by more than one level. */
export interface DataTableEngineGroup<T> extends DataTableGroup<T> {
  /** Keys of the group and of its parents, joined by `GROUP_PATH_SEP`: unique in the table. */
  path: string;
  /** 0 for the outermost level. */
  level: number;
  records: Row<F, any>[];
  children: DataTableEngineGroup<T>[];
}

/** Engine of one data table; `onSelect` receives the keys after every selection change made through it. */
export class DataTableEngine<T> {
  #input?: DataTableEngineInput<T>;
  #defsFor?: unknown[];
  #defs: unknown[] = [];
  #rowKey = "id";

  readonly table: Table<F, any>;

  constructor(private readonly onSelect: (keys: string[]) => void) {
    this.table = constructTable({
      features,
      columns: [],
      data: [] as T[],
      getRowId: (row: T) => String(readPath(row, this.#rowKey) ?? ""),
      manualSorting: true,
      manualPagination: true,
      manualGrouping: false,
      enableRowRangeSelection: true,
      isRowRangeSelectionEvent: (e: unknown) => !!(e as MouseEvent).shiftKey,
      // Group rows are headings: only the records are selected.
      enableRowSelection: (row: Row<F, any>) => !row.getIsGrouped(),
      onRowSelectionChange: (updater: Updater<RowSelectionState>) => {
        const next = functionalUpdate(updater, this.#selection());
        this.onSelect(Object.keys(next).filter((k) => next[k]));
      },
      state: {},
    } as never) as unknown as Table<F, any>;
  }

  #selection(): RowSelectionState {
    return Object.fromEntries(
      (this.#input?.selected ?? []).map((k) => [k, true]),
    );
  }

  /** Feeds the current state; cheap when nothing that shapes the columns changed. */
  sync(input: DataTableEngineInput<T>) {
    this.#input = input;
    this.#rowKey = input.rowKey;
    const shape = [
      input.columns,
      ...input.groups.map((g) => g.column),
      input.groups
        .map((g) => `${g.grouping.key}:${g.grouping.granularity ?? ""}`)
        .join(","),
      JSON.stringify(input.aggregates),
    ];
    if (!this.#defsFor || shape.some((v, i) => v !== this.#defsFor![i])) {
      this.#defsFor = shape;
      this.#defs = this.#columnDefs(input);
    }
    const startPins = input.order.filter((k) => input.pins[k] === "start");
    const endPins = input.order.filter((k) => input.pins[k] === "end");
    this.table.setOptions((o: any) => ({
      ...o,
      columns: this.#defs,
      data: input.rows,
      rowCount: input.total,
      state: {
        columnOrder: input.order,
        columnVisibility: {
          ...Object.fromEntries(
            input.groups.map((g, i) => [groupId(i, g.grouping), false]),
          ),
          ...Object.fromEntries(input.hidden.map((k) => [k, false])),
        },
        columnPinning: { start: startPins, end: endPins },
        sorting: input.sortBy
          ? [{ id: input.sortBy, desc: input.sortDir === "desc" }]
          : [],
        pagination: { pageIndex: input.page - 1, pageSize: input.limit },
        rowSelection: this.#selection(),
        grouping: input.groups.map((g, i) => groupId(i, g.grouping)),
      },
    }));
  }

  #columnDefs(input: DataTableEngineInput<T>) {
    const defs: unknown[] = input.columns.map((c) => ({
      id: c.key,
      accessorFn: (row: T) => cellValue(c, row),
      meta: { def: c } satisfies Meta,
      // the column's aggregate as the view chose it (`none`: no aggregate)
      ...(input.aggregates[c.key] && input.aggregates[c.key] !== "none"
        ? { aggregationFn: input.aggregates[c.key] }
        : {}),
    }));
    input.groups.forEach(({ column: g, grouping }, level) => {
      const dates = DATES.has(g.type ?? "text");
      const granularity: DateGranularity = grouping.granularity ?? "month";
      const bucket = (row: T) => {
        const raw = cellValue(g, row);
        return groupKey(dates ? dateBucket(raw, granularity) : raw);
      };
      defs.push({
        id: groupId(level, grouping),
        accessorFn: bucket,
        getGroupingValue: bucket,
        meta: { def: g } satisfies Meta,
      });
    });
    return defs;
  }

  #column(key: string) {
    return this.table.getColumn(key) as Column<F, any, unknown> | undefined;
  }

  // ── Columns ────────────────────────────────────────────────────────────────

  /** Visible columns in display order: pinned at the start, free, pinned at the end. */
  visible(): DataTableColumn<T>[] {
    const def = (c: { columnDef: { meta?: unknown } }) =>
      (c.columnDef.meta as Meta).def as DataTableColumn<T>;
    return [
      ...this.table.getStartVisibleLeafColumns(),
      ...this.table.getCenterVisibleLeafColumns(),
      ...this.table.getEndVisibleLeafColumns(),
    ]
      .filter((c) => !c.id.startsWith(GROUP))
      .map(def);
  }

  /** Sort direction of a column (`""` when the rows are not sorted by it). */
  sortOf(key: string): "asc" | "desc" | "" {
    return this.#column(key)?.getIsSorted() || "";
  }

  // ── Rows, groups, aggregates ───────────────────────────────────────────────

  /** Records of the page, in the order given. */
  rows(): Row<F, any>[] {
    return this.table.getCoreRowModel().rows;
  }

  /**
   * Groups of the page rows by the grouping levels (dates by bucket), the rows keeping their order inside each group.
   * Every level is ordered by value (`dirOf(level)`), empty values last; a nested group has its `children` and a `path`
   * key made of the keys of its levels (`GROUP_PATH_SEP`), unique in the table.
   */
  groups(
    dirOf: (level: number) => "asc" | "desc" = () => "asc",
  ): DataTableEngineGroup<T>[] {
    const levels = this.#input?.groups ?? [];
    if (!levels.length) return [];
    const build = (
      rows: Row<F, any>[],
      level: number,
      parent: string,
    ): DataTableEngineGroup<T>[] => {
      const g = levels[level]!.column;
      const sign = dirOf(level) === "desc" ? -1 : 1;
      return rows
        .filter((r) => r.getIsGrouped())
        .map((r) => {
          const key = String(r.groupingValue ?? "");
          const path = parent ? `${parent}${GROUP_PATH_SEP}${key}` : key;
          const records = r.getLeafRows().filter((s) => !s.getIsGrouped());
          const first = records[0]?.original;
          const children =
            level + 1 < levels.length ? build(r.subRows, level + 1, path) : [];
          return {
            key,
            path,
            level,
            // the value the group stands for: dates the bucket key, others the first row's value
            value: !key
              ? null
              : DATES.has(g.type ?? "text")
                ? key
                : first === undefined
                  ? key
                  : cellValue(g, first),
            rows: records.map((s) => s.original),
            records,
            children,
          };
        })
        .sort((a, b) =>
          !a.key || !b.key
            ? compareValues(a.key || null, b.key || null)
            : sign * compareValues(a.key, b.key),
        );
    };
    return build(this.table.getGroupedRowModel().rows, 0, "");
  }

  /**
   * Aggregate of a column over some records, with the aggregate the view chose for it (`undefined` when there is
   * nothing to show).
   */
  aggregate(key: string, records: Row<F, any>[]): number | string | undefined {
    const column = this.#column(key);
    if (!column?.getAggregationFns().length) return undefined;
    // An explicit row list is never cached by the engine: excluded rows can change without the data changing.
    return column.getAggregationValue<number | string | undefined>({
      rows: records,
    });
  }

  // ── Selection ──────────────────────────────────────────────────────────────

  isSelected(key: string): boolean {
    return !!this.#selection()[key];
  }

  /** `all`: every record of the page is selected; `some`: a few are. */
  pageSelection(): { all: boolean; some: boolean } {
    const rows = this.rows();
    const n = rows.filter((r) => r.getIsSelected()).length;
    return {
      all: rows.length > 0 && n === rows.length,
      some: n > 0 && n < rows.length,
    };
  }

  /** Toggles a record; a Shift click selects or clears the range from the previous one. */
  toggle(key: string, on: boolean, event?: { shiftKey?: boolean }) {
    const row = this.table.getCoreRowModel().rowsById[key];
    if (!row) return;
    row.getToggleSelectedHandler()({
      target: { checked: on },
      shiftKey: !!event?.shiftKey,
    } as never);
  }

  /** Selects or clears every record of the page (records of other pages keep their state). */
  togglePage(on: boolean) {
    const next = this.#selection();
    for (const r of this.rows())
      if (on) next[r.id] = true;
      else delete next[r.id];
    this.table.setRowSelection(next);
  }

  // ── Pages ──────────────────────────────────────────────────────────────────

  /** Pages, first and last record number of the current page (1-based, 0 when empty). */
  pages(): { count: number; from: number; to: number } {
    const { page, limit, total } = this.#input ?? {
      page: 1,
      limit: 1,
      total: 0,
    };
    return {
      count: Math.max(1, this.table.getPageCount()),
      from: total ? (page - 1) * limit + 1 : 0,
      to: Math.min(page * limit, total),
    };
  }
}
