// List-query contract shared by `nlc-data-table` and its data sources (`GET <resource>?page=…`).
//
//   page=1&limit=20                  1-based page and page size
//   sortBy=invoiceDate&sortDir=desc  one sort field, asc or desc
//   q=acme                           free-text search (only where the endpoint supports it)
//   f_<field>=v                      equals (text: case-insensitive contains)
//   f_<field>__ne=v                  not equal
//   f_<field>__min=v / __max=v       >= / <= (numbers, ISO dates)
//   f_<field>__in=a,b,c              one of the values (comma-separated)
//
// Response: `{ data, total, page, limit }`.
import { pad, toISODate } from "./date";

export type ListSortDir = "asc" | "desc";
export type ListFilterOp = "eq" | "ne" | "min" | "max" | "in";
export type ListScalar = string | number | boolean;

/** One condition on a field; `in` takes an array. */
export interface ListFilter {
  field: string;
  op: ListFilterOp;
  value: ListScalar | ListScalar[];
}

export interface ListQuery {
  /** 1-based. */
  page: number;
  limit: number;
  sortBy?: string;
  sortDir?: ListSortDir;
  /** Free-text search. */
  q?: string;
  filters: ListFilter[];
}

export interface ListResponse<T = unknown> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

/** Loads one page for a query; `signal` aborts a request made stale by a newer query. */
export type ListDataSource<T = unknown> = (
  query: ListQuery,
  options: { signal: AbortSignal },
) => Promise<ListResponse<T>>;

export const LIST_FILTER_PREFIX = "f_";
const SUFFIX: Record<ListFilterOp, string> = {
  eq: "",
  ne: "__ne",
  min: "__min",
  max: "__max",
  in: "__in",
};

/** The query as flat query-string parameters (empty filters are left out). */
export function toListQueryParams(
  query: Partial<ListQuery>,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (query.page) out.page = String(query.page);
  if (query.limit) out.limit = String(query.limit);
  if (query.sortBy) {
    out.sortBy = query.sortBy;
    out.sortDir = query.sortDir ?? "asc";
  }
  if (query.q?.trim()) out.q = query.q.trim();
  for (const f of query.filters ?? []) {
    const value = Array.isArray(f.value)
      ? f.value.map(String).join(",")
      : String(f.value);
    if (value === "") continue;
    out[`${LIST_FILTER_PREFIX}${f.field}${SUFFIX[f.op]}`] = value;
  }
  return out;
}

/** The query as `URLSearchParams`, with optional extra parameters (realm, include…). */
export function toListSearchParams(
  query: Partial<ListQuery>,
  extra?: Record<string, string>,
): URLSearchParams {
  return new URLSearchParams({ ...extra, ...toListQueryParams(query) });
}

/**
 * Reads a query string back into a `ListQuery` (mock servers, tests, deep links).
 * Lenient: unknown parameters are ignored, invalid numbers fall back to the defaults.
 */
export function parseListSearchParams(
  params: URLSearchParams | Record<string, string | undefined>,
  defaults: { limit?: number } = {},
): ListQuery {
  const entries =
    params instanceof URLSearchParams
      ? [...params.entries()]
      : Object.entries(params).filter(
          (e): e is [string, string] => e[1] !== undefined,
        );
  const get = (k: string) => entries.find(([key]) => key === k)?.[1];
  const int = (v: string | undefined, d: number) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : d;
  };
  const filters: ListFilter[] = [];
  for (const [key, value] of entries) {
    if (!key.startsWith(LIST_FILTER_PREFIX) || value === "") continue;
    const name = key.slice(LIST_FILTER_PREFIX.length);
    const op =
      (Object.keys(SUFFIX) as ListFilterOp[]).find(
        (o) => o !== "eq" && name.endsWith(SUFFIX[o]),
      ) ?? "eq";
    const field = name.slice(0, name.length - SUFFIX[op].length);
    if (!field) continue;
    filters.push({
      field,
      op,
      value: op === "in" ? value.split(",").filter(Boolean) : value,
    });
  }
  const sortBy = get("sortBy") || undefined;
  return {
    page: int(get("page"), 1),
    limit: int(get("limit"), defaults.limit ?? 20),
    ...(sortBy
      ? { sortBy, sortDir: get("sortDir") === "desc" ? "desc" : "asc" }
      : {}),
    ...(get("q") ? { q: get("q") } : {}),
    filters,
  };
}

/** Reads a dotted path (`buyer_company.name`) from an object. */
export function readPath(source: unknown, path: string): unknown {
  let value: unknown = source;
  for (const part of path.split(".")) {
    if (value === null || typeof value !== "object") return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

const isNum = (v: unknown) =>
  typeof v === "number" ||
  (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)));

/** Orders two cell values: numbers numerically, the rest as text; empty values last. */
export function compareValues(a: unknown, b: unknown): number {
  const empty = (v: unknown) => v === null || v === undefined || v === "";
  if (empty(a) || empty(b)) return empty(a) ? (empty(b) ? 0 : 1) : -1;
  if (isNum(a) && isNum(b)) return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

function matches(value: unknown, f: ListFilter): boolean {
  const values = Array.isArray(value) ? value : [value];
  const test = (v: unknown): boolean => {
    const target = f.value;
    switch (f.op) {
      case "in":
        return (Array.isArray(target) ? target : [target]).some(
          (t) => String(t) === String(v),
        );
      case "min":
        return v != null && v !== "" && compareValues(v, target) >= 0;
      case "max":
        return v != null && v !== "" && compareValues(v, target) <= 0;
      default: {
        const eq =
          typeof v === "string" &&
          typeof target === "string" &&
          !(isNum(v) && isNum(target))
            ? v.toLowerCase().includes(target.toLowerCase())
            : String(v) === String(target);
        return f.op === "ne" ? !eq : eq;
      }
    }
  };
  return f.op === "ne" ? values.every(test) : values.some(test);
}

/**
 * Applies a query to rows held in memory, with the same meaning as the endpoints
 * (`eq` on text = case-insensitive contains). `q` searches the `search` paths
 * (default: every string value of the row); a path holding a list of texts matches when one of them does.
 */
export function applyListQuery<T>(
  rows: readonly T[],
  query: ListQuery,
  options: {
    get?: (row: T, field: string) => unknown;
    search?: string[];
  } = {},
): ListResponse<T> {
  const get = options.get ?? ((row: T, field: string) => readPath(row, field));
  let out = rows.filter((row) =>
    query.filters.every((f) => matches(get(row, f.field), f)),
  );
  const q = query.q?.trim().toLowerCase();
  if (q) {
    out = out.filter((row) =>
      (options.search
        ? options.search.map((p) => get(row, p))
        : Object.values(row as object)
      ).some((v) =>
        // a list of texts (tags, names) matches when one of them holds the text
        (Array.isArray(v) ? v : [v]).some(
          (x) => typeof x === "string" && x.toLowerCase().includes(q),
        ),
      ),
    );
  }
  if (query.sortBy) {
    const by = query.sortBy;
    const dir = query.sortDir === "desc" ? -1 : 1;
    out = [...out].sort((a, b) => dir * compareValues(get(a, by), get(b, by)));
  }
  const start = (query.page - 1) * query.limit;
  return {
    data: out.slice(start, start + query.limit),
    total: out.length,
    page: query.page,
    limit: query.limit,
  };
}

/**
 * A data source over `fetch`: `GET url?<query>` returning a `ListResponse`. Pass your own
 * `fetch` to add authentication, or write a `ListDataSource` around your HTTP client.
 */
export function createFetchDataSource<T>(
  url: string | URL,
  options: {
    fetch?: typeof fetch;
    params?: Record<string, string>;
    init?: RequestInit;
  } = {},
): ListDataSource<T> {
  return async (query, { signal }) => {
    const target = new URL(String(url), globalThis.location?.href);
    for (const [k, v] of toListSearchParams(query, options.params))
      target.searchParams.set(k, v);
    const res = await (options.fetch ?? fetch)(target, {
      ...options.init,
      signal,
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return (await res.json()) as ListResponse<T>;
  };
}

// ── Date buckets ─────────────────────────────────────────────────────────────
// Shared by date filters (a bucket becomes `__min`/`__max`) and date grouping.

export type DateGranularity = "day" | "week" | "month" | "quarter" | "year";

/** `YYYY-MM-DD` as a local day; other ISO strings and timestamps as instants. */
export function toDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value;
  const s = String(value);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d = m ? new Date(+m[1]!, +m[2]! - 1, +m[3]!) : new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

// ISO 8601 week: weeks start on Monday, week 1 holds the first Thursday.
function isoWeek(d: Date): [year: number, week: number] {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  t.setDate(t.getDate() + 3 - ((t.getDay() + 6) % 7));
  const year = t.getFullYear();
  const jan4 = new Date(year, 0, 4);
  const week =
    1 +
    Math.round(
      ((t.getTime() - jan4.getTime()) / 864e5 - 3 + ((jan4.getDay() + 6) % 7)) /
        7,
    );
  return [year, week];
}

/** Bucket key of a date: `2026-10-20`, `2026-W43`, `2026-10`, `2026-Q4`, `2026`. */
export function dateBucket(
  value: unknown,
  granularity: DateGranularity,
): string | null {
  const d = toDate(value);
  if (!d) return null;
  const y = d.getFullYear();
  switch (granularity) {
    case "day":
      return toISODate(d);
    case "week": {
      const [wy, w] = isoWeek(d);
      return `${wy}-W${pad(w)}`;
    }
    case "month":
      return `${y}-${pad(d.getMonth() + 1)}`;
    case "quarter":
      return `${y}-Q${Math.floor(d.getMonth() / 3) + 1}`;
    default:
      return String(y);
  }
}

/** First and last local day of the bucket holding `value`. */
export function dateBucketBounds(
  value: unknown,
  granularity: DateGranularity,
): [Date, Date] | null {
  const d = toDate(value);
  if (!d) return null;
  const y = d.getFullYear();
  const m = d.getMonth();
  switch (granularity) {
    case "day":
      return [new Date(y, m, d.getDate()), new Date(y, m, d.getDate())];
    case "week": {
      const start = new Date(y, m, d.getDate() - ((d.getDay() + 6) % 7));
      return [
        start,
        new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6),
      ];
    }
    case "month":
      return [new Date(y, m, 1), new Date(y, m + 1, 0)];
    case "quarter": {
      const q = Math.floor(m / 3) * 3;
      return [new Date(y, q, 1), new Date(y, q + 3, 0)];
    }
    default:
      return [new Date(y, 0, 1), new Date(y, 11, 31)];
  }
}

/**
 * `min`/`max` filter values for a day range. Dates give `YYYY-MM-DD`; with `time`, the
 * local day bounds as ISO instants (for date-time fields stored in UTC).
 */
export function dayRangeFilters(
  field: string,
  from: Date | null,
  to: Date | null,
  time = false,
): ListFilter[] {
  const out: ListFilter[] = [];
  const iso = (d: Date, end: boolean) =>
    time
      ? new Date(
          d.getFullYear(),
          d.getMonth(),
          d.getDate(),
          end ? 23 : 0,
          end ? 59 : 0,
          end ? 59 : 0,
          end ? 999 : 0,
        ).toISOString()
      : toISODate(d);
  if (from) out.push({ field, op: "min", value: iso(from, false) });
  if (to) out.push({ field, op: "max", value: iso(to, true) });
  return out;
}
