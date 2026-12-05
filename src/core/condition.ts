/**
 * The guided condition editor: a condition is a list of rows (variable, operator, value) joined by
 * `and` or `or`, written as the bare JSONata the DSL expects (`when`, `that`). `buildCondition` writes the text,
 * `parseCondition` reads back only the text this module writes (and the same shapes typed by hand); any other
 * text returns `undefined` and the editor keeps it as text, untouched.
 *
 * A group may hold other groups (written in parentheses, `a = 1 and (b = 2 or c = 3)`), up to
 * `CONDITION_MAX_DEPTH` levels; a row may compare with another value instead of a literal (`ref`:
 * `total > context.threshold`) and may apply a common function to the data first (`fn`: `$count(rows) > 0`).
 */

export const CONDITION_OPS = [
  "eq",
  "ne",
  "gt",
  "gte",
  "lt",
  "lte",
  "in",
  "notIn",
  "contains",
  "exists",
  "empty",
] as const;
export type ConditionOp = (typeof CONDITION_OPS)[number];

/** A literal on the right of a comparison. */
export type ConditionValue = string | number | boolean;

/** Functions a row may apply to its data before comparing (`$count(rows) > 0`). */
export const CONDITION_FNS = [
  "count",
  "length",
  "sum",
  "max",
  "min",
  "number",
  "string",
  "lowercase",
  "uppercase",
  "trim",
] as const;
export type ConditionFn = (typeof CONDITION_FNS)[number];
/** The functions whose result is a number (the others give a text). */
export const NUMBER_FNS: readonly ConditionFn[] = [
  "count",
  "length",
  "sum",
  "max",
  "min",
  "number",
];

export interface ConditionRow {
  /** Path of a variable (`context.quote.fields.recordState`, `input.amount`). */
  path: string;
  op: ConditionOp;
  /** One value, or the list of an `in`/`notIn`; none for `exists`/`empty`. */
  value?: ConditionValue | ConditionValue[];
  /** Compare with this path instead of `value` (comparisons and `contains`). */
  ref?: string;
  /** A function applied to the data first. */
  fn?: ConditionFn;
}

export interface ConditionGroup {
  join: "and" | "or";
  /** Rows and nested groups, in order. */
  rows: ConditionNode[];
}

export type ConditionNode = ConditionRow | ConditionGroup;

/** How deep groups may nest (the top group is level 1). */
export const CONDITION_MAX_DEPTH = 3;

/** True for a nested group. */
export function isGroup(node: ConditionNode): node is ConditionGroup {
  return Array.isArray((node as ConditionGroup).rows);
}

/** Operators that may compare with another value (`ref`). */
export const OPS_WITH_REF: readonly ConditionOp[] = [
  "eq",
  "ne",
  "gt",
  "gte",
  "lt",
  "lte",
  "contains",
];

const PATH = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/;
const COMPARE: Record<string, string> = {
  eq: "=",
  ne: "!=",
  gt: ">",
  gte: ">=",
  lt: "<",
  lte: "<=",
};

/** Operators that take no value. */
export const OPS_WITHOUT_VALUE: readonly ConditionOp[] = ["exists", "empty"];
/** Operators that take a list of values. */
export const OPS_WITH_LIST: readonly ConditionOp[] = ["in", "notIn"];

/** Checks whether text is a supported field path for the condition DSL. */
export function isPath(text: string): boolean {
  return PATH.test(text);
}

function literal(value: ConditionValue): string {
  if (typeof value === "string")
    return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
  return String(value);
}

/** What is wrong with a row (an i18n suffix), or `""` when it can be written. */
export function checkRow(row: ConditionRow): string {
  if (!isPath(row.path)) return "path";
  if (row.fn && !(CONDITION_FNS as readonly string[]).includes(row.fn))
    return "path";
  if (row.fn && !["eq", "ne", "gt", "gte", "lt", "lte"].includes(row.op))
    return "fn";
  if (OPS_WITHOUT_VALUE.includes(row.op)) return "";
  if (row.ref !== undefined)
    return OPS_WITH_REF.includes(row.op) && isPath(row.ref) ? "" : "ref";
  if (OPS_WITH_LIST.includes(row.op))
    return Array.isArray(row.value) && row.value.length ? "" : "values";
  if (row.value === undefined || row.value === "" || Array.isArray(row.value))
    return "value";
  if (
    ["gt", "gte", "lt", "lte"].includes(row.op) &&
    typeof row.value !== "number"
  )
    return "number";
  return "";
}

function writeRow(row: ConditionRow): string {
  const left = row.fn ? `$${row.fn}(${row.path})` : row.path;
  const right = () =>
    row.ref !== undefined ? row.ref : literal(row.value as ConditionValue);
  switch (row.op) {
    case "exists":
      return `$exists(${left})`;
    case "empty":
      return `$not($exists(${left}))`;
    case "contains":
      return `$contains(${left}, ${right()})`;
    case "in":
    case "notIn": {
      const list = `[${(row.value as ConditionValue[]).map(literal).join(", ")}]`;
      return row.op === "in"
        ? `${left} in ${list}`
        : `$not(${left} in ${list})`;
    }
    default:
      return `${left} ${COMPARE[row.op]} ${right()}`;
  }
}

/** True when every row of the group (and of its groups) can be written and no group is empty. */
export function groupComplete(group: ConditionGroup): boolean {
  return (
    group.rows.length > 0 &&
    group.rows.every((n) => (isGroup(n) ? groupComplete(n) : !checkRow(n)))
  );
}

function writeGroup(group: ConditionGroup, nested: boolean): string {
  const parts = group.rows.map((n) =>
    isGroup(n) ? writeGroup(n, true) : writeRow(n),
  );
  const text = parts.length === 1 ? parts[0]! : parts.join(` ${group.join} `);
  return nested && parts.length > 1 ? `(${text})` : text;
}

/** The JSONata of a group; `""` when it has no row or a row (or a nested group) is incomplete. */
export function buildCondition(group: ConditionGroup): string {
  if (!groupComplete(group)) return "";
  return writeGroup(group, false);
}

// ── Reading ──────────────────────────────────────────────────────────────────

/** Splits at top-level ` and ` / ` or `, outside quotes, brackets and parentheses. */
function splitTop(
  text: string,
): { parts: string[]; join: "and" | "or" } | undefined {
  const parts: string[] = [];
  let join: "and" | "or" | undefined;
  let depth = 0;
  let quote = false;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === "'") quote = false;
      continue;
    }
    if (c === "'") quote = true;
    else if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (depth === 0 && c === " ") {
      const rest = text.slice(i);
      const found = /^ (and|or) /.exec(rest);
      if (found) {
        const word = found[1] as "and" | "or";
        if (join && join !== word) return undefined;
        join = word;
        parts.push(text.slice(start, i));
        start = i + found[0].length;
        i = start - 1;
      }
    }
  }
  if (quote || depth !== 0) return undefined;
  parts.push(text.slice(start));
  return { parts: parts.map((part) => part.trim()), join: join ?? "and" };
}

function readLiteral(text: string): ConditionValue | undefined {
  const t = text.trim();
  if (t === "true") return true;
  if (t === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  const quoted = /^'((?:[^'\\]|\\.)*)'$/.exec(t);
  if (quoted) return quoted[1]!.replace(/\\(.)/g, "$1");
  return undefined;
}

function readList(text: string): ConditionValue[] | undefined {
  const inner = /^\[(.*)\]$/s.exec(text.trim());
  if (!inner) return undefined;
  const items: ConditionValue[] = [];
  let depth = 0;
  let quote = false;
  let start = 0;
  const body = inner[1]!;
  const push = (end: number) => {
    const value = readLiteral(body.slice(start, end));
    if (value === undefined) return false;
    items.push(value);
    return true;
  };
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === "'") quote = false;
    } else if (c === "'") quote = true;
    else if (c === "[" || c === "(") depth++;
    else if (c === "]" || c === ")") depth--;
    else if (c === "," && depth === 0) {
      if (!push(i)) return undefined;
      start = i + 1;
    }
  }
  if (body.trim() && !push(body.length)) return undefined;
  return items.length ? items : undefined;
}

/** The left of a row: a path, or a function of the list applied to one (`$count(rows)`). */
function readLeft(
  text: string,
): { path: string; fn?: ConditionFn } | undefined {
  const t = text.trim();
  if (isPath(t)) return { path: t };
  const m = /^\$([a-z]+)\(\s*([A-Za-z_][\w.]*)\s*\)$/.exec(t);
  if (
    m &&
    (CONDITION_FNS as readonly string[]).includes(m[1]!) &&
    isPath(m[2]!)
  )
    return { path: m[2]!, fn: m[1] as ConditionFn };
  return undefined;
}

/** The right of a comparison: a literal, else a path (`ref`). */
function readRight(
  text: string,
): { value: ConditionValue } | { ref: string } | undefined {
  const value = readLiteral(text);
  if (value !== undefined) return { value };
  const t = text.trim();
  return isPath(t) ? { ref: t } : undefined;
}

const LEFT = "((?:\\$[a-z]+\\(\\s*)?[A-Za-z_][\\w.]*(?:\\s*\\))?)";

function readRow(text: string): ConditionRow | undefined {
  // a function on the left: the same shapes with `$fn(path)` in place of the path
  const withFn = new RegExp(`^${LEFT} (!=|>=|<=|=|>|<) (.+)$`, "s").exec(text);
  if (withFn && withFn[1]!.startsWith("$")) {
    const left = readLeft(withFn[1]!);
    const right = readRight(withFn[3]!);
    const op = (Object.entries(COMPARE).find(
      ([, sign]) => sign === withFn[2],
    ) ?? [])[0];
    if (!left || !right || !op) return undefined;
    return { ...left, op: op as ConditionOp, ...right };
  }
  let m = /^\$exists\(([^()]+)\)$/.exec(text);
  if (m && isPath(m[1]!.trim())) return { path: m[1]!.trim(), op: "exists" };
  m = /^\$not\(\$exists\(([^()]+)\)\)$/.exec(text);
  if (m && isPath(m[1]!.trim())) return { path: m[1]!.trim(), op: "empty" };
  m = /^\$contains\(\s*([A-Za-z_][\w.]*)\s*,\s*(.+)\)$/s.exec(text);
  if (m && isPath(m[1]!)) {
    const right = readRight(m[2]!);
    if (right && "ref" in right)
      return { path: m[1]!, op: "contains", ref: right.ref };
    return right && typeof right.value === "string"
      ? { path: m[1]!, op: "contains", value: right.value }
      : undefined;
  }
  m = /^\$not\(\s*([A-Za-z_][\w.]*) in (\[.*\])\s*\)$/s.exec(text);
  if (m && isPath(m[1]!)) {
    const list = readList(m[2]!);
    return list ? { path: m[1]!, op: "notIn", value: list } : undefined;
  }
  m = /^([A-Za-z_][\w.]*) in (\[.*\])$/s.exec(text);
  if (m && isPath(m[1]!)) {
    const list = readList(m[2]!);
    return list ? { path: m[1]!, op: "in", value: list } : undefined;
  }
  m = /^([A-Za-z_][\w.]*) (!=|>=|<=|=|>|<) (.+)$/s.exec(text);
  if (m && isPath(m[1]!)) {
    const right = readRight(m[3]!);
    if (!right) return undefined;
    const op = (Object.entries(COMPARE).find(([, sign]) => sign === m![2]) ??
      [])[0];
    return op ? { path: m[1]!, op: op as ConditionOp, ...right } : undefined;
  }
  return undefined;
}

/** `( … )` around the whole text (the parentheses match each other), else `undefined`. */
function unwrap(text: string): string | undefined {
  if (!text.startsWith("(") || !text.endsWith(")")) return undefined;
  let depth = 0;
  let quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === "'") quote = false;
      continue;
    }
    if (c === "'") quote = true;
    else if (c === "(") depth++;
    else if (c === ")") {
      depth--;
      if (depth === 0 && i < text.length - 1) return undefined;
    }
  }
  return depth === 0 ? text.slice(1, -1).trim() : undefined;
}

function readGroup(text: string, level: number): ConditionGroup | undefined {
  const split = splitTop(text);
  if (!split) return undefined;
  const rows: ConditionNode[] = [];
  for (const part of split.parts) {
    const inner = unwrap(part);
    if (inner !== undefined) {
      if (level >= CONDITION_MAX_DEPTH) return undefined;
      const group = readGroup(inner, level + 1);
      if (!group) return undefined;
      // a group of one row is that row
      rows.push(group.rows.length === 1 ? group.rows[0]! : group);
      continue;
    }
    const row = readRow(part);
    if (!row) return undefined;
    rows.push(row);
  }
  return { join: split.join, rows };
}

/** The group a text means, or `undefined` when it is not one of the shapes above (kept as text). */
export function parseCondition(text: string): ConditionGroup | undefined {
  const trimmed = text.trim();
  if (!trimmed) return { join: "and", rows: [] };
  const whole = unwrap(trimmed);
  return readGroup(whole ?? trimmed, 1);
}

/** A new nested group with one empty row, joined the other way round from its parent. */
export function newGroup(
  parent: ConditionGroup["join"],
  path = "",
): ConditionGroup {
  return { join: parent === "and" ? "or" : "and", rows: [newRow(path)] };
}

/** Starting row of a new condition. */
export function newRow(path = ""): ConditionRow {
  return { path, op: "eq", value: "" };
}

/** Row after the operator changed: the value is turned into what the new operator takes. */
export function withOp(row: ConditionRow, op: ConditionOp): ConditionRow {
  const fn = row.fn ? { fn: row.fn } : {};
  if (row.ref !== undefined && OPS_WITH_REF.includes(op))
    return { path: row.path, op, ref: row.ref, ...fn };
  return { ...withOpValue(row, op), ...fn };
}

function withOpValue(row: ConditionRow, op: ConditionOp): ConditionRow {
  if (OPS_WITHOUT_VALUE.includes(op)) return { path: row.path, op };
  if (OPS_WITH_LIST.includes(op))
    return {
      path: row.path,
      op,
      value: Array.isArray(row.value)
        ? row.value
        : row.value === undefined || row.value === ""
          ? []
          : [row.value],
    };
  const single = Array.isArray(row.value) ? row.value[0] : row.value;
  const wantsNumber = ["gt", "gte", "lt", "lte"].includes(op);
  return {
    path: row.path,
    op,
    value:
      wantsNumber && typeof single !== "number"
        ? Number.isFinite(Number(single)) &&
          single !== "" &&
          single !== undefined
          ? Number(single)
          : undefined
        : single,
  };
}
