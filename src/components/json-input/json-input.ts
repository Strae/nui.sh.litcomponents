import { html, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import "../textarea/textarea";
import "../button/button";
import "../token-field/token-field";
import styles from "./json-input.scss?inline";
import { str } from "../../core/strings";
import {
  applyJsonCompletion,
  insertJsonExpression,
  jsonCaretContext,
  type JsonCaretContext,
  type JsonCompletion,
} from "../../core/json-context";
import {
  formatJsonPath,
  schemaCompletions,
  schemaIssues,
  schemaTreeAt,
  type JsonAssistSchema,
  type JsonSchemaIssue,
} from "../../core/json-schema-assist";
import type { nlcTextarea } from "../textarea/textarea";
import type { NlcTokenNode } from "../token-field/token-field";
import type { JsonCodeEditor } from "./code-editor";

export type {
  JsonCaretContext,
  JsonCompletion,
  JsonExpressionContext,
} from "../../core/json-context";
export {
  applyJsonCompletion,
  insertJsonExpression,
  jsonCaretContext,
  jsonExpressionAt,
} from "../../core/json-context";
export type {
  JsonAssistSchema,
  JsonSchemaIssue,
} from "../../core/json-schema-assist";
export {
  schemaAt,
  schemaCompletions,
  schemaIssues,
  schemaTreeAt,
} from "../../core/json-schema-assist";
export type { NlcTokenNode as JsonVariable } from "../token-field/token-field";

/** `localStorage` key of the editor chosen with the toggle (`code` or `plain`), shared by every instance. */
const EDITOR_PREF = "nlc-json-input-editor";

function storedEditor(): "code" | "plain" | undefined {
  try {
    const v = localStorage.getItem(EDITOR_PREF);
    return v === "code" || v === "plain" ? v : undefined;
  } catch {
    return undefined;
  }
}

/** Boolean attribute that defaults to true: `="false"` turns it off. */
const defaultTrue = {
  fromAttribute: (v: string | null) => v !== "false",
};

/** Detail of `nlc-json-change`. */
export interface JsonInputChange {
  /** Text as typed. */
  raw: string;
  /** True when `raw` parses and matches `shape`. */
  valid: boolean;
  /** Parsed value, only when valid. */
  value?: unknown;
}

/**
 * JSON editor. By default a code editor (CodeMirror 6, loaded on demand): syntax colors in one light and one dark
 * palette that follow the theme's `color-scheme`, line numbers, folding, bracket matching and closing, parse errors
 * underlined, undo. Otherwise the plain monospace textarea (`nlc-textarea format="json"`). A toggle in the actions
 * switches between the two; the choice is remembered in `localStorage` (`nlc-json-input-editor`) for every JSON
 * editor of the page. It keeps an invalid draft until it is corrected and reports every edit with its parsed value.
 * `shape` selects what is accepted: an object (default), an array, or any JSON value.
 *
 * Attributes: `shape` (`object|array|any`), `label`, `helper`, `error` (wins over the
 * parsing message only when the draft parses), `disabled`, `nullable` (accepts `null`),
 * `optional` (an empty text is valid and means no value: `value` undefined; an undefined `jsonValue` shows it empty),
 * `rows` (default 10; the code editor grows from `rows` up to `max-rows`, default 24, then scrolls),
 * `advanced` (default true: the code editor; `advanced="false"` starts with the textarea),
 * `toggle` (default true: the toggle between the two; `toggle="false"` hides it),
 * `format-label`, `invalid-label`, `object-label`, `array-label`, `plain-label`, `code-label`
 * (default texts from the strings registry, `setStrings`).
 * Property: `jsonValue` (initial value; `null` shows an empty object or array).
 *
 * @slot - Content after the actions
 * `suggestions` (property): chips that add a property with one click.
 * `completions` (property): contextual completion at the caret, like `nlc-token-field`. The function receives where the
 * caret is (`JsonCaretContext`: a key or a value position, the path of the object or array, the key of the value, what
 * is typed, the keys already there) and returns what fits there; the list opens under the caret once a name or a
 * value is started (or with Ctrl+Space, and after a key is chosen for its value), filtered by what is typed, without
 * the keys the object already has. ↑/↓ move, Enter or Tab accept, Esc closes (and does not close the dialog around).
 * A key is written with its default value (`"key": value`), a value as its JSON literal.
 * `variables` (property, code editor only): the tree of the variables (`NlcTokenNode[]`, the same tree as
 * `nlc-token-field` `tree`) that the `${ … }` expressions of string values may read. Inside an open `${` the list
 * offers the roots, then the children of the path typed before the caret (`context.` → the children of `context`);
 * a variable with children is written with a trailing `.` and its children open at once (drill down). With variables
 * the actions show **Insert value**: a drill-down field over the same tree, and the picked `${ path }` is written at
 * the caret (inside a string value, or as a new string in an empty value position), in both editors.
 * `schema` (property): a JSON Schema of the value (`JsonAssistSchema`, see `core/json-schema-assist.ts`). The keys an
 * object accepts (required first, each written with an empty value of its type), the values a key accepts (enum,
 * const, booleans, examples) are offered at the caret together with the host's `completions`; the problems of a value
 * that parses (unknown keys, wrong types, missing required keys, values outside the enum) are listed under the editor
 * (they do not make the value invalid). A string value whose schema has `x-tree` is chosen from `trees[name]`
 * (`Record<string, NlcTokenNode[]>`): the drill-down picker opens inside it (code editor) or its paths are offered
 * as completions (textarea).
 *
 * @csspart root / label / editor / helper / error / input / actions / format / toggle / suggestion / completions /
 *   completion
 * @fires nlc-json-change - `detail: { raw, valid, value? }`
 */
export class nlcJsonInput extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    shape: {},
    jsonValue: { attribute: false },
    label: {},
    helper: {},
    error: {},
    disabled: { type: Boolean, reflect: true },
    nullable: { type: Boolean },
    optional: { type: Boolean },
    rows: { type: Number },
    maxRows: { type: Number, attribute: "max-rows" },
    advanced: { type: Boolean, reflect: true, converter: defaultTrue },
    toggle: { type: Boolean, converter: defaultTrue },
    suggestions: { attribute: false },
    completions: { attribute: false },
    variables: { attribute: false },
    schema: { attribute: false },
    trees: { attribute: false },
    _inserting: { state: true },
    _insertPath: { state: true },
    _insertWhere: { state: true },
    formatLabel: { attribute: "format-label" },
    invalidLabel: { attribute: "invalid-label" },
    objectLabel: { attribute: "object-label" },
    arrayLabel: { attribute: "array-label" },
    plainLabel: { attribute: "plain-label" },
    codeLabel: { attribute: "code-label" },
    _draft: { state: true },
    _problem: { state: true },
    _menu: { state: true },
  };

  declare shape: "object" | "array" | "any";
  declare jsonValue: unknown;
  declare label: string;
  declare helper: string;
  declare error: string;
  declare disabled: boolean;
  declare nullable: boolean;
  /** An empty text means no value (see the class description). */
  declare optional: boolean;
  declare rows: number;
  declare maxRows: number;
  /** True: the code editor; false: the plain textarea. */
  declare advanced: boolean;
  /** Show the toggle between the code editor and the textarea. */
  declare toggle: boolean;
  /**
   * Properties the user can add with one click (`+ key`): each adds `key` with `value` (default empty string) to the
   * object when the draft is a valid object that does not have it yet, so the result is always valid JSON.
   */
  declare suggestions: Array<{ key: string; value?: unknown; label?: string }>;
  /** Contextual completion at the caret (see the class description); undefined: none. */
  declare completions:
    ((ctx: JsonCaretContext) => JsonCompletion[]) | undefined;
  /** Variables of the `${ … }` expressions (code editor; see the class description). */
  declare variables: readonly NlcTokenNode[];
  /** JSON Schema of the value: keys, values and problems (see the class description). */
  declare schema: JsonAssistSchema | undefined;
  /** Trees of the `x-tree` values of `schema`, by name. */
  declare trees: Record<string, readonly NlcTokenNode[]>;
  declare _inserting: boolean;
  declare _insertPath: string;
  /** The caret was not on a value when "Insert" was pressed. */
  declare _insertWhere: boolean;
  /** Caret of the textarea when it lost the focus (the insert panel takes it). */
  #lastCaret = -1;
  /** The open completion list (textarea). */
  declare _menu:
    | {
        ctx: JsonCaretContext;
        items: JsonCompletion[];
        index: number;
        top: number;
        left: number;
      }
    | undefined;
  declare formatLabel: string;
  declare invalidLabel: string;
  declare objectLabel: string;
  declare arrayLabel: string;
  declare plainLabel: string;
  declare codeLabel: string;
  declare _draft: string;
  /** `""`, `invalid`, `object` or `array`: what is wrong with the draft. */
  declare _problem: "" | "invalid" | "object" | "array";

  #editor: JsonCodeEditor | undefined;
  /** The element the code editor lives in (a new one after a toggle). */
  #editorHost: HTMLElement | undefined;
  #loading = false;

  constructor() {
    super();
    this.shape = "object";
    this.jsonValue = null;
    this.label = this.helper = this.error = "";
    this.disabled = this.nullable = this.optional = false;
    this.rows = 10;
    this.maxRows = 24;
    this.advanced = storedEditor() !== "plain";
    this.toggle = true;
    this.suggestions = [];
    this.variables = [];
    this.trees = {};
    this._inserting = false;
    this._insertPath = "";
    this._insertWhere = false;
    this.formatLabel = str("format");
    this.invalidLabel = str("invalidJson");
    this.objectLabel = str("expectedJsonObject");
    this.arrayLabel = str("expectedJsonArray");
    this.plainLabel = str("plainJsonEditor");
    this.codeLabel = str("codeJsonEditor");
    this._draft = "{}";
    this._problem = "";
  }

  /** The draft as typed. */
  get raw() {
    return this._draft;
  }

  /** True when the draft parses and matches `shape`. */
  get valid() {
    return !this._problem;
  }

  /** Which `shape` constraint the parsed value violates, if any (`null` passes with `nullable`). */
  #shapeProblem(value: unknown): "" | "object" | "array" {
    if (this.shape === "any" || (value === null && this.nullable)) return "";
    const ok =
      value !== null &&
      typeof value === "object" &&
      (this.shape === "array") === Array.isArray(value);
    return ok ? "" : this.shape === "array" ? "array" : "object";
  }

  /**
   * A new `jsonValue` (or shape) replaces the draft with its pretty-printed form, unless it is the value of the draft
   * already (the host echoing an edit back: the text and the caret stay as typed); a missing
   * value starts from an empty object/array matching `shape`.
   */
  protected override willUpdate(changed: PropertyValues) {
    if (
      changed.has("jsonValue") ||
      changed.has("shape") ||
      changed.has("nullable") ||
      changed.has("optional")
    ) {
      if (this.optional && this.jsonValue === undefined) {
        if (!this._draft.trim()) return;
        this._draft = "";
        this._problem = "";
        return;
      }
      const value =
        this.jsonValue === null && this.nullable
          ? null
          : (this.jsonValue ?? (this.shape === "array" ? [] : {}));
      // the host echoing back what was just typed: keep the text as written (and the caret where it is)
      if (changed.has("jsonValue") && this.#sameAsDraft(value)) return;
      this._draft = JSON.stringify(value, null, 2);
      this._problem = this.jsonValue === null ? "" : this.#shapeProblem(value);
    }
  }

  /** True when the draft parses to the same JSON as `value`. */
  #sameAsDraft(value: unknown) {
    try {
      return JSON.stringify(JSON.parse(this._draft)) === JSON.stringify(value);
    } catch {
      return false;
    }
  }

  /**
   * Keeps the raw draft (even when invalid, so typing is never lost), validates it and fires
   * `nlc-json-change` with `value` only when it parses and matches `shape`.
   */
  #commit(raw: string) {
    this._draft = raw;
    if (this.optional && !raw.trim()) {
      this._problem = "";
      this.emit<JsonInputChange>("nlc-json-change", {
        raw,
        valid: true,
        value: undefined,
      });
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
      this._problem = this.#shapeProblem(parsed);
    } catch {
      this._problem = "invalid";
    }
    this.emit<JsonInputChange>("nlc-json-change", {
      raw,
      valid: !this._problem,
      ...(!this._problem ? { value: parsed } : {}),
    });
  }

  /** Adds a suggested property to a valid object draft. */
  #suggest(item: { key: string; value?: unknown }) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(this._draft || "{}");
    } catch {
      return;
    }
    const base =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : parsed === null
          ? {}
          : undefined;
    if (!base || item.key in base) return;
    this.#commit(
      JSON.stringify({ ...base, [item.key]: item.value ?? "" }, null, 2),
    );
  }

  // ── contextual completion ─────────────────────────────────────────────────

  get #textarea(): HTMLTextAreaElement | undefined {
    return (
      (this.renderRoot.querySelector("nlc-textarea") as nlcTextarea | null)
        ?.textarea ?? undefined
    );
  }

  /** What fits at the caret, filtered by what is typed (names starting with it first); both editors use it. */
  #items(ctx: JsonCaretContext): JsonCompletion[] {
    if ((!this.completions && !this.schema) || ctx.kind === "none") return [];
    const typed = ctx.partial.replace(/^"/, "").toLowerCase();
    const plain = (c: JsonCompletion) =>
      c.insert.replace(/^"|"$/g, "").toLowerCase();
    // the host's proposals first, then what the schema adds (the same insert once)
    const merged: JsonCompletion[] = [];
    for (const c of [
      ...(this.completions?.(ctx) ?? []),
      ...schemaCompletions(this.schema, ctx),
      ...this.#treeItems(ctx),
    ])
      if (!merged.some((m) => m.insert === c.insert)) merged.push(c);
    const all = merged.filter(
      (c) => ctx.kind !== "key" || !ctx.siblings.includes(c.insert),
    );
    const starts = all.filter((c) => plain(c).startsWith(typed));
    const contains = all.filter(
      (c) => !plain(c).startsWith(typed) && plain(c).includes(typed),
    );
    // nothing more to propose when what is typed is already a whole value
    return [...starts, ...contains].filter(
      (c) => !(typed && plain(c) === typed && ctx.kind === "value"),
    );
  }

  /** The tree of an `x-tree` value at `ctx`, if any. */
  #valueTree(ctx: JsonCaretContext): readonly NlcTokenNode[] | undefined {
    const name = schemaTreeAt(this.schema, ctx);
    return name ? this.trees?.[name] : undefined;
  }

  /** Textarea only (the code editor opens the picker): the paths of an `x-tree` value, three levels deep. */
  #treeItems(ctx: JsonCaretContext): JsonCompletion[] {
    if (this.advanced) return [];
    const tree = this.#valueTree(ctx);
    if (!tree) return [];
    const out: JsonCompletion[] = [];
    const walk = (
      nodes: readonly NlcTokenNode[],
      prefix: string[],
      depth: number,
    ) => {
      for (const node of nodes) {
        if (out.length >= 300) return;
        const segs = [...prefix, node.key];
        out.push({
          insert: JSON.stringify(segs.join(".")),
          label: segs.join("."),
          ...(node.label ? { detail: node.label } : {}),
        });
        const kids =
          typeof node.children === "function" ? node.children() : node.children;
        if (depth < 3 && Array.isArray(kids)) walk(kids, segs, depth + 1);
      }
    };
    walk(tree, [], 1);
    return out;
  }

  /** The problems of the draft against `schema` (only when it parses). */
  #issues(): JsonSchemaIssue[] {
    if (!this.schema || this._problem || !this._draft.trim()) return [];
    try {
      return schemaIssues(this.schema, JSON.parse(this._draft));
    } catch {
      return [];
    }
  }

  #issueText(issue: JsonSchemaIssue) {
    const key =
      issue.kind === "unknown-key"
        ? "jsonIssueUnknownKey"
        : issue.kind === "type"
          ? "jsonIssueType"
          : issue.kind === "required"
            ? "jsonIssueRequired"
            : "jsonIssueEnum";
    return str(key)
      .replace("{path}", formatJsonPath(issue.path))
      .replace("{detail}", issue.detail);
  }

  /** Writes `${ path }` at the caret of the editor in use (see the class description). */
  async #insertValue() {
    const path = this._insertPath.trim();
    if (!path) return;
    const caret = this.#editor
      ? this.#editor.caret()
      : this.#lastCaret >= 0
        ? this.#lastCaret
        : (this.#textarea?.selectionStart ?? this._draft.length);
    const out = insertJsonExpression(this._draft, caret, path);
    if (!out) {
      this._insertWhere = true;
      return;
    }
    this._inserting = false;
    this._insertPath = "";
    this._insertWhere = false;
    if (this.#editor) {
      this.#editor.edit(out.text, out.caret);
      return;
    }
    this.#commit(out.text);
    await this.updateComplete;
    await (this.renderRoot.querySelector("nlc-textarea") as nlcTextarea | null)
      ?.updateComplete;
    const ta = this.#textarea;
    if (!ta) return;
    if (ta.value !== out.text) ta.value = out.text;
    ta.focus();
    ta.setSelectionRange(out.caret, out.caret);
  }

  #renderInsert() {
    if (!this._inserting) return "";
    return html`<div
      part="insert-panel"
      class="insert-panel"
      role="group"
      aria-label=${str("jsonInsertValue")}
    >
      <nlc-token-field
        mode="path"
        manual-text="false"
        data-insert-path
        .label=${str("jsonInsertPath")}
        .tree=${[...(this.variables ?? [])]}
        .value=${this._insertPath}
        @input=${(e: Event) => {
          e.stopPropagation();
          this._insertPath = (e.target as HTMLInputElement).value ?? "";
        }}
        @change=${(e: Event) => {
          e.stopPropagation();
          this._insertPath = (e.target as HTMLInputElement).value ?? "";
        }}
      ></nlc-token-field>
      ${this._insertWhere ? html`<div class="insert-where" role="alert">${str("jsonInsertWhere")}</div>` : ""}
      <div class="insert-actions">
        <nlc-button
          size="xs"
          data-action="insert-confirm"
          ?disabled=${!this._insertPath.trim()}
          @click=${() => void this.#insertValue()}
          >${str("jsonInsertConfirm")}</nlc-button
        >
        <nlc-button
          size="xs"
          variant="subtle"
          data-action="insert-cancel"
          @click=${() => {
            this._inserting = false;
            this._insertWhere = false;
          }}
          >${str("jsonInsertCancel")}</nlc-button
        >
      </div>
    </div>`;
  }

  #renderIssues() {
    const issues = this.#issues();
    if (!issues.length) return "";
    return html`<div part="issues" class="issues" role="status">
      <strong>${str("jsonIssues")}</strong>
      <ul>
        ${issues.map((i) => html`<li data-issue=${i.kind}>${this.#issueText(i)}</li>`)}
      </ul>
    </div>`;
  }

  /** Where the caret is on screen, relative to the root (monospace text: line × line height, column × char width). */
  #caretPoint(ta: HTMLTextAreaElement, caret: number) {
    const before = ta.value.slice(0, caret).split("\n");
    const line = before.length - 1;
    const col = before[before.length - 1]!.length;
    const cs = getComputedStyle(ta);
    const size = Number.parseFloat(cs.fontSize) || 14;
    const lh = Number.parseFloat(cs.lineHeight) || size * 1.4;
    const ctx = document.createElement("canvas").getContext("2d");
    if (ctx) ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const ch = ctx?.measureText("0").width || size * 0.6;
    const root = this.renderRoot
      .querySelector(".root")!
      .getBoundingClientRect();
    const box = ta.getBoundingClientRect();
    const top =
      box.top -
      root.top +
      Number.parseFloat(cs.paddingTop) +
      (line + 1) * lh -
      ta.scrollTop +
      2;
    const left = Math.min(
      Math.max(
        0,
        box.left -
          root.left +
          Number.parseFloat(cs.paddingLeft) +
          col * ch -
          ta.scrollLeft,
      ),
      Math.max(0, root.width - 280),
    );
    return { top: Math.min(top, box.bottom - root.top), left };
  }

  /**
   * Opens (or refreshes) the list for the caret of the textarea; closes it when nothing fits. While typing (`typing`)
   * it opens only once a name or a value is started, so Enter on an empty line still goes to a new line.
   */
  #refresh(typing = false) {
    const ta = this.#textarea;
    if (
      !ta ||
      this.advanced ||
      this.disabled ||
      !this.completions ||
      ta.selectionStart !== ta.selectionEnd
    ) {
      this._menu = undefined;
      return;
    }
    const ctx = jsonCaretContext(ta.value, ta.selectionStart);
    if (typing && !ctx.partial && !this._menu) {
      this._menu = undefined;
      return;
    }
    const items = this.#items(ctx);
    if (!items.length) {
      this._menu = undefined;
      return;
    }
    const point = this.#caretPoint(ta, ta.selectionStart);
    this._menu = { ctx, items, index: 0, ...point };
  }

  async #accept(index: number) {
    const menu = this._menu;
    const item = menu?.items[index];
    if (!menu || !item) return;
    const out = applyJsonCompletion(this._draft, menu.ctx, item);
    this._menu = undefined;
    this.#commit(out.text);
    await this.updateComplete;
    // the inner textarea writes the new text in its own update: place the caret after it
    await (this.renderRoot.querySelector("nlc-textarea") as nlcTextarea | null)
      ?.updateComplete;
    const ta = this.#textarea;
    if (!ta) return;
    if (ta.value !== out.text) ta.value = out.text;
    ta.focus();
    ta.setSelectionRange(out.caret, out.caret);
    // a key just written with an empty value: what goes inside it may have completions too
    if (out.inside) this.#refresh();
  }

  #onKeydown = (e: KeyboardEvent) => {
    if (e.key === " " && e.ctrlKey) {
      e.preventDefault();
      this.#refresh();
      return;
    }
    const menu = this._menu;
    if (!menu) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = menu.items.length;
      this._menu = {
        ...menu,
        index: (menu.index + (e.key === "ArrowDown" ? 1 : n - 1)) % n,
      };
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      void this.#accept(menu.index);
    } else if (e.key === "Escape") {
      // closes the list, not the dialog around
      e.preventDefault();
      e.stopPropagation();
      this._menu = undefined;
    }
  };

  #renderMenu() {
    const m = this._menu;
    if (!m) return "";
    return html`<div
      part="completions"
      class="completions"
      role="listbox"
      aria-label=${this.label || "JSON"}
      style=${`top:${m.top}px;left:${m.left}px`}
    >
      ${m.items.slice(0, 50).map(
        (c, i) =>
          html`<div
            part="completion"
            class="completion"
            role="option"
            aria-selected=${i === m.index ? "true" : "false"}
            data-completion=${c.insert}
            @mousedown=${(e: Event) => {
              e.preventDefault();
              void this.#accept(i);
            }}
            @mousemove=${() => {
              if (this._menu && this._menu.index !== i)
                this._menu = { ...this._menu, index: i };
            }}
          >
            <span class="c-label">${c.label ?? c.insert}</span>
            ${c.detail ? html`<span class="c-detail">${c.detail}</span>` : ""}
          </div>`,
      )}
    </div>`;
  }

  // ── code editor ───────────────────────────────────────────────────────────

  /** Creates the code editor in its host once its module is loaded; keeps its text and state in step afterwards. */
  async #syncEditor() {
    const host = this.renderRoot.querySelector<HTMLElement>(".editor");
    if (!host) {
      this.#destroyEditor();
      return;
    }
    if (this.#editor && this.#editorHost === host) {
      this.#editor.setText(this._draft);
      this.#editor.setDisabled(this.disabled);
      return;
    }
    this.#destroyEditor();
    if (this.#loading) return;
    this.#loading = true;
    try {
      const { createJsonCodeEditor } = await import("./code-editor");
      // toggled back, re-rendered or disconnected while loading
      if (
        !this.isConnected ||
        this.renderRoot.querySelector(".editor") !== host
      )
        return;
      this.#editorHost = host;
      this.#editor = createJsonCodeEditor({
        parent: host,
        doc: this._draft,
        disabled: this.disabled,
        label: this.label,
        rows: Math.min(this.rows, this.maxRows),
        maxRows: this.maxRows,
        onChange: (text) => this.#commit(text),
        completions: (ctx) => this.#items(ctx),
        variables: () => this.variables ?? [],
        valueTree: (ctx) => this.#valueTree(ctx),
      });
    } finally {
      this.#loading = false;
    }
    // the draft or the state may have changed while the module was loading
    this.#editor?.setText(this._draft);
    this.#editor?.setDisabled(this.disabled);
  }

  #destroyEditor() {
    this.#editor?.destroy();
    this.#editor = this.#editorHost = undefined;
  }

  /** Switches between the code editor and the textarea and remembers the choice for every JSON editor. */
  #toggleEditor() {
    this._menu = undefined;
    this.advanced = !this.advanced;
    try {
      localStorage.setItem(EDITOR_PREF, this.advanced ? "code" : "plain");
    } catch {
      /* storage blocked: the choice lasts for this editor only */
    }
  }

  override connectedCallback() {
    super.connectedCallback();
    // moved in the DOM: the editor is rebuilt by the next update
    if (this.hasUpdated) this.requestUpdate();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#destroyEditor();
  }

  /** Focuses the editing area. */
  override focus(options?: FocusOptions) {
    if (this.#editor) this.#editor.focus();
    else (this.#textarea ?? this).focus(options);
  }

  protected override updated() {
    void this.#syncEditor();
    this.renderRoot
      .querySelector('.completion[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }

  /** Error text: the parse / shape problem first, otherwise the `error` attribute. */
  #message() {
    switch (this._problem) {
      case "invalid":
        return this.invalidLabel;
      case "object":
        return this.objectLabel;
      case "array":
        return this.arrayLabel;
      default:
        return this.error;
    }
  }

  #renderCode() {
    const message = this.#message();
    return html`${this.label ? html`<div part="label" class="label">${this.label}</div>` : ""}
      <div part="editor" class="editor" ?data-invalid=${!!message}></div>
      ${
        message
          ? html`<div part="error" class="error" role="alert">${message}</div>`
          : this.helper
            ? html`<div part="helper" class="helper">${this.helper}</div>`
            : ""
      }`;
  }

  #renderPlain() {
    return html`<nlc-textarea
        part="input"
        .label=${this.label}
        .helper=${this.helper}
        .value=${this._draft}
        .error=${this.#message()}
        rows=${this.rows}
        format="json"
        spellcheck="false"
        ?disabled=${this.disabled}
        @input=${(event: Event) => {
          event.stopPropagation();
          this.#commit((event.target as HTMLTextAreaElement).value);
          this.#refresh(true);
        }}
        @change=${(event: Event) => event.stopPropagation()}
        @keydown=${this.#onKeydown}
        @click=${() => (this._menu = undefined)}
        @focusout=${() => {
          this._menu = undefined;
          this.#lastCaret = this.#textarea?.selectionStart ?? -1;
        }}
      ></nlc-textarea>
      ${this.#renderMenu()}`;
  }

  override render() {
    return html`<div part="root" class="root">
      ${this.advanced ? this.#renderCode() : this.#renderPlain()}
      ${this.#renderIssues()}
      <div part="actions" class="actions">
        <nlc-button
          part="format"
          variant="subtle"
          size="xs"
          ?disabled=${this.disabled || !!this._problem || !this._draft.trim()}
          @click=${() => {
            this.#commit(this._draft);
            if (!this._problem)
              this._draft = JSON.stringify(JSON.parse(this._draft), null, 2);
          }}
          >${this.formatLabel}</nlc-button
        >
        ${
          this.toggle
            ? html`<nlc-button
                part="toggle"
                variant="subtle"
                size="xs"
                data-editor-toggle
                @click=${() => this.#toggleEditor()}
                >${this.advanced ? this.plainLabel : this.codeLabel}</nlc-button
              >`
            : ""
        }
        ${
          this.variables?.length && !this.disabled
            ? html`<nlc-button
                part="insert"
                variant="outline"
                size="xs"
                data-action="insert-value"
                aria-expanded=${this._inserting ? "true" : "false"}
                @click=${() => {
                  this._inserting = !this._inserting;
                  this._insertWhere = false;
                }}
                >+ ${str("jsonInsertValue")}</nlc-button
              >`
            : ""
        }
        ${this.suggestions.map(
          (item) =>
            html`<nlc-button
              part="suggestion"
              variant="outline"
              size="xs"
              data-suggest=${item.key}
              ?disabled=${this.disabled || this._problem === "invalid"}
              @click=${() => this.#suggest(item)}
              >+ ${item.label ?? item.key}</nlc-button
            >`,
        )}
      </div>
      ${this.#renderInsert()}
      <slot></slot>
    </div>`;
  }
}

define("nlc-json-input", nlcJsonInput);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-json-input": nlcJsonInput;
  }
}
