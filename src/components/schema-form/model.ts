/**
 * Model of `nlc-schema-form` (no DOM): how a value described by a JSON Schema (the subset of `core/json-schema-assist.ts`
 * plus `x-tree`) is edited as form fields, and the immutable updates of the value. Unit-tested in
 * `test/unit/schema-form-model.test.ts`.
 */

export type SchemaNode = Record<string, unknown>;

/** How a schema is edited. */
export type SchemaFieldKind =
  /** An object with `properties`: one field per property (unknown keys kept). */
  | "object"
  /** An object of free keys (`additionalProperties` schema): key → value rows. */
  | "map"
  /** A list of texts (`enum` items: a multi-select; `x-tree` items: picked from the tree; else free items). */
  | "tags"
  /** A list of objects: one card per item. */
  | "rows"
  | "enum"
  /** A text picked from a tree (`x-tree`). */
  | "tree"
  | "text"
  | "number"
  | "integer"
  | "boolean"
  /** Anything else (no shape, compositions, objects without properties): JSON. */
  | "json";

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/** The kind of a schema (`undefined` schema: JSON). */
export function fieldKind(schema: unknown): SchemaFieldKind {
  if (!isObj(schema)) return "json";
  if (["anyOf", "oneOf", "allOf", "$ref", "if"].some((k) => k in schema))
    return "json";
  if (
    Array.isArray(schema.enum) &&
    schema.enum.every((v) => typeof v === "string")
  )
    return "enum";
  switch (schema.type) {
    case "string":
      return typeof schema["x-tree"] === "string" ? "tree" : "text";
    case "number":
      return "number";
    case "integer":
      return "integer";
    case "boolean":
      return "boolean";
    case "array": {
      const items = schema.items;
      const k = fieldKind(items);
      if (k === "enum" || k === "tree" || k === "text") return "tags";
      if (k === "object") return "rows";
      return "json";
    }
    case "object":
      if (isObj(schema.properties) && Object.keys(schema.properties).length)
        return "object";
      if (isObj(schema.additionalProperties)) {
        const v = fieldKind(schema.additionalProperties);
        return v === "json" || v === "object" || v === "rows" || v === "map"
          ? "json"
          : "map";
      }
      return "json";
    default:
      return "json";
  }
}

/** The properties of an object schema, in order, with `required`. */
export function propertiesOf(
  schema: unknown,
): Array<{ key: string; schema: SchemaNode; required: boolean }> {
  if (!isObj(schema) || !isObj(schema.properties)) return [];
  const required = new Set(
    Array.isArray(schema.required) ? schema.required : [],
  );
  return Object.entries(schema.properties).map(([key, s]) => ({
    key,
    schema: isObj(s) ? s : {},
    required: required.has(key),
  }));
}

const empty = (v: unknown) =>
  v === undefined ||
  v === null ||
  v === "" ||
  (Array.isArray(v) && !v.length) ||
  (isObj(v) && !Object.keys(v).length);

/** The object with `key` set to `value` (removed when empty); `undefined` when nothing is left. */
export function withKey(
  obj: unknown,
  key: string,
  value: unknown,
): Record<string, unknown> | undefined {
  const out: Record<string, unknown> = isObj(obj) ? { ...obj } : {};
  if (empty(value)) delete out[key];
  else out[key] = value;
  return Object.keys(out).length ? out : undefined;
}

/** The list with item `index` replaced (`undefined` removes it); `undefined` when empty. */
export function withItem(
  list: unknown,
  index: number,
  value: unknown,
): unknown[] | undefined {
  const out = Array.isArray(list) ? [...list] : [];
  if (value === undefined) out.splice(index, 1);
  else out[index] = value;
  return out.length ? out : undefined;
}

/** The list with item `from` moved to `to`. */
export function moveItem(list: unknown, from: number, to: number): unknown[] {
  const out = Array.isArray(list) ? [...list] : [];
  if (from < 0 || from >= out.length || to < 0 || to >= out.length) return out;
  const [item] = out.splice(from, 1);
  out.splice(to, 0, item);
  return out;
}

/** The map with key `from` renamed `to`, keeping the order (a taken or empty name keeps the old one). */
export function renameKey(
  obj: unknown,
  from: string,
  to: string,
): Record<string, unknown> {
  const src = isObj(obj) ? obj : {};
  if (!to || to === from || to in src) return { ...src };
  return Object.fromEntries(
    Object.entries(src).map(([k, v]) => [k === from ? to : k, v]),
  );
}

/** A new, empty item of a list of objects: its required text properties as empty texts. */
export function newItem(items: unknown): Record<string, unknown> {
  return Object.fromEntries(
    propertiesOf(items)
      .filter((p) => p.required && fieldKind(p.schema) !== "json")
      .map((p) => [p.key, ""]),
  );
}

/** The required properties of an object value still empty (their keys). */
export function missingKeys(schema: unknown, value: unknown): string[] {
  const v = isObj(value) ? value : {};
  return propertiesOf(schema)
    .filter((p) => p.required && empty(v[p.key]))
    .map((p) => p.key);
}

/** A short title of a list item: its `label`, `title`, `name`, `key` or first text property. */
export function itemTitle(item: unknown, index: number): string {
  if (!isObj(item)) return `#${index + 1}`;
  for (const k of ["label", "title", "name", "fieldKey", "key"])
    if (typeof item[k] === "string" && item[k]) return String(item[k]);
  const first = Object.values(item).find((v) => typeof v === "string" && v);
  return typeof first === "string" ? first : `#${index + 1}`;
}
