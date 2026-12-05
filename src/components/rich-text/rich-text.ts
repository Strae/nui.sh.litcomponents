import RichTextScss from "./rich-text.scss?inline";
import { html, nothing, svg, type PropertyValues, unsafeCSS } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { str } from "../../core/strings";
import "../token-picker/token-picker";
import type {
  nlcTokenPicker,
  TokenPickDetail,
} from "../token-picker/token-picker";
import { nodeOf, type NlcTokenNode } from "../token-picker/picker-model";
import type {
  RichAlign,
  RichBlock,
  RichSlashCommand,
  RichTextEditor,
  RichTrigger,
  VariableAttrs,
} from "./editor";

export type { VariableAttrs as NlcRichVariable } from "./editor";

const i = (d: ReturnType<typeof svg>) =>
  svg`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  bullet: i(
    svg`<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>`,
  ),
  ordered: i(
    svg`<path d="M10 6h10M10 12h10M10 18h10M4 4v4M3 8h2M3 14h2l-2 3h2"/>`,
  ),
  left: i(svg`<path d="M3 6h18M3 12h12M3 18h15"/>`),
  center: i(svg`<path d="M3 6h18M6 12h12M5 18h14"/>`),
  right: i(svg`<path d="M3 6h18M9 12h12M6 18h15"/>`),
  justify: i(svg`<path d="M3 6h18M3 12h18M3 18h18"/>`),
  link: i(
    svg`<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>`,
  ),
  quote: i(svg`<path d="M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6"/>`),
  rule: i(svg`<path d="M3 12h18"/>`),
  undo: i(svg`<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>`),
  redo: i(svg`<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>`),
  clear: i(svg`<path d="M4 7V4h16v3M9 20h6M12 4v16M3 3l18 18"/>`),
  variable: i(
    svg`<path d="M8 4c-2 0-3 1-3 3v2c0 1-1 2-2 3 1 1 2 2 2 3v2c0 2 1 3 3 3M16 4c2 0 3 1 3 3v2c0 1 1 2 2 3-1 1-2 2-2 3v2c0 2-1 3-3 3"/>`,
  ),
};

/**
 * A rich text editor with **variables**: paragraphs, headings 1–3, bold, italic, underline, strike, code, lists,
 * quotes, alignment, links and colours (ProseMirror, loaded on demand with the editor; MIT). Typing `{{` opens
 * `nlc-token-picker` at the caret on `tree` (the same drill-down selector as `nlc-token-field`): it filters as the
 * author types, goes down the relations with `.` or Enter, finds values further down (`{{iva`), shows the sample value
 * of each choice; Enter, Tab or `}}` insert the variable. A variable is a pill with the font of the text around it (in
 * a heading it is as big as the heading), the tone of its entity (`NlcTokenNode.tone`) and its label, or its sample
 * value with `show-values`. Clicking a pill selects it and fires `nlc-variable-select`, so the host can edit its
 * format (`updateVariable`, `removeVariable`). Copy and paste keep variables in their text form (`{{path | …}}`, set
 * by the host with `variableText` / `findVariables`). Typing `/` at the start of a block or after a space opens the
 * commands (paragraph, headings 1–3, lists, quote, line, and the values menu when there is a `tree`), filtered by what
 * follows the slash (`/tit` finds the headings); Enter or a click applies one and removes `/…`, Escape closes the menu.
 *
 * The document is ProseMirror JSON (`doc`), the format the print renderer reads; `contentStyles` (CSS text) styles the
 * editing area like the page it ends up on (the print sheet).
 *
 * Attributes: `label`, `placeholder`, `readonly`, `show-values`, `toolbar` (`full` default, `compact`, `none`).
 * Properties: `doc`, `tree` (`NlcTokenNode[]`), `variableText(attrs)`, `findVariables(line)`, `variableLabel(attrs,
 * node)`, `variableDefaults(path, node)`, `contentStyles`. Methods: `focus()`, `insertVariable(attrs)`, `updateVariable(pos, attrs)`,
 * `removeVariable(pos)`, `openVariables()`. Texts: `str()` keys `richText*`.
 *
 * @csspart toolbar / content / pill
 * @fires input - `{ doc }`: the document changed
 * @fires change - `{ doc }`: the editor lost the focus after a change
 * @fires nlc-variable-select - `{ pos, attrs, node, rect }`: a pill was clicked
 */
export class nlcRichText extends nlcElement {
  static override styles = [nlcElement.styles, unsafeCSS(RichTextScss)];

  static override properties = {
    doc: { attribute: false },
    tree: { attribute: false },
    label: {},
    placeholder: {},
    readonly: { type: Boolean, reflect: true },
    showValues: { type: Boolean, attribute: "show-values", reflect: true },
    toolbar: { reflect: true },
    contentStyles: { attribute: false },
    variableText: { attribute: false },
    findVariables: { attribute: false },
    variableLabel: { attribute: false },
    variableValue: { attribute: false },
    variableDefaults: { attribute: false },
    _status: { state: true },
    _trigger: { state: true },
    _slash: { state: true },
    _active: { state: true },
  };

  declare doc: unknown;
  declare tree: NlcTokenNode[];
  declare label: string;
  declare placeholder: string;
  declare readonly: boolean;
  declare showValues: boolean;
  declare toolbar: "full" | "compact" | "none";
  declare contentStyles: string;
  declare variableText: ((attrs: VariableAttrs) => string) | undefined;
  declare findVariables:
    | ((
        line: string,
      ) => Array<{ start: number; end: number; attrs: VariableAttrs }>)
    | undefined;
  declare variableLabel:
    | ((attrs: VariableAttrs, node: NlcTokenNode | undefined) => string)
    | undefined;
  /** The value a pill shows with `show-values` (e.g. formatted as printed); `undefined` falls back to the node's `preview`. */
  declare variableValue:
    | ((
        attrs: VariableAttrs,
        node: NlcTokenNode | undefined,
      ) => string | undefined)
    | undefined;
  /** The format and fallback a variable picked from the menu starts with (e.g. an amount: 2 decimals, currency). */
  declare variableDefaults:
    ((path: string, node: NlcTokenNode) => Partial<VariableAttrs>) | undefined;
  declare _status: ReturnType<RichTextEditor["status"]> | null;
  declare _trigger: RichTrigger | null;
  declare _slash: RichTrigger | null;
  declare _active: number;

  #editor: RichTextEditor | null = null;
  #loading = false;
  #lastDoc: unknown = undefined;
  #dirty = false;
  #sheet: CSSStyleSheet | null = null;

  constructor() {
    super();
    this.doc = null;
    this.tree = [];
    this.label = "";
    this.placeholder = "";
    this.readonly = false;
    this.showValues = false;
    this.toolbar = "full";
    this.contentStyles = "";
    this._status = null;
    this._trigger = null;
    this._slash = null;
    this._active = 0;
    this.addEventListener("focusout", (e) => {
      const next = e.relatedTarget as Node | null;
      if (next && (this.contains(next) || this.renderRoot.contains(next)))
        return;
      if (this.#dirty) {
        this.#dirty = false;
        this.dispatchEvent(
          new CustomEvent("change", {
            detail: { doc: this.doc },
            bubbles: true,
            composed: true,
          }),
        );
      }
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#editor?.destroy();
    this.#editor = null;
  }

  override focus() {
    this.#editor?.focus();
  }

  /** Inserts a variable at the caret. */
  insertVariable(attrs: VariableAttrs) {
    this.#editor?.insertVariable(attrs);
  }

  updateVariable(pos: number, attrs: VariableAttrs) {
    this.#editor?.updateVariable(pos, attrs);
  }

  removeVariable(pos: number) {
    this.#editor?.removeVariable(pos);
  }

  /** Opens the variables menu at the caret (as typing `{{`). */
  openVariables() {
    const view = this.#editor?.view;
    if (!view) return;
    view.focus();
    view.dispatch(view.state.tr.insertText("{{"));
  }

  get #picker() {
    return this.renderRoot.querySelector<nlcTokenPicker>(
      "nlc-token-picker.values",
    );
  }

  get #commands() {
    return this.renderRoot.querySelector<nlcTokenPicker>(
      "nlc-token-picker.commands",
    );
  }

  /** The `/` commands as picker nodes: the key is what the author may type, the label the translated name. */
  #commandTree(): NlcTokenNode[] {
    const label: Record<RichSlashCommand, string> = {
      paragraph: str("richTextParagraph"),
      h1: `${str("richTextHeading")} 1`,
      h2: `${str("richTextHeading")} 2`,
      h3: `${str("richTextHeading")} 3`,
      bulletList: str("richTextBullets"),
      orderedList: str("richTextNumbers"),
      quote: str("richTextQuote"),
      rule: str("richTextRule"),
      variable: str("richTextInsertVariable"),
    };
    const keys: RichSlashCommand[] = [
      "paragraph",
      "h1",
      "h2",
      "h3",
      "bulletList",
      "orderedList",
      "quote",
      "rule",
      ...(this.tree.length ? (["variable"] as const) : []),
    ];
    return keys.map((key) => ({ key, label: label[key], kind: "system" }));
  }

  /** The tree node of a path, and the tone of its nearest node that has one. */
  #describe(path: string) {
    const segs = path.split(".");
    let tone: string | undefined;
    for (let n = segs.length; n > 0 && !tone; n--)
      tone = nodeOf(this.tree, segs.slice(0, n))?.tone;
    return { node: nodeOf(this.tree, segs), tone, segs };
  }

  #drawPill = (attrs: VariableAttrs, dom: HTMLElement) => {
    const { node, tone, segs } = this.#describe(attrs.path);
    const custom = this.variableLabel?.(attrs, node);
    const label =
      custom ?? (node?.label || segs[segs.length - 1] || attrs.path);
    const value = this.showValues
      ? (this.variableValue?.(attrs, node) ?? node?.preview)
      : undefined;
    dom.setAttribute("part", "pill");
    dom.title =
      attrs.path +
      (attrs.fallback
        ? ` · ${str("richTextFallback")}: ${attrs.fallback}`
        : "");
    dom.toggleAttribute("data-missing", !node && this.tree.length > 0);
    dom.toggleAttribute("data-value", value !== undefined);
    if (tone) dom.style.setProperty("--_tone", tone);
    else dom.style.removeProperty("--_tone");
    dom.replaceChildren();
    const k = document.createElement("span");
    k.className = "k";
    k.textContent = value !== undefined && value !== "" ? value : label;
    dom.append(k);
    if (attrs.format) {
      const f = document.createElement("span");
      f.className = "f";
      f.textContent = "ƒ";
      dom.append(f);
    }
  };

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has("doc") && this.#editor && this.doc !== this.#lastDoc)
      this.#editor.setDoc(this.doc);
    if (changed.has("readonly")) this.#editor?.setEditable(!this.readonly);
    if (
      (changed.has("tree") ||
        changed.has("showValues") ||
        changed.has("variableLabel") ||
        changed.has("variableValue")) &&
      this.#editor
    )
      queueMicrotask(() => this.#editor?.refreshVariables());
    if (changed.has("contentStyles")) this.#applyContentStyles();
  }

  #applyContentStyles() {
    const root = this.renderRoot as ShadowRoot | undefined;
    if (!root || !("adoptedStyleSheets" in root)) return;
    if (!this.#sheet) {
      this.#sheet = new CSSStyleSheet();
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, this.#sheet];
    }
    this.#sheet.replaceSync(this.contentStyles || "");
  }

  protected override firstUpdated() {
    this.#applyContentStyles();
    void this.#load();
  }

  async #load() {
    const host = this.renderRoot.querySelector<HTMLElement>(".content");
    if (!host || this.#editor || this.#loading) return;
    this.#loading = true;
    try {
      const { createRichTextEditor } = await import("./editor");
      if (!this.isConnected) return;
      host.replaceChildren();
      this.#lastDoc = this.doc;
      this.#editor = createRichTextEditor({
        parent: host,
        doc: this.doc,
        editable: !this.readonly,
        label: this.label || str("richTextLabel"),
        variableView: this.#drawPill,
        variableText: this.variableText,
        findVariables: this.findVariables,
        onChange: (doc) => {
          this.#lastDoc = doc;
          this.doc = doc;
          this.#dirty = true;
          this.#markEmpty();
          this.dispatchEvent(
            new CustomEvent("input", {
              detail: { doc },
              bubbles: true,
              composed: true,
            }),
          );
        },
        onSelection: () => {
          this._status = this.#editor?.status() ?? null;
        },
        onTrigger: (trigger, caret) => this.#onTrigger(trigger, caret),
        onTriggerKey: (key) => this.#onTriggerKey(key),
        onSlash: (trigger, caret) => this.#onSlash(trigger, caret),
        onSlashKey: (key) => this.#onSlashKey(key),
        onVariableClick: (pos, attrs, dom) => {
          void import("./editor").then(({ selectVariable }) => {
            if (this.#editor) selectVariable(this.#editor.view, pos);
          });
          this.dispatchEvent(
            new CustomEvent("nlc-variable-select", {
              detail: {
                pos,
                attrs,
                node: this.#describe(attrs.path).node,
                rect: dom.getBoundingClientRect(),
              },
              bubbles: true,
              composed: true,
            }),
          );
        },
      });
      this._status = this.#editor.status();
      this.#markEmpty();
    } finally {
      this.#loading = false;
    }
  }

  #markEmpty() {
    const pm = this.renderRoot.querySelector<HTMLElement>(".ProseMirror");
    const view = this.#editor?.view;
    if (!pm || !view) return;
    const d = view.state.doc;
    const empty =
      d.childCount === 1 &&
      d.firstChild!.isTextblock &&
      d.firstChild!.content.size === 0;
    pm.toggleAttribute("data-empty", empty && !!this.placeholder);
    pm.dataset.placeholder = this.placeholder;
  }

  #onTrigger(trigger: RichTrigger | null, caret: DOMRect | null) {
    const picker = this.#picker;
    this._trigger = trigger;
    if (!picker) return;
    if (!trigger || !caret || !this.tree.length) {
      picker.hide();
      return;
    }
    const parts = trigger.query.split(".");
    picker.tree = this.tree;
    picker.segs = parts.slice(0, -1);
    picker.filter = parts[parts.length - 1] ?? "";
    if (picker.open) picker.reposition(caret);
    else picker.show(caret);
  }

  #onTriggerKey(key: string): boolean {
    const picker = this.#picker;
    if (!picker?.open) return false;
    switch (key) {
      case "ArrowDown":
        picker.move(1);
        return true;
      case "ArrowUp":
        picker.move(-1);
        return true;
      case "Enter":
      case "Tab":
        return picker.pickActive();
      case "Escape":
        picker.hide();
        return true;
    }
    return false;
  }

  #onSlash(trigger: RichTrigger | null, caret: DOMRect | null) {
    const menu = this.#commands;
    this._slash = trigger;
    if (!menu) return;
    if (!trigger || !caret) {
      menu.hide();
      return;
    }
    menu.tree = this.#commandTree();
    menu.segs = [];
    menu.filter = trigger.query;
    if (menu.open) menu.reposition(caret);
    else menu.show(caret);
  }

  #onSlashKey(key: string): boolean {
    const menu = this.#commands;
    if (!menu?.open) return false;
    switch (key) {
      case "ArrowDown":
        menu.move(1);
        return true;
      case "ArrowUp":
        menu.move(-1);
        return true;
      case "Enter":
      case "Tab":
        // no command matches what was typed: Enter is a new line, the `/…` stays text
        if (menu.pickActive()) return true;
        this.#editor?.dismissSlash();
        return false;
      case "Escape":
        menu.hide();
        return true;
    }
    return false;
  }

  #onPick(detail: TokenPickDetail) {
    if (!this.#editor) return;
    if (detail.leaf) {
      const path = detail.segs.join(".");
      this.#editor.insertVariable({
        ...this.variableDefaults?.(path, detail.node),
        path,
      });
    } else this.#editor.setTriggerQuery(`${detail.segs.join(".")}.`);
  }

  #button(
    label: string,
    content: unknown,
    run: () => void,
    pressed?: boolean,
    disabled = false,
  ) {
    return html`<button
      type="button"
      title=${label}
      aria-label=${label}
      aria-pressed=${pressed === undefined ? nothing : pressed ? "true" : "false"}
      ?disabled=${disabled || this.readonly}
      @pointerdown=${(e: Event) => e.preventDefault()}
      @click=${run}
    >
      ${content}
    </button>`;
  }

  #toolbar() {
    if (this.toolbar === "none" || this.readonly) return nothing;
    const ed = this.#editor;
    const st = this._status;
    const compact = this.toolbar === "compact";
    const align = (a: RichAlign) =>
      this.#button(
        str(`richTextAlign${a[0]!.toUpperCase()}${a.slice(1)}` as never),
        ICONS[a],
        () => ed?.setAlign(a),
        st?.align === a,
      );
    return html`<div
      class="toolbar"
      part="toolbar"
      role="toolbar"
      aria-label=${str("richTextToolbar")}
    >
      <select
        aria-label=${str("richTextBlock")}
        title=${str("richTextBlock")}
        .value=${st?.block && st.block !== "other" ? st.block : "paragraph"}
        ?disabled=${this.readonly}
        @change=${(e: Event) => ed?.setBlock((e.target as HTMLSelectElement).value as RichBlock)}
      >
        <option value="paragraph">${str("richTextParagraph")}</option>
        <option value="h1">${str("richTextHeading")} 1</option>
        <option value="h2">${str("richTextHeading")} 2</option>
        <option value="h3">${str("richTextHeading")} 3</option>
      </select>
      <span class="sep"></span>
      ${this.#button(str("richTextBold"), html`<b>B</b>`, () => ed?.toggleMark("bold"), st?.marks.bold)}
      ${this.#button(str("richTextItalic"), html`<i>I</i>`, () => ed?.toggleMark("italic"), st?.marks.italic)}
      ${this.#button(str("richTextUnderline"), html`<u>U</u>`, () => ed?.toggleMark("underline"), st?.marks.underline)}
      ${compact ? nothing : this.#button(str("richTextStrike"), html`<s>S</s>`, () => ed?.toggleMark("strike"), st?.marks.strike)}
      <span class="sep"></span>
      ${this.#button(str("richTextBullets"), ICONS.bullet, () => ed?.toggleList("bulletList"), st?.list === "bulletList")}
      ${this.#button(str("richTextNumbers"), ICONS.ordered, () => ed?.toggleList("orderedList"), st?.list === "orderedList")}
      ${compact ? nothing : html`<span class="sep"></span>${align("left")}${align("center")}${align("right")}${align("justify")}`}
      <span class="sep"></span>
      ${this.#button(
        str("richTextLink"),
        ICONS.link,
        () => {
          const href = prompt(
            str("richTextLinkPrompt"),
            st?.link ?? "https://",
          );
          if (href !== null) ed?.setLink(href.trim() || null);
        },
        st?.marks.link,
      )}
      ${compact ? nothing : this.#button(str("richTextQuote"), ICONS.quote, () => ed?.toggleQuote())}
      ${compact ? nothing : this.#button(str("richTextRule"), ICONS.rule, () => ed?.insertRule())}
      ${this.#button(str("richTextClear"), ICONS.clear, () => ed?.clearFormatting())}
      <span class="sep"></span>
      ${
        this.tree.length
          ? html`<button
              type="button"
              class="var"
              title=${str("richTextInsertVariable")}
              ?disabled=${this.readonly}
              @pointerdown=${(e: Event) => e.preventDefault()}
              @click=${() => this.openVariables()}
            >
              ${ICONS.variable} ${str("richTextVariable")}
            </button>`
          : nothing
      }
      <span style="flex:1"></span>
      ${this.#button(str("richTextUndo"), ICONS.undo, () => ed?.undo(), undefined, !st?.canUndo)}
      ${this.#button(str("richTextRedo"), ICONS.redo, () => ed?.redo(), undefined, !st?.canRedo)}
    </div>`;
  }

  /** The native `input` / `change` of the editable area and of the picker are composed: they would reach the host's listeners with no `detail.doc`. Only the element's own events leave it. */
  #stopNative = (e: Event) => e.stopPropagation();

  override render() {
    return html`<div
      class="frame"
      @input=${this.#stopNative}
      @change=${this.#stopNative}
    >
      ${this.#toolbar()}
      <div
        class="content"
        part="content"
        data-loading=${str("richTextLoading")}
      ></div>
      <nlc-token-picker
        class="values"
        deep
        .offerUse=${false}
        .label=${str("richTextInsertVariable")}
        @nlc-token-pick=${(e: CustomEvent<TokenPickDetail>) => this.#onPick(e.detail)}
      ></nlc-token-picker>
      <nlc-token-picker
        class="commands"
        .offerUse=${false}
        .label=${str("richTextCommands")}
        @nlc-token-pick=${(e: CustomEvent<TokenPickDetail>) =>
          this.#editor?.runSlash(e.detail.node.key as RichSlashCommand)}
      ></nlc-token-picker>
    </div>`;
  }
}

define("nlc-rich-text", nlcRichText);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-rich-text": nlcRichText;
  }
}
