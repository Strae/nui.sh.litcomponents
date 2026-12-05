/**
 * Where the caret of a JSON text is, for contextual completion (`nlc-json-input` `completions`). A tolerant scan: the
 * text may be invalid (it is being typed). Pure; unit-tested in `test/json-context.test.ts`.
 */

/** One step of the path of a value: an object key or an array index. */
export type JsonPathStep = string | number;

export interface JsonCaretContext {
  /**
   * `key`: the caret is where a property name goes (after `{` or `,` in an object, or inside the name being typed);
   * `value`: where a value goes (after `:`, after `[` or `,` in an array, or inside the value being typed);
   * `none`: anywhere else (after a complete value, inside a number…).
   */
  kind: "key" | "value" | "none";
  /** Path of the object or array the caret is in (`[]` = the root). */
  path: JsonPathStep[];
  /** In `value` position of an object: the key whose value is typed; in an array: its index. */
  key?: JsonPathStep;
  /** What is already typed of the name or value (without the opening quote). */
  partial: string;
  /** Start of what a completion replaces (the opening quote, or the first character of a bare word). */
  from: number;
  /** End of what a completion replaces (after the closing quote of a string being edited, else the caret). */
  to: number;
  /** Keys already present in the object the caret is in (before and after the caret). */
  siblings: string[];
}

interface Frame {
  kind: "obj" | "arr";
  /** Key (object) or index (array) under which this container lives in its parent. */
  at?: JsonPathStep;
  /** Object: what comes next. */
  expect: "key" | "colon" | "value" | "comma";
  /** Object: the last key read. Array: the index of the next item. */
  key?: string;
  index: number;
  keys: string[];
  id: number;
}

const WORD = /[A-Za-z0-9_$.\-+]/;

/** Reads a JSON string starting at `start` (the opening quote); returns its content and the index after the closing quote. */
function readString(
  text: string,
  start: number,
): { value: string; end: number; closed: boolean } {
  let i = start + 1;
  let value = "";
  while (i < text.length) {
    const c = text[i]!;
    if (c === "\\") {
      value += text[i + 1] ?? "";
      i += 2;
      continue;
    }
    if (c === '"') return { value, end: i + 1, closed: true };
    if (c === "\n") break;
    value += c;
    i++;
  }
  return { value, end: i, closed: false };
}

/** The context of the caret at `caret` (a string index) in `text`. */
export function jsonCaretContext(
  text: string,
  caret: number,
): JsonCaretContext {
  const stack: Frame[] = [];
  let ids = 0;
  let result: JsonCaretContext | undefined;
  let caretFrame: Frame | undefined;

  const top = () => stack[stack.length - 1];
  const path = () => stack.slice(1).map((f) => f.at!) as JsonPathStep[];
  const position = (): "key" | "value" | "none" => {
    const f = top();
    if (!f) return "value";
    if (f.kind === "arr") return f.expect === "comma" ? "none" : "value";
    return f.expect === "key" ? "key" : f.expect === "value" ? "value" : "none";
  };
  /** After a complete value in the current container. */
  const valueDone = () => {
    const f = top();
    if (!f) return;
    if (f.kind === "obj") f.expect = "comma";
    else f.expect = "comma";
  };
  const capture = (
    kind: "key" | "value" | "none",
    partial: string,
    from: number,
    to: number,
  ) => {
    if (result) return;
    const f = top();
    caretFrame = f;
    result = {
      kind,
      path: path(),
      ...(kind === "value" && f
        ? { key: f.kind === "obj" ? f.key : f.index }
        : {}),
      partial,
      from,
      to,
      siblings: [],
    };
  };

  let i = 0;
  while (i < text.length) {
    if (!result && i >= caret) capture(position(), "", caret, caret);
    const c = text[i]!;
    if (c === '"') {
      const s = readString(text, i);
      const where = position();
      const here = !result && caret > i && caret <= s.end - (s.closed ? 1 : 0);
      if (here) capture(where, text.slice(i + 1, caret), i, s.end);
      const f = top();
      if (f?.kind === "obj" && f.expect === "key") {
        f.key = s.value;
        // the name being edited is not a sibling of itself
        if (!here) f.keys.push(s.value);
        f.expect = "colon";
      } else valueDone();
      i = s.end;
      continue;
    }
    if (c === "{" || c === "[") {
      const parent = top();
      const at: JsonPathStep | undefined =
        parent?.kind === "obj"
          ? parent.key
          : parent?.kind === "arr"
            ? parent.index
            : undefined;
      stack.push({
        kind: c === "{" ? "obj" : "arr",
        at,
        expect: c === "{" ? "key" : "value",
        index: 0,
        keys: [],
        id: ++ids,
      });
      i++;
      continue;
    }
    if (c === "}" || c === "]") {
      stack.pop();
      valueDone();
      i++;
      continue;
    }
    if (c === ":") {
      const f = top();
      if (f?.kind === "obj") f.expect = "value";
      i++;
      continue;
    }
    if (c === ",") {
      const f = top();
      if (f?.kind === "obj") f.expect = "key";
      else if (f) {
        f.index++;
        f.expect = "value";
      }
      i++;
      continue;
    }
    if (WORD.test(c)) {
      let j = i;
      while (j < text.length && WORD.test(text[j]!)) j++;
      const where = position();
      if (!result && caret > i && caret <= j)
        capture(where, text.slice(i, caret), i, j);
      const f = top();
      if (f?.kind === "obj" && f.expect === "key") {
        // a bare (unquoted) name being typed
        f.key = text.slice(i, j);
        f.expect = "colon";
      } else valueDone();
      i = j;
      continue;
    }
    i++;
  }
  if (!result) capture(position(), "", caret, caret);
  const ctx = result!;
  // keys of the object the caret is in: the scan above recorded them on its frame (before and after the caret)
  if (caretFrame?.kind === "obj") ctx.siblings = [...caretFrame.keys];
  return ctx;
}

/** One completion offered at the caret. */
export interface JsonCompletion {
  /** Key name (in `key` position) or JSON literal to insert (in `value` position, e.g. `"invoice"` or `true`). */
  insert: string;
  /** Text shown in the list (default `insert`). */
  label?: string;
  /** Short note on the right of the item (a type, an example…). */
  detail?: string;
  /** `key` position: the value written after the key (default `""`). */
  value?: unknown;
}

/**
 * The text after accepting `item` at `ctx`: in `key` position `"key": <value>` (with a comma when another member
 * follows), in `value` position the literal. Returns the new text and where the caret goes (inside an empty string,
 * array or object value — `inside` — else after the inserted text).
 */
export function applyJsonCompletion(
  text: string,
  ctx: JsonCaretContext,
  item: JsonCompletion,
): { text: string; caret: number; inside: boolean } {
  const before = text.slice(0, ctx.from);
  let after = text.slice(ctx.to);
  if (ctx.kind === "key") {
    // drop a colon (and the old value start) left from the name being replaced
    after = after.replace(/^\s*:\s*/, "");
    const value = JSON.stringify(item.value ?? "");
    const needsComma =
      /^\s*["A-Za-z_{[]/.test(after) && !/^\s*[,}]/.test(after);
    const insert = `${JSON.stringify(item.insert)}: ${value}${needsComma ? "," : ""}`;
    // an empty string, array or object: the caret goes inside it, where its own completions start
    const inside = value === '""' || value === "[]" || value === "{}";
    const caret = inside
      ? before.length + JSON.stringify(item.insert).length + 3
      : before.length + insert.length;
    return { text: before + insert + after, caret, inside };
  }
  const insert = item.insert;
  return {
    text: before + insert + after,
    caret: before.length + insert.length,
    inside: false,
  };
}

// ── expressions (`${ … }`) inside string values ────────────────────────────

/**
 * Where the caret of a JSON text is inside a `${ … }` expression of a string value, for the variable completion of
 * `nlc-json-input` (`variables`): the dotted path already typed before the caret (`context.quote.` → `["context",
 * "quote"]`) and the segment being typed. Unit-tested in `test/unit/json-expression.test.ts`.
 */
export interface JsonExpressionContext {
  /** The segments before the one being typed (`[]`: a root). */
  path: string[];
  /** What is typed of the current segment. */
  partial: string;
  /** Start of the current segment (what a completion replaces, up to the caret). */
  from: number;
}

/** A dotted path that ends at the caret, preceded by something that is not part of a path (`[`, `(`, an operator…). */
const TAIL = /(?:^|[^\w$.\])"'])((?:[A-Za-z_]\w*\.)*)([A-Za-z_]\w*)?$/;

/**
 * The expression context at `caret`, or `undefined` when the caret is not in a string value, not inside an open
 * `${` (the `$${` escape is literal text), or not at the end of a path.
 */
export function jsonExpressionAt(
  text: string,
  caret: number,
): JsonExpressionContext | undefined {
  const ctx = jsonCaretContext(text, caret);
  if (ctx.kind !== "value" || text[ctx.from] !== '"') return undefined;
  const typed = text.slice(ctx.from + 1, caret);
  // the last `${` not escaped (`$${`) and not closed before the caret
  let open = -1;
  for (let i = typed.indexOf("${"); i !== -1; i = typed.indexOf("${", i + 2))
    if (typed[i - 1] !== "$") open = i;
  if (open === -1 || typed.indexOf("}", open + 2) !== -1) return undefined;
  const expr = typed.slice(open + 2);
  // inside a quoted literal of the expression (`'text`): no path
  if ((expr.match(/'/g)?.length ?? 0) % 2 === 1) return undefined;
  const m = TAIL.exec(expr);
  if (!m) return undefined;
  const partial = m[2] ?? "";
  return {
    path: (m[1] ?? "").split(".").filter(Boolean),
    partial,
    from: caret - partial.length,
  };
}

/**
 * Inserts the expression `${ path }` at `caret` (the "Insert value" button of `nlc-json-input`): inside a string value
 * it goes into the text; in an empty value position (after `:` or in an array) as a new string. `undefined` when the
 * caret is not on a value (a key, between members).
 */
export function insertJsonExpression(
  text: string,
  caret: number,
  path: string,
): { text: string; caret: number } | undefined {
  const ctx = jsonCaretContext(text, caret);
  if (ctx.kind !== "value") return undefined;
  const expr = `\${ ${path} }`;
  if (text[ctx.from] === '"' && caret > ctx.from) {
    return {
      text: text.slice(0, caret) + expr + text.slice(caret),
      caret: caret + expr.length,
    };
  }
  // a value position: a bare word being typed is replaced by the new string
  const insert = JSON.stringify(expr);
  const before = text.slice(0, ctx.from);
  return {
    text: before + insert + text.slice(ctx.to),
    caret: before.length + insert.length,
  };
}
