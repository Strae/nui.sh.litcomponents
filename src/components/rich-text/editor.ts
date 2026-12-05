/**
 * The ProseMirror editor of `nlc-rich-text`, loaded on demand (`import()`): only the core ProseMirror packages (MIT),
 * The document uses the component’s ProseMirror schema, with nodes and marks such as
 * `paragraph`, `heading`, `bulletList`, `variable` and `bold`.
 *
 * Variables are inline atoms (`{ path, format, fallback }`) drawn as pills by the host (`variableView`). Typing `{{`
 * starts a variable: the host is told where (`onTrigger`) and opens its picker there; while the trigger is open the
 * arrows, Enter, Tab and Escape go to the host (`onTriggerKey`); a completed `{{path | filters}}` before the caret
 * (typed or pasted) becomes a variable.
 *
 * Typing `/` at the start of a block or after a space starts a **command** (`onSlash`, `onSlashKey`): the host shows the
 * commands filtered by what follows the slash, and `runSlash` replaces `/query` with the command's effect (a block type,
 * a list, a quote, a rule, or the `{{` menu).
 */
import {
  baseKeymap,
  chainCommands,
  setBlockType,
  toggleMark,
  wrapIn,
  lift,
} from "prosemirror-commands";
import { history, redo, undo } from "prosemirror-history";
import { keymap } from "prosemirror-keymap";
import {
  Fragment,
  type MarkType,
  type Node as PMNode,
  type NodeType,
  Schema,
  Slice,
} from "prosemirror-model";
import {
  liftListItem,
  sinkListItem,
  splitListItem,
  wrapInList,
} from "prosemirror-schema-list";
import {
  EditorState,
  NodeSelection,
  Plugin,
  PluginKey,
  TextSelection,
  type Command,
} from "prosemirror-state";
import { EditorView, type NodeView } from "prosemirror-view";

// ---- schema -------------------------------------------------------------------------------------------------------

const ALIGNS = ["left", "center", "right", "justify"];
const alignOf = (dom: HTMLElement) => {
  const a = dom.style.textAlign;
  return ALIGNS.includes(a) && a !== "left" ? a : null;
};
const alignAttrs = (node: PMNode) =>
  node.attrs.textAlign ? { style: `text-align:${node.attrs.textAlign}` } : {};
const SAFE_HREF = /^(https?:|mailto:)/i;
const COLOR =
  /^(#[0-9a-fA-F]{3,8}|var\(--p-[a-z-]+\)|(rgb|hsl)a?\([\d\s.,%/]+\))$/;

export const richTextSchema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: {
      group: "block",
      content: "inline*",
      attrs: { textAlign: { default: null } },
      parseDOM: [
        {
          tag: "p",
          getAttrs: (dom) => ({ textAlign: alignOf(dom as HTMLElement) }),
        },
      ],
      toDOM: (node) => ["p", alignAttrs(node), 0],
    },
    heading: {
      group: "block",
      content: "inline*",
      defining: true,
      attrs: { level: { default: 1 }, textAlign: { default: null } },
      parseDOM: [1, 2, 3].map((level) => ({
        tag: `h${level}`,
        getAttrs: (dom: HTMLElement) => ({ level, textAlign: alignOf(dom) }),
      })),
      toDOM: (node) => [`h${node.attrs.level}`, alignAttrs(node), 0],
    },
    blockquote: {
      group: "block",
      content: "block+",
      defining: true,
      parseDOM: [{ tag: "blockquote" }],
      toDOM: () => ["blockquote", 0],
    },
    horizontalRule: {
      group: "block",
      parseDOM: [{ tag: "hr" }],
      toDOM: () => ["hr"],
    },
    bulletList: {
      group: "block",
      content: "listItem+",
      parseDOM: [{ tag: "ul" }],
      toDOM: () => ["ul", 0],
    },
    orderedList: {
      group: "block",
      content: "listItem+",
      attrs: { start: { default: 1 } },
      parseDOM: [
        {
          tag: "ol",
          getAttrs: (dom) => ({
            start: Number((dom as HTMLElement).getAttribute("start") ?? 1) || 1,
          }),
        },
      ],
      toDOM: (node) => [
        "ol",
        node.attrs.start > 1 ? { start: node.attrs.start } : {},
        0,
      ],
    },
    listItem: {
      content: "paragraph block*",
      defining: true,
      parseDOM: [{ tag: "li" }],
      toDOM: () => ["li", 0],
    },
    text: { group: "inline" },
    hardBreak: {
      inline: true,
      group: "inline",
      selectable: false,
      parseDOM: [{ tag: "br" }],
      toDOM: () => ["br"],
    },
    variable: {
      inline: true,
      group: "inline",
      atom: true,
      selectable: true,
      draggable: true,
      attrs: {
        path: {},
        format: { default: null },
        fallback: { default: null },
      },
      parseDOM: [
        {
          tag: "span[data-variable]",
          getAttrs: (dom) => {
            const el = dom as HTMLElement;
            let format = null;
            try {
              format = JSON.parse(el.dataset.format ?? "null");
            } catch {
              format = null;
            }
            return {
              path: el.dataset.variable,
              format,
              fallback: el.dataset.fallback || null,
            };
          },
        },
      ],
      toDOM: (node) => [
        "span",
        {
          "data-variable": node.attrs.path,
          ...(node.attrs.format
            ? { "data-format": JSON.stringify(node.attrs.format) }
            : {}),
          ...(node.attrs.fallback
            ? { "data-fallback": node.attrs.fallback }
            : {}),
        },
        `{{${node.attrs.path}}}`,
      ],
    },
  },
  marks: {
    bold: {
      parseDOM: [
        { tag: "strong" },
        { tag: "b" },
        { style: "font-weight=bold" },
      ],
      toDOM: () => ["strong", 0],
    },
    italic: { parseDOM: [{ tag: "em" }, { tag: "i" }], toDOM: () => ["em", 0] },
    underline: { parseDOM: [{ tag: "u" }], toDOM: () => ["u", 0] },
    strike: { parseDOM: [{ tag: "s" }, { tag: "del" }], toDOM: () => ["s", 0] },
    code: { parseDOM: [{ tag: "code" }], toDOM: () => ["code", 0] },
    link: {
      attrs: { href: {} },
      inclusive: false,
      parseDOM: [
        {
          tag: "a[href]",
          getAttrs: (dom) => {
            const href = (dom as HTMLElement).getAttribute("href") ?? "";
            return SAFE_HREF.test(href) ? { href } : false;
          },
        },
      ],
      toDOM: (mark) => [
        "a",
        { href: mark.attrs.href, rel: "noopener", target: "_blank" },
        0,
      ],
    },
    textStyle: {
      attrs: { color: { default: null }, fontSize: { default: null } },
      parseDOM: [
        {
          tag: "span[style]",
          getAttrs: (dom) => {
            const s = (dom as HTMLElement).style;
            const color = COLOR.test(s.color) ? s.color : null;
            const fontSize = /^\d{1,2}(\.\d)?pt$/.test(s.fontSize)
              ? s.fontSize
              : null;
            return color || fontSize ? { color, fontSize } : false;
          },
        },
      ],
      toDOM: (mark) => [
        "span",
        {
          style: [
            mark.attrs.color ? `color:${mark.attrs.color}` : "",
            mark.attrs.fontSize ? `font-size:${mark.attrs.fontSize}` : "",
          ]
            .filter(Boolean)
            .join(";"),
        },
        0,
      ],
    },
  },
});

const S = richTextSchema;

export interface VariableAttrs {
  path: string;
  format?: unknown;
  fallback?: string | null;
}

/** An empty document. */
export const emptyRichDoc = () => ({
  type: "doc",
  content: [{ type: "paragraph" }],
});

// ---- `{{` trigger ------------------------------------------------------------------------------------------------

/** What is being typed after `{{`: from the braces to the caret, and the path typed so far. */
export interface RichTrigger {
  from: number;
  to: number;
  /** `quote.buyer_company.va` (dots included, no spaces). */
  query: string;
}

const TRIGGER = /\{\{\s*((?:[A-Za-z_$][\w$]*\.)*(?:[A-Za-z_$][\w$]*)?)$/;
const PATH = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/;
const triggerKey = new PluginKey<RichTrigger | null>("nlc-rich-text-trigger");

function findTrigger(state: EditorState): RichTrigger | null {
  const sel = state.selection;
  if (!(sel instanceof TextSelection) || !sel.empty) return null;
  const $pos = sel.$from;
  if (!$pos.parent.isTextblock) return null;
  const before = $pos.parent.textBetween(0, $pos.parentOffset, "\n", "￼");
  const m = TRIGGER.exec(before);
  if (!m) return null;
  return { from: $pos.pos - m[0].length, to: $pos.pos, query: m[1] ?? "" };
}

// ---- `/` commands ------------------------------------------------------------------------------------------------

/** The commands of the `/` menu. */
export type RichSlashCommand =
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "bulletList"
  | "orderedList"
  | "quote"
  | "rule"
  | "variable";

export const RICH_SLASH_COMMANDS: readonly RichSlashCommand[] = [
  "paragraph",
  "h1",
  "h2",
  "h3",
  "bulletList",
  "orderedList",
  "quote",
  "rule",
  "variable",
];

/** The `/` typed at the start of a block or after a space, and the letters after it (no spaces). */
const SLASH = /(?:^|\s)\/([\p{L}\p{N}]*)$/u;
const slashKey = new PluginKey<RichTrigger | null>("nlc-rich-text-slash");

/** The open `/` command before the caret, if any. Pure on the state. */
export function findSlash(state: EditorState): RichTrigger | null {
  const sel = state.selection;
  if (!(sel instanceof TextSelection) || !sel.empty) return null;
  const $pos = sel.$from;
  if (!$pos.parent.isTextblock || $pos.parent.type.spec.code) return null;
  const before = $pos.parent.textBetween(0, $pos.parentOffset, "\n", "\ufffc");
  const m = SLASH.exec(before);
  if (!m) return null;
  const query = m[1] ?? "";
  return { from: $pos.pos - query.length - 1, to: $pos.pos, query };
}

// ---- the editor ----------------------------------------------------------------------------------------------------

export interface RichTextEditorOptions {
  parent: HTMLElement;
  doc: unknown;
  editable: boolean;
  label: string;
  /** Draws a pill (the host owns its look: label, tone, sample value). */
  variableView(attrs: VariableAttrs, dom: HTMLElement): void;
  /** Text form of a variable for copy and paste (default `{{path}}`). */
  variableText?(attrs: VariableAttrs): string;
  /** The variables of a pasted line, with their position (default: `{{path}}` only). */
  findVariables?(
    line: string,
  ): Array<{ start: number; end: number; attrs: VariableAttrs }>;
  onChange(doc: unknown): void;
  /** The selection or the marks changed (toolbar state). */
  onSelection(): void;
  /** `{{` started, moved or ended (`null`). */
  onTrigger(trigger: RichTrigger | null, caret: DOMRect | null): void;
  /** A key while the trigger is open: true when the host used it. */
  onTriggerKey(key: string): boolean;
  /** A pill was clicked (to edit its format). */
  onVariableClick(pos: number, attrs: VariableAttrs, dom: HTMLElement): void;
  /** `/` started, moved or ended (`null`): the host shows the commands. Optional: without it `/` is plain text. */
  onSlash?(trigger: RichTrigger | null, caret: DOMRect | null): void;
  /** A key while the `/` menu is open: true when the host used it. */
  onSlashKey?(key: string): boolean;
}

export type RichBlock = "paragraph" | "h1" | "h2" | "h3";
export type RichAlign = "left" | "center" | "right" | "justify";

export interface RichTextEditor {
  view: EditorView;
  setDoc(doc: unknown): void;
  setEditable(editable: boolean): void;
  focus(): void;
  destroy(): void;
  /** Redraws the pills (labels, tones or sample values changed). */
  refreshVariables(): void;
  toggleMark(mark: "bold" | "italic" | "underline" | "strike" | "code"): void;
  setBlock(block: RichBlock): void;
  setAlign(align: RichAlign): void;
  toggleList(kind: "bulletList" | "orderedList"): void;
  toggleQuote(): void;
  insertRule(): void;
  setLink(href: string | null): void;
  setColor(color: string | null): void;
  clearFormatting(): void;
  undo(): void;
  redo(): void;
  /** Inserts a variable at the selection (or in place of the open `{{` trigger). */
  insertVariable(attrs: VariableAttrs): void;
  /** Writes `{{path.` in place of the open trigger (to go one level down). */
  setTriggerQuery(query: string): void;
  /** Closes the trigger without inserting anything (the typed text stays). */
  dismissTrigger(): void;
  /** Replaces the open `/query` with the command's effect. */
  runSlash(command: RichSlashCommand): void;
  /** Closes the `/` menu (the typed text stays). */
  dismissSlash(): void;
  updateVariable(pos: number, attrs: VariableAttrs): void;
  removeVariable(pos: number): void;
  /** What the toolbar shows. */
  status(): {
    marks: Record<string, boolean>;
    block: RichBlock | "other";
    align: RichAlign;
    list: "bulletList" | "orderedList" | null;
    link: string | null;
    canUndo: boolean;
    canRedo: boolean;
  };
}

function docFrom(json: unknown): PMNode {
  try {
    if (json && typeof json === "object") {
      const node = S.nodeFromJSON(json);
      node.check();
      return node;
    }
  } catch {
    /* an invalid document starts empty */
  }
  return S.nodeFromJSON(emptyRichDoc());
}

class VariableNodeView implements NodeView {
  dom: HTMLElement;
  constructor(
    private node: PMNode,
    private readonly options: RichTextEditorOptions,
    getPos: () => number | undefined,
  ) {
    this.dom = document.createElement("span");
    this.dom.className = "nlc-var";
    this.dom.contentEditable = "false";
    this.dom.addEventListener("mousedown", (e) => {
      // keep the caret where it is, select the pill and tell the host
      e.preventDefault();
      const pos = getPos();
      if (pos === undefined) return;
      this.options.onVariableClick(
        pos,
        this.node.attrs as VariableAttrs,
        this.dom,
      );
    });
    this.draw();
  }
  draw() {
    this.dom.dataset.variable = this.node.attrs.path;
    this.options.variableView(this.node.attrs as VariableAttrs, this.dom);
  }
  update(node: PMNode) {
    if (node.type !== this.node.type) return false;
    this.node = node;
    this.draw();
    return true;
  }
  selectNode() {
    this.dom.classList.add("selected");
  }
  deselectNode() {
    this.dom.classList.remove("selected");
  }
  ignoreMutation() {
    return true;
  }
  stopEvent() {
    return false;
  }
}

const markActive = (state: EditorState, type: MarkType) => {
  const { from, $from, to, empty } = state.selection;
  if (empty) return !!type.isInSet(state.storedMarks || $from.marks());
  return state.doc.rangeHasMark(from, to, type);
};

const listAround = (state: EditorState): NodeType | null => {
  const { $from } = state.selection;
  for (let d = $from.depth; d > 0; d--) {
    const t = $from.node(d).type;
    if (t === S.nodes.bulletList || t === S.nodes.orderedList) return t;
  }
  return null;
};

/** Loads the ProseMirror editor modules on demand and binds them to the supplied host and document. */
export function createRichTextEditor(o: RichTextEditorOptions): RichTextEditor {
  const variableText =
    o.variableText ?? ((a: VariableAttrs) => `{{${a.path}}}`);
  const findVars =
    o.findVariables ??
    ((line: string) => {
      const out: Array<{ start: number; end: number; attrs: VariableAttrs }> =
        [];
      const re = /\{\{\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\}\}/g;
      for (let m = re.exec(line); m; m = re.exec(line))
        out.push({
          start: m.index,
          end: m.index + m[0].length,
          attrs: { path: m[1]! },
        });
      return out;
    });
  let editable = o.editable;

  const inlineFrom = (line: string): PMNode[] => {
    const nodes: PMNode[] = [];
    let at = 0;
    for (const v of findVars(line)) {
      if (v.start > at) nodes.push(S.text(line.slice(at, v.start)));
      nodes.push(S.nodes.variable.create(v.attrs));
      at = v.end;
    }
    if (at < line.length) nodes.push(S.text(line.slice(at)));
    return nodes;
  };

  const closeTrigger = (
    state: EditorState,
    dispatch?: EditorView["dispatch"],
  ) => {
    const t = triggerKey.getState(state);
    if (!t || !PATH.test(t.query)) return false;
    if (dispatch) {
      const tr = state.tr.replaceWith(
        t.from,
        t.to,
        S.nodes.variable.create({ path: t.query }),
      );
      dispatch(tr.scrollIntoView());
    }
    return true;
  };

  const triggerPlugin = new Plugin<RichTrigger | null>({
    key: triggerKey,
    state: {
      init: () => null,
      apply: (tr, prev, _old, state) => {
        if (tr.getMeta(triggerKey) === "dismiss") return null;
        const found = findTrigger(state);
        // once dismissed, the same `{{` stays closed until it is typed again
        if (prev === null && found && !tr.docChanged) return null;
        return found;
      },
    },
    props: {
      handleKeyDown(view, event) {
        const t = triggerKey.getState(view.state);
        if (!t) return false;
        if (
          ["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(event.key)
        ) {
          if (event.key === "Escape") {
            view.dispatch(view.state.tr.setMeta(triggerKey, "dismiss"));
            o.onTriggerKey("Escape");
            return true;
          }
          if (o.onTriggerKey(event.key)) return true;
          if (event.key === "Enter" || event.key === "Tab")
            return closeTrigger(view.state, view.dispatch);
        }
        return false;
      },
    },
    /** `{{path}}` (or `{{path | filters}}`) completed before the caret, typed or pasted: it becomes a variable. */
    appendTransaction(trs, _old, state) {
      if (!trs.some((tr) => tr.docChanged)) return null;
      const sel = state.selection;
      if (
        !(sel instanceof TextSelection) ||
        !sel.empty ||
        !sel.$from.parent.isTextblock
      )
        return null;
      const $pos = sel.$from;
      const before = $pos.parent.textBetween(
        0,
        $pos.parentOffset,
        "\n",
        "\ufffc",
      );
      if (!before.endsWith("}}")) return null;
      const found = findVars(before);
      if (!found.length) return null;
      // every completed `{{…}}` of the line up to the caret (several when inserted at once), last first
      const start = $pos.start();
      const tr = state.tr;
      for (const v of [...found].reverse())
        tr.replaceWith(
          start + v.start,
          start + v.end,
          S.nodes.variable.create(v.attrs),
        );
      return tr;
    },
    view: () => ({
      update(view, prev) {
        const t = triggerKey.getState(view.state);
        const before = triggerKey.getState(prev);
        if (!t && !before) return;
        if (!t) return o.onTrigger(null, null);
        const c = view.coordsAtPos(t.from);
        o.onTrigger(t, new DOMRect(c.left, c.top, 1, c.bottom - c.top));
      },
    }),
  });

  const slashPlugin = new Plugin<RichTrigger | null>({
    key: slashKey,
    state: {
      init: () => null,
      apply: (tr, prev, _old, state) => {
        if (!o.onSlash || tr.getMeta(slashKey) === "dismiss") return null;
        const found = findSlash(state);
        // once dismissed (or moved onto), the same `/` stays closed until something is typed
        if (prev === null && found && !tr.docChanged) return null;
        return found;
      },
    },
    props: {
      handleKeyDown(view, event) {
        const t = slashKey.getState(view.state);
        if (!t) return false;
        if (
          !["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(
            event.key,
          )
        )
          return false;
        if (event.key === "Escape") {
          view.dispatch(view.state.tr.setMeta(slashKey, "dismiss"));
          o.onSlashKey?.("Escape");
          return true;
        }
        return o.onSlashKey?.(event.key) ?? false;
      },
    },
    view: () => ({
      update(view, prev) {
        const t = slashKey.getState(view.state);
        const before = slashKey.getState(prev);
        if (!t && !before) return;
        if (!t) return o.onSlash?.(null, null);
        const c = view.coordsAtPos(t.from);
        o.onSlash?.(t, new DOMRect(c.left, c.top, 1, c.bottom - c.top));
      },
    }),
  });

  const listKeys: Record<string, Command> = {
    Enter: splitListItem(S.nodes.listItem),
    Tab: sinkListItem(S.nodes.listItem),
    "Shift-Tab": liftListItem(S.nodes.listItem),
  };

  const state = EditorState.create({
    doc: docFrom(o.doc),
    plugins: [
      triggerPlugin,
      slashPlugin,
      history(),
      keymap({
        "Mod-z": undo,
        "Mod-y": redo,
        "Shift-Mod-z": redo,
        "Mod-b": toggleMark(S.marks.bold),
        "Mod-i": toggleMark(S.marks.italic),
        "Mod-u": toggleMark(S.marks.underline),
        "Mod-Shift-x": toggleMark(S.marks.strike),
        "Mod-e": toggleMark(S.marks.code),
        "Shift-Enter": chainCommands((st, dispatch) => {
          if (dispatch)
            dispatch(
              st.tr
                .replaceSelectionWith(S.nodes.hardBreak.create())
                .scrollIntoView(),
            );
          return true;
        }),
        ...listKeys,
      }),
      keymap(baseKeymap),
    ],
  });

  const view = new EditorView(o.parent, {
    state,
    editable: () => editable,
    attributes: {
      "aria-label": o.label,
      "aria-multiline": "true",
      role: "textbox",
      spellcheck: "true",
    },
    nodeViews: {
      variable: (node, _view, getPos) => new VariableNodeView(node, o, getPos),
    },
    clipboardTextSerializer: (slice) => {
      const lines: string[] = [];
      slice.content.forEach((block) => {
        let line = "";
        block.descendants((n) => {
          if (n.isText) line += n.text;
          else if (n.type === S.nodes.variable)
            line += variableText(n.attrs as VariableAttrs);
          else if (n.type === S.nodes.hardBreak) line += "\n";
          return true;
        });
        lines.push(
          block.isInline
            ? block.isText
              ? block.text!
              : variableText(block.attrs as VariableAttrs)
            : line,
        );
      });
      return lines.join("\n");
    },
    clipboardTextParser: (text) => {
      const paragraphs = text
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .map((line) => S.nodes.paragraph.create(null, inlineFrom(line)));
      return new Slice(Fragment.from(paragraphs), 1, 1);
    },
    dispatchTransaction(tr) {
      const next = view.state.apply(tr);
      view.updateState(next);
      if (tr.docChanged) o.onChange(next.doc.toJSON());
      if (tr.docChanged || tr.selectionSet || tr.storedMarksSet)
        o.onSelection();
    },
  });

  const run = (cmd: Command) => {
    cmd(view.state, view.dispatch, view);
    view.focus();
  };

  const blockType = (b: RichBlock): [NodeType, Record<string, unknown>] =>
    b === "paragraph"
      ? [S.nodes.paragraph, {}]
      : [S.nodes.heading, { level: Number(b.slice(1)) }];

  const api: RichTextEditor = {
    view,
    setDoc(doc) {
      const next = docFrom(doc);
      if (next.eq(view.state.doc)) return;
      view.updateState(
        EditorState.create({ doc: next, plugins: view.state.plugins }),
      );
    },
    setEditable(value) {
      editable = value;
      view.setProps({});
    },
    focus: () => view.focus(),
    destroy: () => view.destroy(),
    refreshVariables() {
      o.parent.querySelectorAll<HTMLElement>(".nlc-var").forEach((dom) => {
        const pos = view.posAtDOM(dom, 0);
        const node = view.state.doc.nodeAt(pos);
        if (node?.type === S.nodes.variable)
          o.variableView(node.attrs as VariableAttrs, dom);
      });
    },
    toggleMark: (mark) => run(toggleMark(S.marks[mark]!)),
    setBlock(b) {
      const [type, attrs] = blockType(b);
      const align = view.state.selection.$from.parent.attrs.textAlign ?? null;
      run(setBlockType(type, { ...attrs, textAlign: align }));
    },
    setAlign(align) {
      run((state, dispatch) => {
        const tr = state.tr;
        const { from, to } = state.selection;
        state.doc.nodesBetween(from, to, (node, pos) => {
          if (node.type === S.nodes.paragraph || node.type === S.nodes.heading)
            tr.setNodeMarkup(pos, undefined, {
              ...node.attrs,
              textAlign: align === "left" ? null : align,
            });
        });
        if (dispatch) dispatch(tr);
        return true;
      });
    },
    toggleList(kind) {
      const current = listAround(view.state);
      if (current === S.nodes[kind]) run(liftListItem(S.nodes.listItem));
      else if (current) {
        run((state, dispatch) => {
          const { $from } = state.selection;
          for (let d = $from.depth; d > 0; d--)
            if ($from.node(d).type === current) {
              if (dispatch)
                dispatch(
                  state.tr.setNodeMarkup($from.before(d), S.nodes[kind]),
                );
              return true;
            }
          return false;
        });
      } else run(wrapInList(S.nodes[kind]!));
    },
    toggleQuote() {
      const { $from } = view.state.selection;
      for (let d = $from.depth; d > 0; d--)
        if ($from.node(d).type === S.nodes.blockquote) return run(lift);
      run(wrapIn(S.nodes.blockquote));
    },
    insertRule() {
      run((state, dispatch) => {
        if (dispatch)
          dispatch(
            state.tr
              .replaceSelectionWith(S.nodes.horizontalRule.create())
              .scrollIntoView(),
          );
        return true;
      });
    },
    setLink(href) {
      run((state, dispatch) => {
        const { from, to, empty } = state.selection;
        if (empty) return false;
        const tr = state.tr.removeMark(from, to, S.marks.link);
        if (href && SAFE_HREF.test(href))
          tr.addMark(from, to, S.marks.link.create({ href }));
        if (dispatch) dispatch(tr);
        return true;
      });
    },
    setColor(color) {
      run((state, dispatch) => {
        const { from, to, empty } = state.selection;
        if (empty) return false;
        const tr = state.tr.removeMark(from, to, S.marks.textStyle);
        if (color && COLOR.test(color))
          tr.addMark(from, to, S.marks.textStyle.create({ color }));
        if (dispatch) dispatch(tr);
        return true;
      });
    },
    clearFormatting() {
      run((state, dispatch) => {
        const { from, to } = state.selection;
        const tr = state.tr;
        for (const mark of Object.values(S.marks))
          tr.removeMark(from, to, mark);
        if (dispatch) dispatch(tr);
        return true;
      });
    },
    undo: () => run(undo),
    redo: () => run(redo),
    insertVariable(attrs) {
      run((state, dispatch) => {
        const node = S.nodes.variable.create({
          path: attrs.path,
          format: attrs.format ?? null,
          fallback: attrs.fallback ?? null,
        });
        const t = triggerKey.getState(state);
        const tr = t
          ? state.tr.replaceWith(t.from, t.to, node)
          : state.tr.replaceSelectionWith(node, true);
        if (dispatch) dispatch(tr.scrollIntoView());
        return true;
      });
    },
    setTriggerQuery(query) {
      const t = triggerKey.getState(view.state);
      if (!t) return;
      const tr = view.state.tr.insertText(`{{${query}`, t.from, t.to);
      view.dispatch(tr);
      view.focus();
    },
    dismissTrigger() {
      view.dispatch(view.state.tr.setMeta(triggerKey, "dismiss"));
    },
    runSlash(command) {
      const t = slashKey.getState(view.state);
      if (t)
        view.dispatch(
          view.state.tr.delete(t.from, t.to).setMeta(slashKey, "dismiss"),
        );
      switch (command) {
        case "paragraph":
        case "h1":
        case "h2":
        case "h3":
          return api.setBlock(command);
        case "bulletList":
        case "orderedList":
          return api.toggleList(command);
        case "quote":
          return api.toggleQuote();
        case "rule":
          return api.insertRule();
        case "variable":
          view.dispatch(view.state.tr.insertText("{{"));
          view.focus();
          return;
      }
    },
    dismissSlash() {
      view.dispatch(view.state.tr.setMeta(slashKey, "dismiss"));
    },
    updateVariable(pos, attrs) {
      const node = view.state.doc.nodeAt(pos);
      if (node?.type !== S.nodes.variable) return;
      view.dispatch(
        view.state.tr.setNodeMarkup(pos, undefined, {
          path: attrs.path,
          format: attrs.format ?? null,
          fallback: attrs.fallback ?? null,
        }),
      );
    },
    removeVariable(pos) {
      const node = view.state.doc.nodeAt(pos);
      if (node?.type !== S.nodes.variable) return;
      view.dispatch(view.state.tr.delete(pos, pos + node.nodeSize));
      view.focus();
    },
    status() {
      const state = view.state;
      const marks: Record<string, boolean> = {};
      for (const name of [
        "bold",
        "italic",
        "underline",
        "strike",
        "code",
        "link",
      ])
        marks[name] = markActive(state, S.marks[name]!);
      const parent = state.selection.$from.parent;
      const block: RichBlock | "other" =
        parent.type === S.nodes.paragraph
          ? "paragraph"
          : parent.type === S.nodes.heading
            ? (`h${parent.attrs.level}` as RichBlock)
            : "other";
      const list = listAround(state);
      let link: string | null = null;
      state.doc.nodesBetween(
        state.selection.from,
        Math.max(state.selection.to, state.selection.from + 1),
        (n) => {
          const m = n.marks.find((x) => x.type === S.marks.link);
          if (m) link = m.attrs.href;
        },
      );
      return {
        marks,
        block,
        align: (parent.attrs.textAlign ?? "left") as RichAlign,
        list:
          list === S.nodes.bulletList
            ? "bulletList"
            : list === S.nodes.orderedList
              ? "orderedList"
              : null,
        link,
        canUndo: undo(state),
        canRedo: redo(state),
      };
    },
  };
  return api;
}

/** Selects the pill at `pos` (after a click). */
export function selectVariable(view: EditorView, pos: number) {
  view.dispatch(
    view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)),
  );
}
