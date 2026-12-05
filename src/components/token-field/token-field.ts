import {
  html,
  nothing,
  unsafeCSS,
  type PropertyValues,
  type TemplateResult,
} from "lit";
import { live } from "lit/directives/live.js";
import { ClickAwayController } from "../../core/click-away";
import { nlcFormControl } from "../../core/form-control";
import { base, define } from "../../core/nlc-element";
import { str } from "../../core/strings";
import "../token-picker/token-picker";
import type {
  nlcTokenPicker,
  TokenPickDetail,
} from "../token-picker/token-picker";
import {
  childrenOf,
  knownPath,
  newTokenSegment,
  nodeOf,
  pickerOptions,
  type NlcTokenNode,
} from "../token-picker/picker-model";
import {
  isSegment,
  listItem,
  normalize,
  parse,
  serialize,
  type TokenMode,
  type TokenPart,
} from "./model";
import styles from "./token-field.scss?inline";

/** The tree model is the one of `nlc-token-picker`, the drill-down selector this field opens. */
export type { NlcTokenKind, NlcTokenNode } from "../token-picker/picker-model";

const KINDS = ["root", "container", "entity", "field", "value", "system"];
const kindClass = (kind?: string) =>
  kind && KINDS.includes(kind) ? kind : "free";

interface Composer {
  /** Index in the parts where the token being built will go. */
  at: number;
  segs: string[];
}

/**
 * A field whose text may hold values picked from a tree (`context › quote › fields › totalAmount`): the text is typed
 * normally and each value is an outlined chip, colored by what it is (`root`, `entity`, `field`, `value`, `system`). A
 * value is picked a level at a time from a menu that lists only what is valid there, with its label and type, and
 * is filtered as the author types, like the completion of an editor. Where the choices are free (the beginning of a text,
 * a part of the tree whose shape is not known) the menu offers **Manual text**: the author writes what they want. What
 * is not a plain path (`${ $count(rows) }`) is kept as a dashed chip and written back unchanged.
 *
 * Modes (`mode`): `mixed` (default) is text with values in it, a value written `${ path }`; `path` is exactly one path
 * (the value is the bare path, e.g. a data to check); `expression` is a bare expression (a condition), the words that
 * start with a root of the tree become chips and are written bare; `list` is a list of values (roles, fields, types…)
 * without text between them: the value is the items joined by `separator` (default `,`), the property `values` reads
 * and writes them as an array; `max-items` limits how many it keeps (a new one replaces the oldest). In the list mode typing filters the menu at once; Enter, Tab or `,` picks the highlighted
 * choice or, with `manual-text`, adds what was typed as a free item (dashed chip).
 *
 * Typing `${` (mixed), starting a word of a root (expression), `Ctrl+Space`, the arrow down or the `+` button opens the
 * menu. In the menu: arrows move, Enter or Tab picks (a name the menu does not offer is taken as typed, with
 * `manual-text`), `Escape` closes, Backspace on an empty filter goes up a level. A
 * chip cuts the path there when clicked; Backspace at the start of a text removes the chip before it.
 *
 * Attributes: all field attributes (`label`, `helper`, `error`, `required`, `disabled`, `readonly`, `name`, `variant`,
 * `size`), `mode`, `placeholder`, `manual-text` (`false` removes the manual text entry), `token-start` / `token-end`
 * (default `${ ` and ` }`), `separator` (list mode, default `,`), `max-items` (list mode), `strict` (a value whose path
 * the tree does not know is marked and listed under the field as a warning; it is kept, never refused). Properties:
 * `tree` (`NlcTokenNode[]`), `values` (list mode: the items as `string[]`), `unknownPaths` (read: the unknown paths
 * with `strict`). Texts: `str()` keys `token*`.
 *
 * @slot label / helper / error / left-section / right-section
 * @csspart root / label / wrapper / parts / text / token / segment / remove / add / dropdown / option / helper / error
 * @fires nlc-token-create - `{ segs }`: host action in path mode when `allow-create` is enabled
 * @fires input / change - The `value` changed (`change` after a value is picked or removed, or the field loses focus)
 */
export class nlcTokenField extends nlcFormControl<string> {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    tree: { attribute: false },
    mode: { reflect: true },
    placeholder: {},
    variant: { reflect: true },
    manualText: {
      attribute: "manual-text",
      converter: { fromAttribute: (v: string | null) => v !== "false" },
    },
    tokenStart: { attribute: "token-start" },
    tokenEnd: { attribute: "token-end" },
    separator: {},
    maxItems: { type: Number, attribute: "max-items" },
    strict: { type: Boolean, reflect: true },
    allowCreate: { type: Boolean, attribute: "allow-create" },
    canCreate: { attribute: false },
    _parts: { state: true },
    _composer: { state: true },
    _filter: { state: true },
    _active: { state: true },
  };

  declare tree: NlcTokenNode[];
  declare mode: TokenMode;
  declare placeholder: string;
  declare variant: "default" | "filled" | "unstyled" | "underline";
  declare manualText: boolean;
  declare tokenStart: string;
  declare tokenEnd: string;
  /** List mode: the separator of the items in `value` (default `,`). */
  declare separator: string;
  /** List mode: the most items kept (0: no limit); a new item beyond it replaces the oldest. */
  declare maxItems: number;
  /** Values whose path the tree does not know are marked and listed under the field (a warning: they stay). */
  declare strict: boolean;
  /** Offers creation of a new key in path mode. The host saves it and sets the value. */
  declare allowCreate: boolean;
  /** Optional restriction on the complete proposed path. */
  declare canCreate?: (segs: readonly string[]) => boolean;
  declare _parts: TokenPart[];
  declare _composer: Composer | null;
  declare _filter: string;
  declare _active: number;

  #last = "";
  #shown = false;
  /** A focus the field gives itself (after a pick): it does not open the menu. */
  #selfFocus = false;
  /** Where the caret was when a text of the field lost focus: `insert()` writes there. */
  #caret: { index: number; pos: number } | undefined;

  constructor() {
    super();
    this.tree = [];
    this.mode = "mixed";
    this.placeholder = "";
    this.variant = "default";
    this.manualText = true;
    this.allowCreate = false;
    this.tokenStart = "${ ";
    this.tokenEnd = " }";
    this.separator = ",";
    this.maxItems = 0;
    this._parts = [{ k: "text", v: "" }];
    this._composer = null;
    this._filter = "";
    this._active = 0;
    new ClickAwayController(this, () => this.#leaveComposer());
    this.addEventListener("focusout", (e) => {
      const next = e.relatedTarget as Node | null;
      if (next && (this.contains(next) || this.renderRoot.contains(next)))
        return;
      // A render that swaps the focused input for another one blurs for a moment: look again once it is done.
      setTimeout(() => {
        const active = (this.renderRoot as ShadowRoot).activeElement;
        if (!active && !this.matches(":focus-within")) this.#leaveComposer();
      }, 0);
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#picker?.hide();
    this.#shown = false;
  }

  // ---- Value <-> parts ------------------------------------------------------------------

  get #rootKeys() {
    return this.tree.map((n) => n.key);
  }

  #parse(value: string): TokenPart[] {
    return normalize(
      parse(value ?? "", this.mode, {
        open: this.tokenStart,
        close: this.tokenEnd,
        roots: this.#rootKeys,
        separator: this.separator,
      }),
      this.mode,
    );
  }

  #write(parts: TokenPart[]) {
    return serialize(
      parts,
      this.mode,
      this.tokenStart,
      this.tokenEnd,
      this.separator,
    );
  }

  /** List mode: the items of `value` as an array. */
  get values(): string[] {
    return (this.value ?? "")
      .split(this.separator || ",")
      .map((v) => v.trim())
      .filter(Boolean);
  }

  set values(list: readonly string[] | null | undefined) {
    this.value = (list ?? [])
      .map((v) => String(v).trim())
      .filter(Boolean)
      .join(this.separator || ",");
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate?.(changed);
    const outside =
      (changed.has("value") && (this.value ?? "") !== this.#last) ||
      changed.has("mode") ||
      changed.has("tokenStart") ||
      changed.has("tokenEnd") ||
      changed.has("separator") ||
      (changed.has("tree") &&
        (this.mode === "expression" || this.mode === "list"));
    if (outside && !this._composer) {
      this._parts = this.#parse(this.value ?? "");
      this.#last = this.#write(this._parts);
    }
  }

  /** Applies new parts: writes `value` and tells the page. */
  #set(parts: TokenPart[], change = false) {
    if (this.mode === "list" && this.maxItems > 0) {
      const items = parts.filter((p) => p.k !== "text");
      // the newest items win: drop the oldest beyond the limit
      while (items.length > this.maxItems) {
        const oldest = items.shift()!;
        parts = parts.filter((p) => p !== oldest);
      }
    }
    this._parts = normalize(parts, this.mode);
    const value = this.#write(this._parts);
    this.#last = value;
    this.commit(value, change);
  }

  /**
   * Inserts an expression typed elsewhere (a function of a palette, `$sum(context.rows.amount)`) where the caret was
   * when the field lost focus, or at the end: as a value in the `mixed` mode (`${ text }`), as text in the
   * `expression` mode. Not available in the `path` and `list` modes (one path, or items). Returns whether it was
   * inserted.
   */
  insert(text: string): boolean {
    if (
      this.disabled ||
      this.readonly ||
      !text ||
      this.mode === "path" ||
      this.mode === "list"
    )
      return false;
    const body =
      this.mode === "mixed"
        ? `${this.tokenStart}${text}${this.tokenEnd}`
        : text;
    const full = this.#write(this._parts);
    let offset = full.length;
    const c = this.#caret;
    const part = c ? this._parts[c.index] : undefined;
    if (c && part?.k === "text")
      offset =
        this.#write(this._parts.slice(0, c.index)).length +
        Math.min(c.pos, part.v.length);
    const value = full.slice(0, offset) + body + full.slice(offset);
    this._parts = this.#parse(value);
    this.#last = this.#write(this._parts);
    this.#caret = undefined;
    this.commit(this.#last, true);
    return true;
  }

  // ---- Focus helpers --------------------------------------------------------------------

  #focusText(index: number, caret?: number) {
    void this.updateComplete.then(() => {
      // the list mode has one text: the one being typed, at the end
      if (this.mode === "list") index = this._parts.length - 1;
      const el = this.renderRoot.querySelector<HTMLInputElement>(
        `input.text[data-i="${index}"]`,
      );
      if (!el) return;
      this.#selfFocus = true;
      el.focus();
      this.#selfFocus = false;
      const at = caret ?? el.value.length;
      el.setSelectionRange(at, at);
    });
  }

  #focusFilter() {
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector<HTMLInputElement>("input.filter")?.focus(),
    );
  }

  // ---- Composer (the value being picked) ------------------------------------------------

  /** Starts a value at `index` of the parts, splitting the text at `caret` when it is in the middle of a text. */
  #open(index: number, caret = 0, segs: string[] = [], filter = "") {
    if (this.disabled || this.readonly) return;
    let parts = [...this._parts];
    let at = index;
    const part = parts[index];
    if (part?.k === "text" && this.mode !== "path") {
      parts.splice(
        index,
        1,
        { k: "text", v: part.v.slice(0, caret) },
        {
          k: "text",
          v: part.v.slice(caret),
        },
      );
      at = index + 1;
    }
    if (this.mode === "path") parts = [];
    this._parts = parts;
    this._composer = { at: this.mode === "path" ? 0 : at, segs };
    this._filter = filter;
    this._active = 0;
    this.#focusFilter();
  }

  #leaveComposer() {
    const c = this._composer;
    if (!c) return;
    if (c.segs.length) this.#commitToken(c.segs, false);
    else if (this.mode === "list" && this.manualText && this._filter.trim())
      this.#commitTyped(this._filter);
    else this.#cancelComposer(false);
  }

  #cancelComposer(focusText = true) {
    const c = this._composer;
    if (!c) return;
    this._composer = null;
    this._filter = "";
    const parts = normalize(this._parts, this.mode);
    const index = Math.min(c.at, parts.length - 1);
    this._parts = parts;
    this.#set(parts);
    if (focusText && this.mode !== "path")
      this.#focusText(Math.max(0, index - 1));
  }

  #commitToken(segs: string[], focusNext = true) {
    const c = this._composer;
    if (!c || !segs.length) return;
    const parts = [...this._parts];
    parts.splice(c.at, 0, { k: "token", segs });
    this._composer = null;
    this._filter = "";
    this.#set(parts, true);
    if (focusNext && this.mode !== "path") this.#focusText(c.at + 1, 0);
  }

  /** A choice of the picker: `rel` is its path from the current level (one segment, more for a deep match). */
  #choose(rel: string[]) {
    const c = this._composer;
    if (!c) return;
    const segs = [...c.segs, ...rel];
    const below = childrenOf(this.tree, segs);
    this._filter = "";
    this._active = 0;
    // A value (nothing left to pick) completes the path.
    if (below !== undefined && below.length === 0) this.#commitToken(segs);
    else {
      this._composer = { ...c, segs };
      this.#focusFilter();
    }
  }

  #typedSegment() {
    const c = this._composer;
    const typed = this._filter.trim();
    if (!c || !isSegment(typed)) return;
    this._composer = { ...c, segs: [...c.segs, typed] };
    this._filter = "";
    this.#focusFilter();
  }

  /** List mode: adds what was typed as an item (a path becomes a token, anything else a free item). */
  #commitTyped(typed: string) {
    const c = this._composer;
    if (!c || !typed.trim()) return;
    const parts = [...this._parts];
    parts.splice(c.at, 0, listItem(typed, this.#rootKeys));
    this._composer = null;
    this._filter = "";
    this.#set(parts, true);
    this.#focusText(0, 0);
  }

  /** "Manual text": leaves the menu and writes free text where the value would go. */
  #manualText() {
    const c = this._composer;
    if (!c) return;
    if (this.mode === "list") {
      const typed = this._filter.trim();
      if (typed) this.#commitTyped(typed);
      else this.#cancelComposer();
      return;
    }
    this._composer = null;
    this._filter = "";
    const parts = normalize(this._parts, this.mode);
    this._parts = parts;
    this.#set(parts);
    this.#focusText(Math.max(0, c.at - 1));
  }

  get #picker() {
    return (
      this.renderRoot?.querySelector<nlcTokenPicker>("nlc-token-picker") ?? null
    );
  }

  /** Keys a list already holds: not offered again. */
  #taken(): string[] {
    return this.mode === "list"
      ? this._parts
          .filter((p) => p.k === "token" && p.segs.length === 1)
          .map((p) => (p as { segs: string[] }).segs[0]!)
      : [];
  }

  #options() {
    const c = this._composer;
    if (!c)
      return {
        list: [] as NlcTokenNode[] | undefined,
        shown: [] as ReturnType<typeof pickerOptions>["shown"],
        taken: 0,
      };
    return pickerOptions({
      tree: this.tree,
      segs: c.segs,
      filter: this._filter,
      exclude: this.#taken(),
    });
  }

  #newSegment(segs: readonly string[]) {
    if (!this.allowCreate || this.mode !== "path") return;
    const segment = newTokenSegment(this.tree, segs, this._filter);
    if (segment && (!this.canCreate || this.canCreate([...segs, segment])))
      return segment;
  }

  #onFilterKey = (e: KeyboardEvent) => {
    const c = this._composer;
    if (!c) return;
    const { list, shown } = this.#options();
    const newSegment = this.#newSegment(c.segs);
    const rows = shown.length + Number(!!newSegment);
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        this._active = rows ? (this._active + 1) % rows : 0;
        break;
      case "ArrowUp":
        e.preventDefault();
        this._active = rows ? (this._active - 1 + rows) % rows : 0;
        break;
      case ",":
        if (this.mode !== "list") break;
      // falls through: in the list mode a comma closes the item like Enter
      case "Enter":
      case "Tab":
        if (newSegment && this._active === shown.length) {
          if (e.key === "Enter") {
            e.preventDefault();
            this.#picker?.pickActive();
          } else this.#dismissCreation();
          break;
        }
        if (this.mode === "list" && e.key !== "Tab" && !shown.length) {
          // nothing matches: the typed text becomes a free item (if allowed)
          e.preventDefault();
          if (this._filter.trim() && this.manualText)
            this.#commitTyped(this._filter);
          break;
        }
        if (this.mode === "list" && e.key === "Tab" && !this._filter.trim()) {
          this.#cancelComposer(false);
          break;
        }
        if (list === undefined && !this.allowCreate) {
          e.preventDefault();
          this.#typedSegment();
        } else if (shown[this._active]) {
          e.preventDefault();
          this.#choose(shown[this._active]!.rel);
        } else if (
          !shown.length &&
          this.manualText &&
          isSegment(this._filter.trim())
        ) {
          // a name the tree does not know at a known level (a key written by the workflow itself): the menu said
          // "type the value", so the typed name is the segment, not lost
          e.preventDefault();
          this.#typedSegment();
        } else if (e.key === "Enter" && c.segs.length) {
          e.preventDefault();
          this.#commitToken(c.segs);
        }
        break;
      case ".":
        if (list === undefined && !this.allowCreate) {
          e.preventDefault();
          this.#typedSegment();
        } else if (this._filter && shown[this._active]) {
          e.preventDefault();
          this.#choose(shown[this._active]!.rel);
        } else if (
          !shown.length &&
          this.manualText &&
          isSegment(this._filter.trim())
        ) {
          e.preventDefault();
          this.#typedSegment();
        }
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        if (c.segs.length) this.#commitToken(c.segs);
        else this.#cancelComposer();
        break;
      case "Backspace":
        if (!this._filter) {
          e.preventDefault();
          if (c.segs.length)
            this._composer = { ...c, segs: c.segs.slice(0, -1) };
          else this.#cancelComposer();
        }
        break;
    }
  };

  // ---- Text parts -----------------------------------------------------------------------

  #onText(index: number, e: Event) {
    const input = e.target as HTMLInputElement;
    const part = this._parts[index];
    if (part?.k !== "text") return;
    const caret = input.selectionStart ?? input.value.length;
    let v = input.value;
    // List mode: what is typed filters the menu of the choices.
    if (this.mode === "list") {
      const parts = [...this._parts];
      parts[index] = { k: "text", v: "" };
      this._parts = parts;
      if (v.trim()) this.#open(index, 0, [], v.trim());
      return;
    }
    // Typing the start of a value (`${`) opens the menu in its place.
    if (this.mode === "mixed") {
      const open = this.tokenStart.trim();
      if (v.slice(Math.max(0, caret - open.length), caret) === open) {
        v = v.slice(0, caret - open.length) + v.slice(caret);
        const parts = [...this._parts];
        parts[index] = { k: "text", v };
        this._parts = parts;
        this.#open(index, caret - open.length);
        return;
      }
    }
    // A word that starts with a root of the tree opens the menu with what was typed (expression mode).
    if (this.mode === "expression") {
      const word = /[A-Za-z_][A-Za-z0-9_]*$/.exec(v.slice(0, caret))?.[0] ?? "";
      const before = v.slice(0, caret - word.length);
      const q = word.toLowerCase();
      if (
        word.length >= 2 &&
        !/[A-Za-z0-9_.$'"]$/.test(before) &&
        this.tree.some((n) => n.key.toLowerCase().startsWith(q))
      ) {
        const parts = [...this._parts];
        parts[index] = { k: "text", v: before + v.slice(caret) };
        this._parts = parts;
        this.#open(index, before.length, [], word);
        return;
      }
    }
    const parts = [...this._parts];
    parts[index] = { k: "text", v };
    this.#set(parts);
  }

  /** List mode: the choices show as soon as the field is entered (by Tab, a click), not only once something is typed. */
  #onTextFocus(index: number, click = false) {
    if (
      this.mode !== "list" ||
      this._composer ||
      this.disabled ||
      this.readonly
    )
      return;
    if (this.#selfFocus && !click) return;
    if (!this.tree.length && this.manualText) return;
    this.#open(index, 0);
  }

  #onTextKey(index: number, e: KeyboardEvent) {
    const input = e.target as HTMLInputElement;
    const caret = input.selectionStart ?? 0;
    const collapsed = input.selectionStart === input.selectionEnd;
    if (
      (e.key === "ArrowDown" || (e.key === " " && e.ctrlKey)) &&
      !this.readonly &&
      (this.tree.length || this.mode === "list")
    ) {
      e.preventDefault();
      this.#open(index, caret);
      return;
    }
    if (e.key === "Backspace" && collapsed && caret === 0 && index > 0) {
      const prev = this._parts[index - 1];
      if (prev && prev.k !== "text") {
        e.preventDefault();
        this.#removePart(index - 1);
      }
      return;
    }
    if (e.key === "ArrowLeft" && collapsed && caret === 0 && index > 1) {
      e.preventDefault();
      this.#focusText(index - 2);
      return;
    }
    if (
      e.key === "ArrowRight" &&
      collapsed &&
      caret === input.value.length &&
      index + 2 < this._parts.length
    ) {
      e.preventDefault();
      this.#focusText(index + 2, 0);
      return;
    }
    this.submitOnEnter(e);
  }

  #removePart(index: number) {
    const parts = [...this._parts];
    const before = parts[index - 1];
    const caret = before?.k === "text" ? before.v.length : 0;
    parts.splice(index, 1);
    this.#set(parts, true);
    this.#focusText(Math.max(0, index - 1), caret);
  }

  #cut(index: number, upTo: number) {
    const part = this._parts[index];
    if (part?.k !== "token" || this.disabled || this.readonly) return;
    const parts = [...this._parts];
    parts.splice(index, 1);
    this._parts = parts;
    this._composer = {
      at: this.mode === "path" ? 0 : index,
      segs: part.segs.slice(0, upTo + 1),
    };
    this._filter = "";
    this._active = 0;
    this.#focusFilter();
  }

  #editRaw(index: number) {
    const part = this._parts[index];
    if (part?.k !== "raw" || this.disabled || this.readonly) return;
    const parts = [...this._parts];
    const text =
      this.mode === "mixed"
        ? `${this.tokenStart}${part.v}${this.tokenEnd}`
        : part.v;
    parts.splice(index, 1, { k: "text", v: text });
    this._parts = this.mode === "path" ? parts : normalize(parts, this.mode);
    const at = this.mode === "path" ? 0 : index;
    this.#focusText(at);
    void this.updateComplete.then(() => {
      const el = this.renderRoot.querySelector<HTMLInputElement>(
        `input.text[data-i="${at}"]`,
      );
      if (el) el.value = text;
    });
  }

  // ---- Menu -----------------------------------------------------------------------------

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    const open = !!this._composer;
    if (open === this.#shown) return;
    const picker = this.#picker;
    if (!open) {
      this.#shown = false;
      picker?.hide();
      return;
    }
    const anchor = this.renderRoot.querySelector<HTMLElement>(".wrapper");
    if (!picker || !anchor) return;
    this.#shown = true;
    picker.show(anchor, { matchWidth: true });
  }

  #dismissCreation() {
    this._composer = null;
    this._filter = "";
    this._parts = this.#parse(this.value);
  }

  /** The drill-down menu: the shared `nlc-token-picker`, driven by the composer of this field. */
  #menu(): TemplateResult {
    const c = this._composer;
    return html`<nlc-token-picker
      .tree=${this.tree}
      .segs=${c?.segs ?? []}
      .filter=${this._filter}
      .active=${this._active}
      .exclude=${this.#taken()}
      .manualText=${this.manualText && !!c && ((this.mode !== "path" && !c.segs.length) || childrenOf(this.tree, c.segs) === undefined)}
      .manualWithText=${this.mode === "list"}
      .allowCreate=${this.allowCreate && this.mode === "path"}
      .canCreate=${this.canCreate}
      @nlc-token-create=${this.#dismissCreation}
      .label=${this.label || str("tokenPick")}
      @nlc-token-pick=${(e: CustomEvent<TokenPickDetail>) => {
        const c = this._composer;
        if (c) this.#choose(e.detail.segs.slice(c.segs.length));
      }}
      @nlc-token-use=${() => this._composer && this.#commitToken(this._composer.segs)}
      @nlc-token-manual=${() => this.#manualText()}
      @nlc-token-typed=${() => this.#typedSegment()}
      @nlc-token-active=${(e: CustomEvent<{ index: number }>) => (this._active = e.detail.index)}
    ></nlc-token-picker>`;
  }

  #warning() {
    const unknown = this.unknownPaths;
    return unknown.length
      ? html`<div class="warning" part="warning" role="status">
          ${str("tokenNotFound").replace("{paths}", unknown.join(", "))}
        </div>`
      : nothing;
  }

  /** With `strict`: the paths of the values the tree does not know (none without a tree). */
  get unknownPaths(): string[] {
    if (!this.strict || !this.tree.length || this.mode === "list") return [];
    const out: string[] = [];
    for (const part of this._parts)
      if (part.k === "token" && !knownPath(this.tree, part.segs))
        out.push(part.segs.join("."));
    return [...new Set(out)];
  }

  // ---- Render ---------------------------------------------------------------------------

  /**
   * The text of a chip segment: in the list mode a value whose node has a label shows the label (a choice such as
   * `fieldValue` reads «il campo vale»); paths of the expression modes keep their names.
   */
  #segText(segs: string[], j: number): string {
    const s = segs[j] ?? "";
    if (this.mode !== "list" || segs.length !== 1) return s;
    return nodeOf(this.tree, segs.slice(0, 1))?.label || s;
  }

  #renderToken(part: Extract<TokenPart, { k: "token" }>, index: number) {
    const path = part.segs.join(".");
    const unknown =
      this.strict &&
      this.mode !== "list" &&
      this.tree.length > 0 &&
      !knownPath(this.tree, part.segs);
    return html`<span
      class="token ${unknown ? "unknown" : ""}"
      title=${unknown ? str("tokenNotFoundOne") : nothing}
      part="token"
      role="group"
      aria-label=${path}
    >
      ${part.segs.map(
        (s, j) =>
          html`${j ? html`<span class="sep" aria-hidden="true">›</span>` : nothing}<button
              class="seg ${kindClass(nodeOf(this.tree, part.segs.slice(0, j + 1))?.kind)}"
              part="segment"
              type="button"
              tabindex=${this.disabled ? -1 : 0}
              ?disabled=${this.disabled || this.readonly}
              title=${nodeOf(this.tree, part.segs.slice(0, j + 1))?.label ?? ""}
              aria-label=${str("tokenCut").replace("{path}", part.segs.slice(0, j + 1).join("."))}
              @click=${() => this.#cut(index, j)}
            >
              ${this.#segText(part.segs, j)}
            </button>`,
      )}
      ${
        this.disabled || this.readonly
          ? nothing
          : html`<button
              class="remove"
              part="remove"
              type="button"
              aria-label=${str("tokenRemove").replace("{path}", path)}
              @click=${() => this.#removePart(index)}
            >
              ×
            </button>`
      }
    </span>`;
  }

  #renderRaw(part: Extract<TokenPart, { k: "raw" }>, index: number) {
    return html`<span class="token raw" part="token">
      <button
        class="seg free"
        part="segment"
        type="button"
        ?disabled=${this.disabled || this.readonly}
        title=${str("tokenEditRaw")}
        @click=${() => this.#editRaw(index)}
      >
        ${part.v}
      </button>
      ${
        this.disabled || this.readonly
          ? nothing
          : html`<button
              class="remove"
              part="remove"
              type="button"
              aria-label=${str("remove")}
              @click=${() => this.#removePart(index)}
            >
              ×
            </button>`
      }
    </span>`;
  }

  #renderComposer(c: Composer) {
    const { list, shown } = this.#options();
    const active =
      this._active < shown.length + Number(!!this.#newSegment(c.segs)) &&
      this.#picker
        ? `${this.#picker.listboxId}-${this._active}`
        : "";
    return html`<span class="composer" part="token">
      ${c.segs.map(
        (s, i) =>
          html`${i ? html`<span class="sep" aria-hidden="true">›</span>` : nothing}<span
              class="seg ${kindClass(nodeOf(this.tree, c.segs.slice(0, i + 1))?.kind)}"
              >${s}</span
            >`,
      )}
      ${c.segs.length ? html`<span class="sep" aria-hidden="true">›</span>` : nothing}
      <input
        class="filter"
        role="combobox"
        aria-expanded="true"
        aria-controls=${this.#picker?.listboxId ?? nothing}
        aria-activedescendant=${active || nothing}
        aria-autocomplete="list"
        aria-label=${this.label || str("tokenPick")}
        autocomplete="off"
        size="1"
        style=${`width:${Math.max(6, this._filter.length + 1)}ch`}
        placeholder=${list === undefined ? "" : str("tokenFilter")}
        .value=${live(this._filter)}
        @input=${(e: Event) => {
          this._filter = (e.target as HTMLInputElement).value;
          this._active = 0;
        }}
        @keydown=${this.#onFilterKey}
      />
    </span>`;
  }

  override render() {
    const c = this._composer;
    const empty = this._parts.every((p) => p.k === "text" && !p.v) && !c;
    // a list that can only be picked from, with nothing to pick: said in the field too, before it is opened
    const none = this.mode === "list" && !this.manualText && !this.tree.length;
    this.toggleAttribute("data-no-options", none);
    const body: unknown[] = [];
    this._parts.forEach((part, i) => {
      if (c && c.at === i) body.push(this.#renderComposer(c));
      if (part.k === "text") {
        body.push(
          html`<input
            class="text"
            part="input"
            data-i=${i}
            id=${i === 0 ? this.fieldId : nothing}
            size="1"
            style=${`width:${part.v ? part.v.length + 1 : i === this._parts.length - 1 ? 6 : 0.3}ch`}
            .value=${live(part.v)}
            placeholder=${empty && i === this._parts.length - 1 ? (none ? str("tokenNoOptionsShort") : this.placeholder) || nothing : nothing}
            ?disabled=${this.disabled}
            ?readonly=${this.readonly}
            aria-label=${this.label || str("tokenText")}
            aria-describedby=${this.describedBy}
            aria-invalid=${this.invalid ? "true" : "false"}
            autocomplete="off"
            @focus=${() => this.#onTextFocus(i)}
            @click=${() => this.#onTextFocus(i, true)}
            @input=${(e: Event) => this.#onText(i, e)}
            @change=${() => this.dispatchEvent(new Event("change", { bubbles: true, composed: true }))}
            @keydown=${(e: KeyboardEvent) => this.#onTextKey(i, e)}
            @blur=${(e: FocusEvent) => {
              const input = e.target as HTMLInputElement;
              this.#caret = {
                index: i,
                pos: input.selectionStart ?? input.value.length,
              };
            }}
          />`,
        );
      } else if (part.k === "token") body.push(this.#renderToken(part, i));
      else body.push(this.#renderRaw(part, i));
    });
    if (c && c.at >= this._parts.length) body.push(this.#renderComposer(c));
    // The path mode has no text to type in: a filter input opens the menu.
    if (this.mode === "path" && !c) {
      body.push(
        html`<input
          class="idle"
          part="input"
          id=${this._parts.length ? nothing : this.fieldId}
          placeholder=${this._parts.length ? "" : this.placeholder || str("tokenPick")}
          aria-label=${this.label || str("tokenPick")}
          aria-describedby=${this.describedBy}
          aria-invalid=${this.invalid ? "true" : "false"}
          ?disabled=${this.disabled}
          ?readonly=${this.readonly}
          autocomplete="off"
          @focus=${() => {
            const first = this._parts[0];
            if (first?.k === "token") this.#open(0, 0, first.segs);
            else this.#open(0, 0);
          }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              const first = this._parts[0];
              this.#open(0, 0, first?.k === "token" ? first.segs : []);
            }
          }}
        />`,
      );
    }
    const add =
      this.disabled ||
      this.readonly ||
      !this.tree.length ||
      this.mode === "path"
        ? nothing
        : html`<button
            class="add"
            part="add"
            type="button"
            aria-label=${str("tokenInsert")}
            title=${str("tokenInsert")}
            @pointerdown=${(e: Event) => e.preventDefault()}
            @click=${() => {
              const last = this._parts.length - 1;
              const active = (this.renderRoot as ShadowRoot)
                .activeElement as HTMLInputElement | null;
              const index = Number(active?.dataset?.i ?? last);
              const part = this._parts[index];
              this.#open(
                Number.isNaN(index) ? last : index,
                part?.k === "text"
                  ? (active?.selectionStart ?? part.v.length)
                  : 0,
              );
            }}
          >
            +
          </button>`;
    return html`${this.renderField(
        this.renderWrapper(
          html`<div
            class="parts"
            part="parts"
            role="group"
            aria-labelledby=${this.label ? `${this.fieldId}-label` : nothing}
            @click=${(e: Event) => {
              if (
                e.target !== e.currentTarget ||
                this.disabled ||
                this.readonly
              )
                return;
              if (this.mode === "path")
                this.#open(
                  0,
                  0,
                  this._parts[0]?.k === "token"
                    ? (this._parts[0] as { segs: string[] }).segs
                    : [],
                );
              else this.#focusText(this._parts.length - 1);
            }}
          >
            ${body}
          </div>`,
          add,
        ),
      )}${this.#warning()}${this.#menu()}<span
        class="visually-hidden"
        role="status"
        aria-live="polite"
        >${c ? str("tokenMenuOpen") : ""}</span
      >`;
  }
}

define("nlc-token-field", nlcTokenField);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-token-field": nlcTokenField;
  }
}
