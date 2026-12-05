// Pure model of nlc-data-table: column and filter definitions, cell values, aggregates, formatting, and filter
// values → standard `ListFilter`s. Grouping, selection and the column layout are in `data-table-engine.ts`.
import {
  type DateGranularity,
  type ListFilter,
  compareValues,
  dateBucketBounds,
  dayRangeFilters,
  readPath,
  toDate,
} from "../../core/list-query";
import { parseISODate } from "../../core/date";

export type DataTableColumnType =
  | "text"
  | "number"
  | "currency"
  | "percent"
  | "date"
  | "datetime"
  | "boolean"
  | "enum";

export type DataTableAggregate =
  "none" | "sum" | "avg" | "min" | "max" | "count" | "distinct";

export type DataTablePin = "start" | "end";

/** An option of an `enum` column (or a `select` filter); `color` makes it a badge. */
export interface DataTableOption {
  value: string;
  label: string;
  /** Theme color of the badge: `primary`, `neutral`, `success`, `warning`, `danger`, `info`. */
  color?: string;
  /** Rows with this value, shown in brackets by a `segments` filter. */
  count?: number;
}

export interface DataTableColumn<T = any> {
  /** Column id, sort field and default value path (dotted: `buyer_company.name`). */
  key: string;
  label: string;
  /** Default `text`. Drives alignment, formatting, sorting, grouping and aggregates. */
  type?: DataTableColumnType;
  /** Value path when it differs from `key` (e.g. `fields.totalAmount`). */
  path?: string;
  /** Value accessor; wins over `path`. */
  value?: (row: T) => unknown;
  /** Custom cell content (a string or a Lit template). */
  render?: (value: unknown, row: T) => unknown;
  /** `Intl` options for numbers or dates. */
  format?: Intl.NumberFormatOptions & Intl.DateTimeFormatOptions;
  /** ISO 4217 code of a `currency` column, or a function reading it from the row. */
  currency?: string | ((row: T) => string | null | undefined);
  /** Labels (and badge colors) of the values of an `enum` column. */
  options?: DataTableOption[];
  /** Server-side sort on `key`. Default true. */
  sortable?: boolean;
  /** Can be hidden from the column menu. Default true. */
  hideable?: boolean;
  /** Hidden by default. */
  hidden?: boolean;
  /** Pinned by default. */
  pinned?: DataTablePin;
  /** Offered in "Group by". Default: true except numbers. */
  groupable?: boolean;
  /** Aggregates offered for the column. Default by type. */
  aggregates?: DataTableAggregate[];
  /** Default aggregate (group subtotal and page total). Default `sum` for numbers. */
  aggregate?: DataTableAggregate;
  /** CSS width, e.g. `8rem`. */
  width?: string;
  /**
   * Extra content of the column header, on its own line under the label (e.g. a field that sets the column on every
   * row). Clicks and keys inside it do not sort the column.
   */
  header?: unknown;
  /**
   * A composite column (e.g. a code with the customer under it): the single values it shows. The column itself is
   * display only (never sorted); each part is a column of its own, hidden by default, offered under it in *Options*
   * and sorted on its own value.
   */
  parts?: DataTableColumn<T>[];
}

export type DataTableFilterType =
  "text" | "select" | "boolean" | "number" | "date" | "datetime";

/** How a date filter reads its value: the bucket holding `date`, or `from`–`to`. */
export type DateFilterMode = DateGranularity | "range";

export interface DataTableFilter {
  /** Field of the query (`ListFilter.field`). */
  key: string;
  label: string;
  type: DataTableFilterType;
  /** `select` options. */
  options?: DataTableOption[];
  /** `select`: several values (`__in`). */
  multiple?: boolean;
  /**
   * Single `select` (and `boolean`): `segments` shows the options as one switch ("All", then one per option, with the
   * option's `count` in brackets), `select` as a drop-down. Default: segments in the quick search when there are at
   * most `SEGMENT_MAX_OPTIONS` options, else a drop-down.
   */
  display?: "select" | "segments";
  /** Shown in the toolbar; the others are in the advanced search panel. */
  quick?: boolean;
  /** Heading of the advanced panel section (e.g. a relation: "Customer"). */
  group?: string;
  placeholder?: string;
  /** Date modes offered. Default `day`, `week`, `month`, `quarter`, `year`, `range`. */
  modes?: DateFilterMode[];
}

/** Most options of a quick single-select filter shown as a switch (segments) by default. */
export const SEGMENT_MAX_OPTIONS = 10;

/**
 * The columns of the table with the parts of the composite columns after their column: the composite column is not
 * sortable, each part is a column of its own (hidden unless it says otherwise) marked with `partOf`. Parts need keys
 * of their own: give the composite column a key other than its fields' (e.g. `number:view`).
 */
export function expandColumns<T>(
  columns: readonly DataTableColumn<T>[],
): Array<DataTableColumn<T> & { partOf?: string }> {
  // A part repeating the key of a column would share its view state (order, visibility): it is left out.
  const keys = new Set(columns.map((c) => c.key));
  return columns.flatMap((c) => {
    if (!c.parts?.length) return [c];
    const { parts, ...column } = c;
    return [
      { ...column, sortable: false },
      ...parts
        .filter((p) => !keys.has(p.key) && (keys.add(p.key), true))
        .map((p) => ({ ...p, hidden: p.hidden ?? true, partOf: c.key })),
    ];
  });
}

export interface NumberFilterValue {
  min?: string;
  max?: string;
}
export interface DateFilterValue {
  mode: DateFilterMode;
  /** `YYYY-MM-DD`: the bucket holding this day. */
  date?: string;
  from?: string;
  to?: string;
}
export type DataTableFilterValue =
  string | string[] | NumberFilterValue | DateFilterValue;

export interface DataTableGrouping {
  key: string;
  granularity?: DateGranularity;
}

export interface DataTableGroup<T = any> {
  key: string;
  /** The value the group stands for (first row's value; dates: the bucket key). */
  value: unknown;
  /** Every row of the group, nested groups included. */
  rows: T[];
  /** Grouping level (0: outermost). */
  level?: number;
  /** Keys of the group and of its parents (unique in the table; the key itself at the outermost level). */
  path?: string;
}

/** Most nesting levels with a tint and a bar of their own (`--nlc-table-group-bg-1..3`, `--nlc-table-group-bar-1..3`). */
export const GROUP_TINT_LEVELS = 3;

/**
 * Marks of a row inside a group of the given level (0: outermost): `depth`, the tint level (deeper levels share the
 * last tint), `bars`, one bar per containing level (the group's own included), and `stripe` for the alternate rows,
 * counted from the first row of the group (`index` within the group), so the stripes restart in every group.
 */
export function groupRowMarks(level: number, index = 0) {
  const depth = Math.max(0, Math.min(level, GROUP_TINT_LEVELS - 1));
  return { depth, bars: depth + 1, stripe: index % 2 === 1 };
}

export const NUMERIC: ReadonlySet<DataTableColumnType> = new Set([
  "number",
  "currency",
  "percent",
]);
export const DATES: ReadonlySet<DataTableColumnType> = new Set([
  "date",
  "datetime",
]);
export const DATE_GRANULARITIES: DateGranularity[] = [
  "day",
  "week",
  "month",
  "quarter",
  "year",
];
export const DATE_MODES: DateFilterMode[] = [...DATE_GRANULARITIES, "range"];

const typeOf = (c: DataTableColumn) => c.type ?? "text";

/** Aggregates a column offers. */
export function columnAggregates(c: DataTableColumn): DataTableAggregate[] {
  if (c.aggregates) return c.aggregates;
  const t = typeOf(c);
  if (NUMERIC.has(t)) return ["sum", "avg", "min", "max", "count"];
  if (DATES.has(t)) return ["min", "max", "count"];
  return ["count", "distinct"];
}

/** Default aggregate: sum for numbers and currency, average for percentages. */
export function defaultAggregate(c: DataTableColumn): DataTableAggregate {
  if (c.aggregate) return c.aggregate;
  const t = typeOf(c);
  return t === "percent" ? "avg" : NUMERIC.has(t) ? "sum" : "none";
}

/** Uses the explicit column setting when present; otherwise numerical columns stay ungrouped. */
export const isGroupable = (c: DataTableColumn) =>
  c.groupable ?? !NUMERIC.has(typeOf(c));

/** Reads a cell through its custom accessor, falling back to the configured field path or key. */
export function cellValue<T>(c: DataTableColumn<T>, row: T): unknown {
  return c.value ? c.value(row) : readPath(row, c.path ?? c.key);
}

const toNumber = (v: unknown) => {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** Aggregate of a column over rows (`undefined` when there is nothing to show). */
export function aggregate<T>(
  c: DataTableColumn<T>,
  rows: readonly T[],
  kind: DataTableAggregate,
): number | string | undefined {
  if (kind === "none") return undefined;
  const values = rows
    .map((r) => cellValue(c, r))
    .filter((v) => v !== null && v !== undefined && v !== "");
  if (kind === "count") return values.length;
  if (kind === "distinct") return new Set(values.map(String)).size;
  if (DATES.has(typeOf(c))) {
    if (!values.length) return undefined;
    const sorted = [...values].sort((a, b) => compareValues(a, b));
    return String(kind === "min" ? sorted[0] : sorted[sorted.length - 1]);
  }
  const nums = values.map(toNumber).filter((n) => n !== undefined);
  if (!nums.length) return undefined;
  switch (kind) {
    case "sum":
      return nums.reduce((s, n) => s + n, 0);
    case "avg":
      return nums.reduce((s, n) => s + n, 0) / nums.length;
    case "min":
      return Math.min(...nums);
    default:
      return Math.max(...nums);
  }
}

// ── Formatting ───────────────────────────────────────────────────────────────

const nf = new Map<string, Intl.NumberFormat>();
const numberFormat = (locale: string, o: Intl.NumberFormatOptions) => {
  const k = locale + JSON.stringify(o);
  let f = nf.get(k);
  if (!f) nf.set(k, (f = new Intl.NumberFormat(locale, o)));
  return f;
};

export interface FormatStrings {
  yes: string;
  no: string;
}

/** Display text of a value of the column (`""` for empty values). */
export function formatValue<T>(
  c: DataTableColumn<T>,
  value: unknown,
  row: T | undefined,
  locale: string,
  s: FormatStrings,
): string {
  if (value === null || value === undefined || value === "") return "";
  const t = typeOf(c);
  if (NUMERIC.has(t)) {
    const n = toNumber(value);
    if (n === undefined) return String(value);
    if (t === "percent")
      return numberFormat(locale, {
        style: "percent",
        maximumFractionDigits: 2,
        ...c.format,
      }).format(n / 100);
    if (t === "currency") {
      const code =
        typeof c.currency === "function" ? row && c.currency(row) : c.currency;
      return numberFormat(
        locale,
        code
          ? { style: "currency", currency: code, ...c.format }
          : {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
              ...c.format,
            },
      ).format(n);
    }
    return numberFormat(locale, c.format ?? {}).format(n);
  }
  if (DATES.has(t)) {
    const d = toDate(value);
    if (!d) return String(value);
    return new Intl.DateTimeFormat(
      locale,
      c.format ??
        (t === "date"
          ? { dateStyle: "medium" }
          : { dateStyle: "medium", timeStyle: "short" }),
    ).format(d);
  }
  if (t === "boolean") {
    const v = value === true || value === "true" || value === 1;
    return v ? s.yes : s.no;
  }
  if (typeof value === "object") {
    const named = value as { name?: unknown; label?: unknown; id?: unknown };
    return String(named.name ?? named.label ?? named.id ?? "");
  }
  return optionOf(c.options, value)?.label ?? String(value);
}

/** Finds the option whose serialized value matches a cell value. */
export const optionOf = (options: DataTableOption[] | undefined, v: unknown) =>
  options?.find((o) => o.value === String(v));

/** Display text of an aggregate (counts as plain integers, dates as dates). */
export function formatAggregate<T>(
  c: DataTableColumn<T>,
  kind: DataTableAggregate,
  value: number | string | undefined,
  locale: string,
  s: FormatStrings,
): string {
  if (value === undefined) return "";
  if (kind === "count" || kind === "distinct")
    return numberFormat(locale, {}).format(Number(value));
  // One currency per column only: mixed currencies show plain amounts.
  const plain =
    typeof c.currency === "function" ? { ...c, currency: undefined } : c;
  return formatValue(plain, value, undefined, locale, s);
}

/** Header label of a date bucket: `20 Oct 2026`, `W43 2026`, `October 2026`, `Q4 2026`, `2026`. */
export function bucketLabel(
  key: string,
  granularity: DateGranularity,
  locale: string,
  labels: { week: string; quarter: string },
): string {
  const [year, part] = key.split(/-[WQ]?/);
  if (granularity === "week")
    return labels.week
      .replace("{week}", String(+part!))
      .replace("{year}", year!);
  if (granularity === "quarter")
    return labels.quarter.replace("{quarter}", part!).replace("{year}", year!);
  if (granularity === "year") return key;
  const d =
    granularity === "month"
      ? new Date(+year!, +part! - 1, 1)
      : parseISODate(key);
  if (!d) return key;
  return new Intl.DateTimeFormat(
    locale,
    granularity === "month"
      ? { month: "long", year: "numeric" }
      : { dateStyle: "medium" },
  ).format(d);
}

// ── Filters ──────────────────────────────────────────────────────────────────

/** True when a filter value restricts the results. */
export function isActive(value: DataTableFilterValue | undefined): boolean {
  if (value === undefined || value === "") return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "string") return true;
  if ("mode" in value)
    return value.mode === "range" ? !!(value.from || value.to) : !!value.date;
  return !!(value.min || value.max);
}

/** Standard query filters for the value of a filter definition. */
export function filterToQuery(
  def: DataTableFilter,
  value: DataTableFilterValue | undefined,
): ListFilter[] {
  if (!isActive(value)) return [];
  const field = def.key;
  if (Array.isArray(value)) return [{ field, op: "in", value }];
  if (typeof value === "string") return [{ field, op: "eq", value }];
  if ("mode" in value!) {
    const time = def.type === "datetime";
    if (value.mode === "range")
      return dayRangeFilters(
        field,
        parseISODate(value.from),
        parseISODate(value.to),
        time,
      );
    const bounds = dateBucketBounds(value.date, value.mode);
    return bounds ? dayRangeFilters(field, bounds[0], bounds[1], time) : [];
  }
  const v = value as NumberFilterValue;
  return [
    ...(v.min ? [{ field, op: "min" as const, value: v.min }] : []),
    ...(v.max ? [{ field, op: "max" as const, value: v.max }] : []),
  ];
}
