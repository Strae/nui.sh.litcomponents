/**
 * The CodeMirror 6 editor of `nlc-json-input` (advanced mode), loaded on demand (`import()`) so the plain textarea
 * mode never pays for it. JSON syntax, bracket matching and closing, folding, undo history, parse-error lint, and one
 * completion source for the keys and values the host proposes (`JsonCaretContext`). The variables of the `${ … }`
 * expressions inside string values are picked with `nlc-token-picker`, the drill-down selector shared with
 * `nlc-token-field` and `nlc-rich-text`, opened at the caret: a variable with children is written with a trailing `.`
 * and its children open; arrows move, Enter or Tab pick, Escape closes.
 *
 * Colors come from the theme tokens (`--nlc-color-*`), so the editor follows light and dark with the rest of the
 * page; the syntax colors are one light and one dark palette picked with `light-dark()` from the inherited
 * `color-scheme` (set by `createTheme`), each overridable with `--nlc-json-*`.
 */
import {
  autocompletion,
  acceptCompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
  completionStatus,
  startCompletion,
  type CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { json, jsonParseLinter } from "@codemirror/lang-json";
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  HighlightStyle,
  indentOnInput,
  syntaxHighlighting,
} from "@codemirror/language";
import { linter } from "@codemirror/lint";
import {
  Compartment,
  EditorState,
  Prec,
  type Extension,
} from "@codemirror/state";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  placeholder as placeholderExt,
} from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import {
  applyJsonCompletion,
  jsonCaretContext,
  jsonExpressionAt,
  type JsonCaretContext,
  type JsonCompletion,
} from "../../core/json-context";
import "../token-picker/token-picker";
import type {
  nlcTokenPicker,
  TokenPickDetail,
} from "../token-picker/token-picker";
import type { NlcTokenNode } from "../token-picker/picker-model";

export interface JsonCodeEditorOptions {
  parent: HTMLElement;
  doc: string;
  disabled: boolean;
  /** Accessible name of the editing area. */
  label: string;
  /** Visible lines at least (the editor grows up to `maxRows`, then scrolls). */
  rows: number;
  maxRows?: number;
  placeholder?: string;
  /** Every edit, with the whole text. */
  onChange(text: string): void;
  /** What fits at the caret, already filtered (the host's `completions`); `[]`: nothing. */
  completions(ctx: JsonCaretContext): JsonCompletion[];
  /** The variables of `${ … }` expressions; `[]`: no variable completion. */
  variables(): readonly NlcTokenNode[];
  /**
   * The drill-down tree a string value is chosen from (`schema` `x-tree`), for the value at `ctx`; undefined: none.
   * The picker opens inside such a string and writes the picked path.
   */
  valueTree?(ctx: JsonCaretContext): readonly NlcTokenNode[] | undefined;
}

export interface JsonCodeEditor {
  /** Replaces the text (no `onChange`), keeping the caret where it fits. */
  setText(text: string): void;
  setDisabled(disabled: boolean): void;
  /** Where the caret is (a string index). */
  caret(): number;
  /** Replaces the text as an edit (`onChange` fires, undo keeps it) and puts the caret at `caret`. */
  edit(text: string, caret: number): void;
  focus(): void;
  destroy(): void;
}

/** Syntax colors: a light and a dark palette, overridable per token. */
const highlight = HighlightStyle.define([
  {
    tag: t.propertyName,
    color: "var(--nlc-json-key, light-dark(#0b4f8a, #7cc4ff))",
  },
  {
    tag: t.string,
    color: "var(--nlc-json-string, light-dark(#1d7a3a, #9ad98b))",
  },
  {
    tag: t.number,
    color: "var(--nlc-json-number, light-dark(#a3410c, #f5a96b))",
  },
  {
    tag: [t.bool, t.null],
    color: "var(--nlc-json-literal, light-dark(#7a2fa0, #d7a2f5))",
  },
  {
    tag: [t.brace, t.squareBracket, t.separator, t.punctuation],
    color: "var(--nlc-json-punctuation, light-dark(#5b6270, #9aa3b2))",
  },
  { tag: t.invalid, color: "var(--nlc-color-danger)" },
]);

const lineHeight = 1.5;

/** The look of the editor, from the theme tokens (it follows light and dark with them). */
function look(rows: number, maxRows: number | undefined): Extension {
  const em = (n: number) => `${(n * lineHeight).toFixed(2)}em`;
  return EditorView.theme({
    "&": {
      color: "var(--nlc-input-color, var(--nlc-color-text))",
      backgroundColor: "var(--nlc-input-bg, var(--nlc-color-bg))",
      border:
        "var(--nlc-input-border-width, 1px) solid var(--nlc-input-border-color, var(--nlc-color-input))",
      borderRadius: "var(--nlc-input-radius, var(--nlc-radius-md))",
      fontSize: "0.9em",
      transition: "border-color var(--nlc-motion-duration-fast)",
    },
    "&.cm-focused": {
      outline: "none",
      borderColor: "var(--nlc-input-focus-color, var(--nlc-color-primary))",
    },
    "&[data-invalid]": { borderColor: "var(--nlc-color-danger)" },
    ".cm-scroller": {
      fontFamily: "var(--nlc-font-family-mono, monospace)",
      lineHeight: String(lineHeight),
      minHeight: `calc(${em(rows)} + 0.6em)`,
      ...(maxRows ? { maxHeight: `calc(${em(maxRows)} + 0.6em)` } : {}),
      overflow: "auto",
    },
    ".cm-content": {
      padding: "0.3em 0",
      caretColor: "var(--nlc-color-primary)",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "var(--nlc-color-primary)",
    },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection":
      {
        backgroundColor:
          "color-mix(in srgb, var(--nlc-color-primary) 22%, transparent)",
      },
    ".cm-gutters": {
      backgroundColor:
        "color-mix(in srgb, var(--nlc-color-surface, var(--nlc-color-bg)) 70%, transparent)",
      color: "var(--nlc-color-text-muted)",
      border: "none",
      borderRight: "1px solid var(--nlc-color-border)",
      borderRadius:
        "var(--nlc-input-radius, var(--nlc-radius-md)) 0 0 var(--nlc-input-radius, var(--nlc-radius-md))",
    },
    ".cm-activeLine": {
      backgroundColor:
        "color-mix(in srgb, var(--nlc-color-primary) 5%, transparent)",
    },
    ".cm-activeLineGutter": {
      backgroundColor:
        "color-mix(in srgb, var(--nlc-color-primary) 10%, transparent)",
      color: "var(--nlc-color-text)",
    },
    ".cm-matchingBracket, &.cm-focused .cm-matchingBracket": {
      backgroundColor:
        "color-mix(in srgb, var(--nlc-color-primary) 18%, transparent)",
      outline: "none",
    },
    ".cm-placeholder": { color: "var(--nlc-color-text-muted)" },
    ".cm-foldPlaceholder": {
      backgroundColor: "var(--nlc-color-surface)",
      border: "1px solid var(--nlc-color-border)",
      color: "var(--nlc-color-text-muted)",
    },
    // completion list and lint tooltip: a popover of the theme
    ".cm-tooltip": {
      backgroundColor:
        "var(--nlc-color-popover, var(--nlc-color-card, var(--nlc-color-bg)))",
      color: "var(--nlc-color-text)",
      border: "1px solid var(--nlc-color-border)",
      borderRadius: "var(--nlc-radius-md)",
      boxShadow: "var(--nlc-shadow-md)",
      overflow: "hidden",
    },
    ".cm-tooltip.cm-tooltip-autocomplete > ul": {
      fontFamily: "var(--nlc-font-family-mono, monospace)",
      maxHeight: "16rem",
      minWidth: "14rem",
    },
    ".cm-tooltip.cm-tooltip-autocomplete > ul > li": {
      padding: "0.2rem 0.6rem",
    },
    ".cm-tooltip-autocomplete ul li[aria-selected]": {
      backgroundColor:
        "color-mix(in srgb, var(--nlc-color-primary) 14%, transparent)",
      color: "var(--nlc-color-primary)",
    },
    ".cm-completionDetail": {
      marginLeft: "1em",
      fontStyle: "normal",
      color: "var(--nlc-color-text-muted)",
      fontSize: "var(--nlc-font-size-xs)",
    },
    ".cm-completionMatchedText": { textDecoration: "none", fontWeight: "600" },
    ".cm-diagnostic-error": { borderLeftColor: "var(--nlc-color-danger)" },
    ".cm-lintRange-error": {
      backgroundImage: "none",
      textDecoration: "underline wavy var(--nlc-color-danger)",
      textUnderlineOffset: "3px",
    },
  });
}

/** The smallest change turning `a` into `b` (keeps undo and the caret local). */
function diff(a: string, b: string) {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  return { from: start, to: endA, insert: b.slice(start, endB) };
}

/** Loads CodeMirror on demand and returns the editor view together with its teardown handle. */
export function createJsonCodeEditor(o: JsonCodeEditorOptions): JsonCodeEditor {
  const editable = new Compartment();
  let silent = false;

  /** The `${ … }` variables: the shared drill-down picker, opened at the caret while it is in an expression. */
  const picker = document.createElement("nlc-token-picker") as nlcTokenPicker;
  picker.deep = true;
  picker.offerUse = false;
  picker.label = o.label || "JSON";
  o.parent.append(picker);
  let pickerOpen = false;
  let expression: ReturnType<typeof jsonExpressionAt>;
  /** Where the picker was closed on purpose (a value picked, Escape): it stays closed until the caret or text moves. */
  let closedAt = -1;

  /** The tree of the open picker: the variables, or the tree of an `x-tree` value. */
  let activeTree: readonly NlcTokenNode[] = [];

  /** Inside the string of a value that is chosen from a tree: the path typed so far and the segment being typed. */
  const valueAt = (text: string, pos: number) => {
    if (!o.valueTree) return undefined;
    const ctx = jsonCaretContext(text, pos);
    if (ctx.kind !== "value" || text[ctx.from] !== '"' || pos <= ctx.from)
      return undefined;
    const tree = o.valueTree(ctx);
    if (!tree?.length) return undefined;
    const typed = text.slice(ctx.from + 1, pos);
    if (typed.includes("${")) return undefined;
    const segs = typed.split(".");
    const partial = segs.pop() ?? "";
    return { tree, at: { path: segs, partial, from: pos - partial.length } };
  };

  const syncPicker = (v: EditorView) => {
    const roots = o.variables();
    const head = v.state.selection.main;
    const text = v.state.doc.toString();
    expression =
      roots.length && head.empty && v.hasFocus
        ? jsonExpressionAt(text, head.head)
        : undefined;
    activeTree = roots;
    if (!expression && head.empty && v.hasFocus) {
      const value = valueAt(text, head.head);
      if (value) {
        expression = value.at;
        activeTree = value.tree;
      }
    }
    if (expression && head.head === closedAt) expression = undefined;
    else closedAt = -1;
    if (!expression) {
      if (pickerOpen) picker.hide();
      pickerOpen = false;
      return;
    }
    picker.tree = [...activeTree];
    picker.segs = expression.path;
    picker.filter = expression.partial;
    const at = v.coordsAtPos(expression.from);
    if (!at) return;
    const rect = new DOMRect(at.left, at.top, 1, at.bottom - at.top);
    if (pickerOpen) picker.reposition(rect);
    else picker.show(rect);
    pickerOpen = true;
  };

  /** Writes a picked path (`key`, or `a.b` for a deep match) in place of the typed segment. */
  const writePick = (detail: TokenPickDetail) => {
    if (!expression) return;
    const rel = detail.segs.slice(expression.path.length).join(".");
    const insert = detail.leaf ? rel : `${rel}.`;
    const to = view.state.selection.main.head;
    if (detail.leaf) closedAt = expression.from + insert.length;
    view.dispatch({
      changes: { from: expression.from, to, insert },
      selection: { anchor: expression.from + insert.length },
      userEvent: "input.complete",
    });
    view.focus();
  };
  picker.addEventListener("nlc-token-pick", (e) =>
    writePick((e as CustomEvent<TokenPickDetail>).detail),
  );

  const pickerKeys = Prec.highest(
    keymap.of([
      {
        key: "ArrowDown",
        run: () => (pickerOpen ? (picker.move(1), true) : false),
      },
      {
        key: "ArrowUp",
        run: () => (pickerOpen ? (picker.move(-1), true) : false),
      },
      { key: "Enter", run: () => pickerOpen && picker.pickActive() },
      { key: "Tab", run: () => pickerOpen && picker.pickActive() },
      {
        key: "Escape",
        run: () => {
          if (!pickerOpen) return false;
          closedAt = view.state.selection.main.head;
          picker.hide();
          pickerOpen = false;
          return true;
        },
      },
    ]),
  );

  /** Keys and values the host proposes (`completions`). */
  const jsonSource = (cx: CompletionContext): CompletionResult | null => {
    const text = cx.state.doc.toString();
    // inside a `${` expression the variables are offered by the picker, inside a tree value its tree
    if (o.variables().length && jsonExpressionAt(text, cx.pos)) return null;
    if (valueAt(text, cx.pos)) return null;
    const ctx = jsonCaretContext(text, cx.pos);
    if (ctx.kind === "none") return null;
    // while typing, only once a name or a value is started (Enter on an empty line stays a new line)
    if (!cx.explicit && !ctx.partial) return null;
    const items = o.completions(ctx);
    if (!items.length) return null;
    return {
      from: ctx.from,
      to: ctx.to,
      filter: false,
      options: items.slice(0, 200).map((item) => ({
        label: item.label ?? item.insert,
        detail: item.detail,
        type: ctx.kind === "key" ? "property" : "constant",
        apply: (view) => {
          const current = view.state.doc.toString();
          const out = applyJsonCompletion(
            current,
            jsonCaretContext(current, view.state.selection.main.head),
            item,
          );
          view.dispatch({
            changes: diff(current, out.text),
            selection: { anchor: out.caret },
            userEvent: "input.complete",
          });
          // a key just written with an empty value: what goes inside it may have completions too
          if (out.inside) startCompletion(view);
        },
      })),
    };
  };

  const view = new EditorView({
    parent: o.parent,
    state: EditorState.create({
      doc: o.doc,
      extensions: [
        lineNumbers(),
        foldGutter(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        json(),
        linter(jsonParseLinter(), { delay: 300 }),
        syntaxHighlighting(highlight),
        autocompletion({
          override: [jsonSource],
          icons: false,
        }),
        pickerKeys,
        // Tab accepts a completion; without one it leaves the editor (no keyboard trap)
        keymap.of([
          { key: "Tab", run: acceptCompletion },
          ...closeBracketsKeymap,
          ...completionKeymap,
          ...foldKeymap,
          ...historyKeymap,
          ...defaultKeymap,
        ]),
        o.placeholder ? placeholderExt(o.placeholder) : [],
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          "aria-label": o.label || "JSON",
          spellcheck: "false",
        }),
        look(o.rows, o.maxRows),
        editable.of([
          EditorView.editable.of(!o.disabled),
          EditorState.readOnly.of(o.disabled),
        ]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !silent) o.onChange(u.state.doc.toString());
          if (u.docChanged || u.selectionSet || u.focusChanged)
            syncPicker(u.view);
        }),
      ],
    }),
  });

  // Escape closing the completion list must not close the dialog around: remember whether a list was open when
  // the key went down (capture) and stop the event after CodeMirror handled it (bubble).
  let listOpen = false;
  const capture = (e: KeyboardEvent) => {
    listOpen =
      e.key === "Escape" &&
      (completionStatus(view.state) !== null || pickerOpen);
  };
  const bubble = (e: KeyboardEvent) => {
    if (e.key === "Escape" && listOpen) e.stopPropagation();
    listOpen = false;
  };
  o.parent.addEventListener("keydown", capture, true);
  o.parent.addEventListener("keydown", bubble);

  return {
    setText(text) {
      const current = view.state.doc.toString();
      if (current === text) return;
      silent = true;
      const change = diff(current, text);
      const head = Math.min(view.state.selection.main.head, text.length);
      view.dispatch({ changes: change, selection: { anchor: head } });
      silent = false;
    },
    setDisabled(disabled) {
      view.dispatch({
        effects: editable.reconfigure([
          EditorView.editable.of(!disabled),
          EditorState.readOnly.of(disabled),
        ]),
      });
    },
    caret: () => view.state.selection.main.head,
    edit(text, caret) {
      const current = view.state.doc.toString();
      view.dispatch({
        changes: diff(current, text),
        selection: { anchor: Math.min(caret, text.length) },
        userEvent: "input",
      });
      view.focus();
    },
    focus: () => view.focus(),
    destroy() {
      o.parent.removeEventListener("keydown", capture, true);
      o.parent.removeEventListener("keydown", bubble);
      picker.hide();
      picker.remove();
      view.destroy();
    },
  };
}
