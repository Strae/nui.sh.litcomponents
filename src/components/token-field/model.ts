/**
 * The text of an `nlc-token-field` as parts: free text and tokens (a path such as `context.quote.total`). A token is written
 * `${ path }` in the mixed mode (text with values in it), as the bare path in the path and expression modes. What looks
 * like a token but is not a path (`${ $count(rows) }`) is kept as a `raw` part and written back unchanged. In the list
 * mode the value is a list of items separated by `separator` (default `,`): each item is a token (a path) or a `raw`
 * part (free text), and the only text part is the trailing one being typed (never written).
 *
 * Pure module (no DOM).
 */
export type TokenPart =
  | { k: "text"; v: string }
  | { k: "token"; segs: string[] }
  | { k: "raw"; v: string };

export type TokenMode = "mixed" | "path" | "expression" | "list";

const PATH = /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*$/;
const SEGMENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Checks one token-path segment against the field-path identifier syntax. */
export const isSegment = (text: string) => SEGMENT.test(text);
/** Checks a complete dotted token path against the field-path grammar. */
export const isPath = (text: string) => PATH.test(text);
/** Splits a dotted token path after trimming whitespace; an empty path has no segments. */
export const splitPath = (path: string) =>
  path.trim() === "" ? [] : path.trim().split(".");

const text = (v: string): TokenPart => ({ k: "text", v });

/** Parts of a value in the mixed mode: a delimited token is a path or a raw part, the rest is text. `$${` stays text. */
export function parseMixed(
  value: string,
  open = "${ ",
  close = " }",
): TokenPart[] {
  const o = open.trim();
  const c = close.trim();
  const out: TokenPart[] = [];
  let i = 0;
  let buffer = "";
  while (i < value.length) {
    const at = value.indexOf(o, i);
    if (at < 0) break;
    const escaped = o === "${" && at > 0 && value[at - 1] === "$";
    const end = escaped ? -1 : value.indexOf(c, at + o.length);
    if (escaped || end < 0) {
      buffer += value.slice(i, at + o.length);
      i = at + o.length;
      continue;
    }
    buffer += value.slice(i, at);
    const inner = value.slice(at + o.length, end).trim();
    if (buffer) out.push(text(buffer));
    buffer = "";
    out.push(
      isPath(inner)
        ? { k: "token", segs: inner.split(".") }
        : { k: "raw", v: inner },
    );
    i = end + c.length;
  }
  buffer += value.slice(i);
  if (buffer) out.push(text(buffer));
  return normalize(out, "mixed");
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Parts of a bare expression (a condition): the words that start with a root of the tree become tokens. */
export function parseExpression(
  value: string,
  roots: readonly string[],
): TokenPart[] {
  if (!roots.length) return normalize([text(value)], "expression");
  const quotes = String.fromCharCode(39, 34);
  const re = new RegExp(
    `(?<![A-Za-z0-9_.$${quotes}])(${roots.map(escapeRegExp).join("|")})((?:\\.[A-Za-z_][A-Za-z0-9_]*)*)(?![A-Za-z0-9_(])`,
    "g",
  );
  const out: TokenPart[] = [];
  let last = 0;
  for (const m of value.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text(value.slice(last, at)));
    out.push({ k: "token", segs: m[0].split(".") });
    last = at + m[0].length;
  }
  if (last < value.length) out.push(text(value.slice(last)));
  return normalize(out, "expression");
}

/** The single path of the path mode (`raw` when the value is not a path). */
export function parsePath(value: string): TokenPart[] {
  if (!value.trim()) return [];
  return isPath(value.trim())
    ? [{ k: "token", segs: value.trim().split(".") }]
    : [{ k: "raw", v: value }];
}

/**
 * Items of the list mode: a path, or a key of the tree (`known`, even when it is not a path, such as `rw-ddt-detail`),
 * is a token; anything else is a `raw` item; empty items are dropped.
 */
export function parseList(
  value: string,
  separator = ",",
  known: readonly string[] = [],
): TokenPart[] {
  const items = (value ?? "")
    .split(separator)
    .map((v) => v.trim())
    .filter(Boolean);
  return normalize(
    items.map((v) => listItem(v, known)),
    "list",
  );
}

/** One item of the list mode from typed text (a key of the tree is a single-segment token). */
export function listItem(
  text: string,
  known: readonly string[] = [],
): TokenPart {
  const v = text.trim();
  if (known.includes(v)) return { k: "token", segs: [v] };
  return isPath(v) ? { k: "token", segs: v.split(".") } : { k: "raw", v };
}

/** Merges neighbouring texts; the mixed and expression modes start and end with a text (possibly empty) to type in. */
export function normalize(parts: TokenPart[], mode: TokenMode): TokenPart[] {
  if (mode === "path") return parts.filter((p) => p.k !== "text").slice(0, 1);
  if (mode === "list") {
    // the items in order, then the single text being typed
    const typed = parts
      .filter((p): p is { k: "text"; v: string } => p.k === "text")
      .map((p) => p.v)
      .join("");
    return [...parts.filter((p) => p.k !== "text"), text(typed)];
  }
  const out: TokenPart[] = [];
  for (const part of parts) {
    const last = out[out.length - 1];
    if (part.k === "text" && last?.k === "text") last.v += part.v;
    else out.push(part.k === "text" ? { ...part } : part);
  }
  if (out[0]?.k !== "text") out.unshift(text(""));
  if (out[out.length - 1]?.k !== "text") out.push(text(""));
  return out;
}

/** Dispatches token text to the parser for the selected mixed, path, expression or list mode. */
export function parse(
  value: string,
  mode: TokenMode,
  options: {
    open?: string;
    close?: string;
    roots?: readonly string[];
    separator?: string;
  } = {},
): TokenPart[] {
  if (mode === "path") return parsePath(value);
  if (mode === "list")
    return parseList(value, options.separator, options.roots);
  if (mode === "expression") return parseExpression(value, options.roots ?? []);
  return parseMixed(value, options.open, options.close);
}

/** The string a list of parts stands for. */
export function serialize(
  parts: readonly TokenPart[],
  mode: TokenMode,
  open = "${ ",
  close = " }",
  separator = ",",
): string {
  if (mode === "list")
    return parts
      .filter((p) => p.k !== "text")
      .map((p) => (p.k === "token" ? p.segs.join(".") : p.v))
      .join(separator);
  return parts
    .map((p) => {
      if (p.k === "text") return p.v;
      const body = p.k === "token" ? p.segs.join(".") : p.v;
      return mode === "mixed" ? `${open}${body}${close}` : body;
    })
    .join("");
}
