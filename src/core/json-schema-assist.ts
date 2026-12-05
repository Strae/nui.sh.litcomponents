/**
 * Schema-driven assistance for JSON editors (`nlc-json-input` `schema`): from a JSON Schema (the subset below) it
 * derives what fits at the caret — the keys an object accepts (with a default value of the right type), the values a
 * key accepts (enum, const, booleans, examples) — the drill-down tree a value reads from (`x-tree`), and the problems
 * of a parsed value (unknown keys, wrong types, missing required keys, values outside the enum). Pure; unit-tested in
 * `test/unit/json-schema-assist.test.ts`.
 *
 * Supported keywords: `type` (string or array), `properties`, `required`, `additionalProperties` (boolean or schema),
 * `items` (schema), `enum`, `const`, `oneOf`/`anyOf` (object variants are merged for completion; a value is checked
 * against the variants), `allOf` (merged; an entry `{ if: { properties: { k: { const } } }, then }` applies `then` to
 * a value whose `k` is that const, and offers its keys for completion), `$ref` to `#/$defs/…` or `#/definitions/…`
 * of the root schema, `default`, `examples`, `title`, `description`. Extensions:
 *
 * - `x-tree`: the name of a drill-down tree (`nlc-json-input` `trees`) a string value is chosen from — a field path,
 *   an entity type, a role… The editor opens the shared picker there and writes the picked path.
 * - `x-expression`: `true` when the string may hold `${ … }` expressions (the variables picker opens inside them).
 * - `x-labels`: labels of the `enum` values, in the same order.
 */
import type {
  JsonCaretContext,
  JsonCompletion,
  JsonPathStep,
} from "./json-context";

export interface JsonAssistSchema {
  type?: string | string[];
  title?: string;
  description?: string;
  properties?: Record<string, JsonAssistSchema>;
  required?: string[];
  additionalProperties?: boolean | JsonAssistSchema;
  items?: JsonAssistSchema;
  enum?: unknown[];
  const?: unknown;
  oneOf?: JsonAssistSchema[];
  anyOf?: JsonAssistSchema[];
  allOf?: JsonAssistSchema[];
  if?: JsonAssistSchema;
  then?: JsonAssistSchema;
  $ref?: string;
  $defs?: Record<string, JsonAssistSchema>;
  default?: unknown;
  examples?: unknown[];
  "x-tree"?: string;
  "x-expression"?: boolean;
  "x-labels"?: string[];
  [key: string]: unknown;
}

/** A problem of a value against its schema. */
export interface JsonSchemaIssue {
  /** Path of the value (`[]` = the root). */
  path: JsonPathStep[];
  kind: "unknown-key" | "type" | "required" | "enum";
  /** The key (unknown or missing), or the expected type / values. */
  detail: string;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/** Follows `$ref` (to `#/…` of `root`), up to 10 hops. */
function deref(
  schema: JsonAssistSchema | undefined,
  root: JsonAssistSchema | undefined,
): JsonAssistSchema | undefined {
  let s = schema;
  for (let i = 0; s && typeof s.$ref === "string" && i < 10; i++) {
    const ref = s.$ref;
    if (!ref.startsWith("#/") || !root) return undefined;
    let node: unknown = root;
    for (const part of ref.slice(2).split("/"))
      node = isObject(node)
        ? node[part.replace(/~1/g, "/").replace(/~0/g, "~")]
        : undefined;
    const { $ref: _ref, ...rest } = s;
    // sibling keywords of `$ref` (2020-12) are kept over the target
    s = isObject(node)
      ? ({ ...(node as JsonAssistSchema), ...rest } as JsonAssistSchema)
      : undefined;
  }
  return s;
}

/** The `then` of the `allOf` entries with an `if` (all of them: completion does not know the values). */
function conditional(
  schema: JsonAssistSchema,
  root: JsonAssistSchema | undefined,
): JsonAssistSchema[] {
  return (schema.allOf ?? [])
    .filter((e) => e.if && e.then)
    .map((e) => deref(e.then, root))
    .filter(Boolean) as JsonAssistSchema[];
}

/** The plain `allOf` entries (no `if`), resolved. */
function plainAll(
  schema: JsonAssistSchema,
  root: JsonAssistSchema | undefined,
): JsonAssistSchema[] {
  return (schema.allOf ?? [])
    .filter((e) => !e.if)
    .map((e) => deref(e, root))
    .filter(Boolean) as JsonAssistSchema[];
}

/** The variants of a schema (`oneOf`/`anyOf` and the `then` of `allOf`), or the schema itself. */
function variants(
  schema: JsonAssistSchema,
  root?: JsonAssistSchema,
): JsonAssistSchema[] {
  const list = [
    ...(schema.oneOf ?? schema.anyOf ?? []),
    ...conditional(schema, root),
  ]
    .map((v) => deref(v, root))
    .filter(Boolean) as JsonAssistSchema[];
  return list.length ? list : [schema];
}

/** The types a schema allows (`[]`: any). */
export function schemaTypes(
  schema: JsonAssistSchema | undefined,
  root: JsonAssistSchema | undefined = schema,
): string[] {
  const s = deref(schema, root);
  if (!s) return [];
  if (s.type) return Array.isArray(s.type) ? s.type : [s.type];
  if (s.properties) return ["object"];
  if (s.items) return ["array"];
  if (s.const !== undefined) return [jsonType(s.const)];
  if (s.enum?.length) return [...new Set(s.enum.map(jsonType))];
  const nested = [
    ...(s.oneOf ?? s.anyOf ?? []),
    ...plainAll(s, root),
    ...conditional(s, root),
  ].flatMap((v) => schemaTypes(v, root));
  return [...new Set(nested)];
}

/** The JSON type of a value (`integer` is reported as `number`). */
export function jsonType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value === "object" ? "object" : typeof value;
}

/** The properties an object schema accepts, merging `allOf` and the object variants of `oneOf`/`anyOf`/`if…then`. */
export function schemaProperties(
  schema: JsonAssistSchema | undefined,
  root: JsonAssistSchema | undefined = schema,
): Record<string, JsonAssistSchema> {
  const s = deref(schema, root);
  if (!s) return {};
  const out: Record<string, JsonAssistSchema> = {};
  for (const v of [...plainAll(s, root), ...variants(s, root)])
    if (v !== s) Object.assign(out, schemaProperties(v, root));
  // the schema's own properties win over what its variants say of the same key
  if (s.properties) Object.assign(out, s.properties);
  return out;
}

/** The keys an object schema requires (its own, its `allOf`, a single variant's). */
function schemaRequired(
  schema: JsonAssistSchema,
  root?: JsonAssistSchema,
): string[] {
  const one = schema.oneOf ?? schema.anyOf;
  return [
    ...new Set([
      ...(schema.required ?? []),
      ...plainAll(schema, root).flatMap((e) => e.required ?? []),
      ...(one?.length === 1 ? (deref(one[0], root)?.required ?? []) : []),
    ]),
  ];
}

/** The schema of the value at `path` (object keys and array indexes), or undefined when the schema does not say. */
export function schemaAt(
  schema: JsonAssistSchema | undefined,
  path: readonly JsonPathStep[],
): JsonAssistSchema | undefined {
  const root = schema;
  let current = deref(schema, root);
  for (const step of path) {
    if (!current) return undefined;
    if (typeof step === "number") {
      const items = [
        current,
        ...plainAll(current, root),
        ...variants(current, root),
      ]
        .map((v) => v.items)
        .find(Boolean);
      current = deref(items, root);
      continue;
    }
    const props = schemaProperties(current, root);
    if (props[step]) {
      current = deref(props[step], root);
      continue;
    }
    const extra = [current, ...variants(current, root)]
      .map((v) => v.additionalProperties)
      .find((a) => isObject(a));
    current = isObject(extra)
      ? deref(extra as JsonAssistSchema, root)
      : undefined;
  }
  // the root's `$defs` stay reachable from what is returned (a nested `$ref`)
  return current && root?.$defs && !current.$defs
    ? { ...current, $defs: root.$defs }
    : current;
}

/** The value written after a new key: the default, else an empty value of its first type. */
export function emptyValueFor(
  schema: JsonAssistSchema | undefined,
  root: JsonAssistSchema | undefined = schema,
): unknown {
  const s = deref(schema, root);
  if (!s) return "";
  if (s.default !== undefined) return s.default;
  if (s.const !== undefined) return s.const;
  switch (schemaTypes(s, root)[0]) {
    case "object":
      return {};
    case "array":
      return [];
    case "number":
    case "integer":
      return 0;
    case "boolean":
      return false;
    case "null":
      return null;
    default:
      return "";
  }
}

/** A short text for the list: the title, else the type. */
function detailOf(
  schema: JsonAssistSchema,
  required: boolean,
  root?: JsonAssistSchema,
): string {
  const s = deref(schema, root) ?? schema;
  const type = schemaTypes(s, root).join(" | ");
  const head = s.title ?? type;
  return required ? `${head} *` : head;
}

/**
 * What fits at the caret according to `schema`: in a key position the keys the object accepts (required ones first),
 * each written with its empty value; in a value position the enum / const values, `true`/`false`, the examples.
 */
export function schemaCompletions(
  schema: JsonAssistSchema | undefined,
  ctx: JsonCaretContext,
): JsonCompletion[] {
  if (!schema || ctx.kind === "none") return [];
  if (ctx.kind === "key") {
    const container = schemaAt(schema, ctx.path);
    if (!container) return [];
    const required = new Set(schemaRequired(container, container));
    return Object.entries(schemaProperties(container, container))
      .filter(([key]) => !ctx.siblings.includes(key))
      .sort(([a], [b]) => Number(required.has(b)) - Number(required.has(a)))
      .map(([key, sub]) => ({
        insert: key,
        label: key,
        detail: detailOf(sub, required.has(key), container),
        value: emptyValueFor(sub, container),
      }));
  }
  if (ctx.key === undefined) return [];
  const target = schemaAt(schema, [...ctx.path, ctx.key]);
  if (!target) return [];
  const out: JsonCompletion[] = [];
  const add = (value: unknown, label?: string, detail?: string) => {
    const insert = JSON.stringify(value);
    if (!out.some((c) => c.insert === insert))
      out.push({
        insert,
        label: label ?? insert,
        ...(detail ? { detail } : {}),
      });
  };
  for (const v of [target, ...variants(target, target)]) {
    if (v.const !== undefined) add(v.const, undefined, v.title);
    (v.enum ?? []).forEach((value, i) =>
      add(value, undefined, v["x-labels"]?.[i]),
    );
  }
  if (schemaTypes(target, target).includes("boolean")) {
    add(true);
    add(false);
  }
  for (const example of target.examples ?? [])
    add(example, undefined, "example");
  return out;
}

/** The `x-tree` name of the string value at the caret (a value position inside a string), if the schema has one. */
export function schemaTreeAt(
  schema: JsonAssistSchema | undefined,
  ctx: JsonCaretContext,
): string | undefined {
  if (!schema || ctx.kind !== "value" || ctx.key === undefined)
    return undefined;
  const target = schemaAt(schema, [...ctx.path, ctx.key]);
  if (!target) return undefined;
  // an array of tree values: its items
  return (
    target["x-tree"] ??
    (schemaTypes(target, target).includes("array")
      ? deref(target.items, target)?.["x-tree"]
      : undefined)
  );
}

/** True when `value` matches one of `types` (`integer` needs a whole number). */
function typeMatches(value: unknown, types: string[]): boolean {
  if (!types.length) return true;
  const actual = jsonType(value);
  return types.some((t) =>
    t === "integer"
      ? typeof value === "number" && Number.isInteger(value)
      : t === actual,
  );
}

/** True when the `if` of an `allOf` entry holds for `v` (the `properties` with a `const`, the subset in use). */
function ifHolds(cond: JsonAssistSchema, v: unknown): boolean {
  if (!isObject(v) || !cond.properties) return false;
  return Object.entries(cond.properties).every(
    ([k, sub]) =>
      sub.const === undefined ||
      JSON.stringify(v[k]) === JSON.stringify(sub.const),
  );
}

/** The problems of `value` against `schema` (at most `limit`); an empty list when it fits or the schema is silent. */
export function schemaIssues(
  schema: JsonAssistSchema | undefined,
  value: unknown,
  limit = 20,
  root: JsonAssistSchema | undefined = schema,
): JsonSchemaIssue[] {
  const out: JsonSchemaIssue[] = [];
  const walk = (
    raw: JsonAssistSchema | undefined,
    v: unknown,
    path: JsonPathStep[],
  ) => {
    const s = deref(raw, root);
    if (!s || out.length >= limit) return;
    // a string holding an expression may resolve to any type
    if (typeof v === "string" && v.includes("${")) return;
    const alternatives = s.oneOf ?? s.anyOf;
    if (alternatives?.length) {
      // the first variant the value fits without problems, else the problems of the closest one
      let best: JsonSchemaIssue[] | undefined;
      for (const alt of alternatives) {
        const merged = {
          ...s,
          oneOf: undefined,
          anyOf: undefined,
          ...deref(alt, root),
        } as JsonAssistSchema;
        const found = schemaIssues(merged, v, limit, root).map((i) => ({
          ...i,
          path: [...path, ...i.path],
        }));
        if (!found.length) return;
        if (!best || found.length < best.length) best = found;
      }
      out.push(...(best ?? []).slice(0, limit - out.length));
      return;
    }
    // `allOf`: plain entries apply as they are, `if … then` entries when their condition holds; the `then` that applies
    // decides the keys of the object (an `additionalProperties: false` there lists them all)
    const applied = (s.allOf ?? [])
      .flatMap((e) =>
        e.if
          ? ifHolds(e.if, v) && e.then
            ? [deref(e.then, root)!]
            : []
          : [deref(e, root)!],
      )
      .filter(Boolean);
    if (applied.length) {
      const { allOf: _all, ...own } = s;
      const ownProps = own.properties ?? {};
      for (const a of applied) {
        const merged = {
          ...a,
          properties: { ...ownProps, ...(a.properties ?? {}) },
        } as JsonAssistSchema;
        walk(merged, v, path);
      }
      // the parts of the schema itself that the entries do not cover (its type, enum, required keys)
      walk(
        {
          ...own,
          properties: undefined,
          additionalProperties: undefined,
        } as JsonAssistSchema,
        v,
        path,
      );
      return;
    }
    const types = schemaTypes(s, root);
    if (!typeMatches(v, types)) {
      out.push({ path, kind: "type", detail: types.join(" | ") });
      return;
    }
    if (
      s.const !== undefined &&
      JSON.stringify(s.const) !== JSON.stringify(v)
    ) {
      out.push({ path, kind: "enum", detail: JSON.stringify(s.const) });
      return;
    }
    if (
      s.enum?.length &&
      !s.enum.some((e) => JSON.stringify(e) === JSON.stringify(v))
    ) {
      out.push({
        path,
        kind: "enum",
        detail: s.enum.map((e) => JSON.stringify(e)).join(", "),
      });
      return;
    }
    if (isObject(v)) {
      const props = s.properties ?? {};
      for (const key of s.required ?? [])
        if (
          !(key in v) &&
          !out.some(
            (i) =>
              i.kind === "required" &&
              i.detail === key &&
              formatJsonPath(i.path) === formatJsonPath(path),
          )
        )
          out.push({ path, kind: "required", detail: key });
      for (const [key, child] of Object.entries(v)) {
        if (props[key]) walk(props[key], child, [...path, key]);
        else if (s.additionalProperties === false && s.properties)
          out.push({ path, kind: "unknown-key", detail: key });
        else if (isObject(s.additionalProperties))
          walk(s.additionalProperties as JsonAssistSchema, child, [
            ...path,
            key,
          ]);
      }
    } else if (Array.isArray(v) && s.items)
      v.forEach((item, i) => walk(s.items, item, [...path, i]));
  };
  walk(schema, value, []);
  return out.slice(0, limit);
}

/** A path as text for messages (`a.b[2].c`, the root `$`). */
export function formatJsonPath(path: readonly JsonPathStep[]): string {
  if (!path.length) return "$";
  return path
    .map((p, i) => (typeof p === "number" ? `[${p}]` : i ? `.${p}` : p))
    .join("");
}
