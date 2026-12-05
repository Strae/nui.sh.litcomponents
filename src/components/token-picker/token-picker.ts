import TokenPickerScss from "./token-picker.scss?inline";
import { html, LitElement, nothing, type PropertyValues, unsafeCSS } from "lit";
import { showFloating } from "../../core/floating";
import { cssZoom } from "../../core/position";
import { define, nextId } from "../../core/nlc-element";
import { str, type NlcStrings } from "../../core/strings";
import {
  nodeOf,
  newTokenSegment,
  isLeaf,
  pickerOptions,
  type NlcTokenNode,
  type TokenChoice,
} from "./picker-model";

export type { NlcTokenKind, NlcTokenNode, TokenChoice } from "./picker-model";

const KINDS = ["root", "container", "entity", "field", "value", "system"];
const kindClass = (kind?: string) =>
  kind && KINDS.includes(kind) ? kind : "free";

const TYPE_KEYS: Record<string, keyof NlcStrings> = {
  text: "tokenTypeText",
  number: "tokenTypeNumber",
  date: "tokenTypeDate",
  bool: "tokenTypeBool",
  choice: "tokenTypeChoice",
  list: "tokenTypeList",
  record: "tokenTypeRecord",
};

/** The type of a node as words (`testo`, `data`…). */
export const tokenTypeLabel = (node: NlcTokenNode): string => {
  const key = node.value ? TYPE_KEYS[node.value] : undefined;
  return key ? str(key) : "";
};

/**
 * The styles of the picker. It renders in the DOM of its host (so the host's input can point at its options with
 * `aria-activedescendant`): the sheet is adopted once by the shadow root (or the document) the picker is in.
 */
export const tokenPickerStyles = unsafeCSS(TokenPickerScss);

const adopted = new WeakSet<Document | ShadowRoot>();

/** Adopts the picker sheet into the shadow root (or document) of an element, once. */
function adoptStyles(el: Element) {
  const root = el.getRootNode() as Document | ShadowRoot;
  if (adopted.has(root) || !("adoptedStyleSheets" in root)) return;
  const sheet = tokenPickerStyles.styleSheet;
  if (!sheet) return;
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  adopted.add(root);
}

/** What the host receives when a choice is picked. */
export interface TokenPickDetail {
  /** The whole path (the current level and the picked node, more segments for a deep match). */
  segs: string[];
  node: NlcTokenNode;
  /** Nothing to pick below it: the path is complete. */
  leaf: boolean;
}

/**
 * **The** drill-down selector of values from a tree (`NlcTokenNode[]`): one level at a time, filtered as the author
 * types, with label, type and a sample value of each choice, the matches further down the tree (`deep`), "Use
 * {path}" on a node that has children, "Manual text". The same panel is used by `nlc-token-field`, the `{{` menu of
 * `nlc-rich-text` and the `${` completion of `nlc-json-input`'s code editor.
 *
 * It is a controlled panel: the host owns the text being typed and the keyboard focus. The host sets `tree`, `segs`
 * (the level being browsed), `filter` (what was typed at that level), `active` (the highlighted choice), opens it with
 * `show(anchor)` (an element, or the `DOMRect` of a caret) and closes it with `hide()`; arrows go to `move()`, Enter to
 * `pickActive()`. It renders in the host's DOM (no shadow root), so the host's combobox input can reference
 * `listboxId` and `activeId()` (`aria-controls`, `aria-activedescendant`); its sheet is adopted by that root.
 *
 * Properties: `tree`, `segs`, `filter`, `active`, `exclude` (first-level keys not offered), `deep` (search below the
 * level from 2 characters), `manualText` (offer "Manual text"), `offerUse` (offer "Use {path}" on a node with
 * children), `manualWithText` ("Manual text: <typed>"), `label` (accessible name of the list).
 *
 * @fires nlc-token-pick - `{ segs, node, leaf }`: a choice was clicked or picked with `pickActive()`
 * @fires nlc-token-use - `{ segs }`: "Use {path}" (a node with children taken as the value)
 * @fires nlc-token-manual - "Manual text"
 * @fires nlc-token-typed - `{ segment }`: the typed segment where the shape is not known
 * @fires nlc-token-create - `{ segs }`: request to create the typed key when `allow-create` is enabled
 * @fires nlc-token-active - `{ index }`: the pointer moved over a choice
 */
export class nlcTokenPicker extends LitElement {
  static override properties = {
    tree: { attribute: false },
    segs: { attribute: false },
    filter: {},
    active: { type: Number },
    exclude: { attribute: false },
    deep: { type: Boolean },
    manualText: { type: Boolean, attribute: "manual-text" },
    offerUse: { type: Boolean, attribute: "offer-use" },
    manualWithText: { type: Boolean, attribute: "manual-with-text" },
    label: {},
    allowCreate: { type: Boolean, attribute: "allow-create" },
    canCreate: { attribute: false },
  };

  declare tree: NlcTokenNode[];
  declare segs: string[];
  declare filter: string;
  declare active: number;
  declare exclude: string[];
  declare deep: boolean;
  declare manualText: boolean;
  declare offerUse: boolean;
  /** "Manual text: <typed>" (the typed text is what manual text adds, as in a list of values). */
  declare manualWithText: boolean;
  declare label: string;
  /** Offer to create a valid typed segment that does not exist at the current level. */
  declare allowCreate: boolean;
  /** Optional restriction on the complete proposed path. */
  declare canCreate?: (segs: readonly string[]) => boolean;

  readonly listboxId = nextId("nlc-token-picker");
  #hide: ((animate?: boolean) => Promise<void>) | null = null;
  #anchor: Element | DOMRect | null = null;
  #matchWidth = false;

  constructor() {
    super();
    this.tree = [];
    this.segs = [];
    this.filter = "";
    this.active = 0;
    this.exclude = [];
    this.deep = false;
    this.manualText = false;
    this.offerUse = true;
    this.manualWithText = false;
    this.label = "";
    this.allowCreate = false;
  }

  protected override createRenderRoot() {
    return this;
  }

  override connectedCallback() {
    super.connectedCallback();
    adoptStyles(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    void this.#hide?.(false);
    this.#hide = null;
  }

  /** The choices shown now (the same list the host navigates). */
  choices() {
    return pickerOptions({
      tree: this.tree,
      segs: this.segs,
      filter: this.filter,
      exclude: this.exclude,
      deep: this.deep,
    });
  }

  #newSegment() {
    if (!this.allowCreate) return;
    const segment = newTokenSegment(this.tree, this.segs, this.filter);
    if (segment && (!this.canCreate || this.canCreate([...this.segs, segment])))
      return segment;
  }

  /** The id of the highlighted option (for `aria-activedescendant`), `""` when none. */
  activeId(): string {
    return this.active <
      this.choices().shown.length + Number(!!this.#newSegment())
      ? `${this.listboxId}-${this.active}`
      : "";
  }

  get open(): boolean {
    return !!this.#hide;
  }

  /** Opens the panel under an element (`matchWidth`: as wide as it) or under a caret rectangle. */
  show(anchor: Element | DOMRect, options: { matchWidth?: boolean } = {}) {
    this.#anchor = anchor;
    this.#matchWidth = !!options.matchWidth;
    void this.updateComplete.then(() => this.#place());
  }

  /** Moves the panel to a new caret rectangle (while typing). */
  reposition(anchor: Element | DOMRect) {
    this.#anchor = anchor;
    if (this.#hide) void this.updateComplete.then(() => this.#place());
  }

  hide() {
    void this.#hide?.(false);
    this.#hide = null;
    this.#anchor = null;
  }

  #place() {
    const panel = this.querySelector<HTMLElement>(".tp-panel");
    const marker = this.querySelector<HTMLElement>(".tp-marker");
    if (!panel || !marker || !this.#anchor) return;
    let anchor: Element;
    if (this.#anchor instanceof Element) anchor = this.#anchor;
    else {
      const r = this.#anchor;
      // a zoomed ancestor scales the lengths, a transformed one moves the origin of `fixed`: measure and correct
      const z = cssZoom(marker);
      const put = (left: number, top: number) =>
        Object.assign(marker.style, {
          left: `${left}px`,
          top: `${top}px`,
          height: `${Math.max(1, r.height) / z}px`,
        });
      put(r.left / z, r.top / z);
      const got = marker.getBoundingClientRect();
      if (Math.abs(got.left - r.left) > 0.5 || Math.abs(got.top - r.top) > 0.5)
        put((2 * r.left - got.left) / z, (2 * r.top - got.top) / z);
      anchor = marker;
    }
    void this.#hide?.(false);
    this.#hide = showFloating(anchor, panel, {
      placement: "bottom-start",
      offset: 4,
      matchWidth: this.#matchWidth,
      transition: "fade",
    });
  }

  /** Moves the highlight by `delta`, wrapping. */
  move(delta: number) {
    const rows = this.choices().shown.length + Number(!!this.#newSegment());
    this.active = rows ? (this.active + delta + rows) % rows : 0;
    void this.updateComplete.then(() =>
      this.querySelector(
        `#${CSS.escape(this.activeId() || "none")}`,
      )?.scrollIntoView({ block: "nearest" }),
    );
  }

  /** Picks the highlighted choice; false when there is none. */
  pickActive(): boolean {
    const shown = this.choices().shown;
    const choice = shown[this.active];
    if (!choice) {
      const segment = this.#newSegment();
      if (!segment || this.active !== shown.length) return false;
      this.#requestCreate(segment);
      return true;
    }
    this.#pick(choice);
    return true;
  }

  /** The highlighted choice, if any. */
  activeChoice(): TokenChoice | undefined {
    return this.choices().shown[this.active];
  }

  #emit(name: string, detail?: unknown) {
    this.dispatchEvent(
      new CustomEvent(name, { detail, bubbles: true, composed: true }),
    );
  }

  #requestCreate(segment: string) {
    this.#emit("nlc-token-create", { segs: [...this.segs, segment] });
  }

  #pick(choice: TokenChoice) {
    const segs = [...this.segs, ...choice.rel];
    const detail: TokenPickDetail = {
      segs,
      node: choice.node,
      leaf: isLeaf(this.tree, segs),
    };
    this.#emit("nlc-token-pick", detail);
  }

  protected override willUpdate(changed: PropertyValues) {
    if (
      (changed.has("filter") || changed.has("segs")) &&
      !changed.has("active")
    )
      this.active = 0;
  }

  #path(rel: string[], deep: boolean) {
    return html`<span class="tp-path"
      >${rel.map(
        (s, i) =>
          html`${i ? html`<span class="tp-sep" aria-hidden="true">›</span>` : nothing}<span
              class="tp-seg ${kindClass(nodeOf(this.tree, [...this.segs, ...rel.slice(0, i + 1)])?.kind)} ${
                deep && i < rel.length - 1 ? "dim" : ""
              }"
              >${s}</span
            >`,
      )}</span
    >`;
  }

  override render() {
    const { list, shown, taken } = this.choices();
    const current = this.segs.length ? nodeOf(this.tree, this.segs) : undefined;
    const typed = this.filter.trim();
    const segment = /^[A-Za-z_$][\w$]*$/.test(typed);
    const manual = this.manualText && (!this.segs.length || list === undefined);
    const firstDeep = shown.findIndex((c) => c.deep);
    const newSegment = this.#newSegment();
    return html`<span class="tp-marker" aria-hidden="true"></span>
      <div
        class="tp-panel"
        part="dropdown"
        popover="manual"
        @pointerdown=${(e: Event) => e.preventDefault()}
      >
        <div class="tp-crumbs">
          ${this.segs.map(
            (s, i) =>
              html`<span
                  class="tp-seg ${kindClass(nodeOf(this.tree, this.segs.slice(0, i + 1))?.kind)}"
                  >${s}</span
                ><span class="tp-sep">›</span>`,
          )}
          <span>${str("tokenNextLevel")}</span>
        </div>
        <div
          class="tp-list"
          id=${this.listboxId}
          role="listbox"
          aria-label=${this.label || str("tokenPick")}
        >
          ${
            this.offerUse &&
            this.segs.length &&
            current &&
            (current.children || current.unknownShape)
              ? html`<div
                  class="tp-option tp-use"
                  role="option"
                  @click=${() => this.#emit("nlc-token-use", { segs: [...this.segs] })}
                >
                  ${str("tokenUse").replace("{path}", this.segs.join("."))}
                </div>`
              : nothing
          }
          ${
            list === undefined
              ? html`<div class="tp-hint">${str("tokenUnknown")}</div>
                  ${
                    segment && !this.allowCreate
                      ? html`<div
                          class="tp-option"
                          role="option"
                          @click=${() => this.#emit("nlc-token-typed", { segment: typed })}
                        >
                          <span class="tp-seg free">${typed}</span>
                        </div>`
                      : nothing
                  }`
              : shown.length
                ? shown.map(
                    (choice, i) =>
                      html`${
                          i === firstDeep
                            ? html`<div class="tp-group" role="presentation">
                                ${str("tokenDeepMatches")}
                              </div>`
                            : nothing
                        }
                        <div
                          class="tp-option"
                          part="option"
                          id="${this.listboxId}-${i}"
                          role="option"
                          aria-selected=${i === this.active ? "true" : "false"}
                          ?data-active=${i === this.active}
                          @pointerenter=${() => {
                            this.active = i;
                            this.#emit("nlc-token-active", { index: i });
                          }}
                          @click=${() => this.#pick(choice)}
                        >
                          ${this.#path(choice.rel, choice.deep)}
                          <span class="tp-meta">
                            ${
                              choice.node.preview !== undefined &&
                              choice.node.preview !== ""
                                ? html`<span
                                    class="tp-preview"
                                    title=${choice.node.preview}
                                    >${choice.node.preview}</span
                                  >`
                                : choice.node.label &&
                                    choice.node.label !== choice.node.key
                                  ? choice.node.label
                                  : ""
                            }
                            ${
                              tokenTypeLabel(choice.node)
                                ? html`<span class="tp-seg value"
                                    >${tokenTypeLabel(choice.node)}</span
                                  >`
                                : nothing
                            }
                          </span>
                        </div>`,
                  )
                : !typed && !(list ?? []).length
                  ? html`<div
                      class="tp-hint tp-none"
                      part="empty"
                      role="status"
                    >
                      ${str(taken ? "tokenNoMoreOptions" : this.manualText ? "tokenNoOptionsFree" : "tokenNoOptions")}
                    </div>`
                  : newSegment
                    ? nothing
                    : html`<div class="tp-hint">${str("tokenNoMatch")}</div>`
          }
          ${
            newSegment
              ? html`<div
                  class="tp-option tp-use"
                  part="option"
                  id="${this.listboxId}-${shown.length}"
                  role="option"
                  aria-selected=${shown.length === this.active ? "true" : "false"}
                  ?data-active=${shown.length === this.active}
                  @pointerenter=${() => {
                    this.active = shown.length;
                    this.#emit("nlc-token-active", { index: shown.length });
                  }}
                  @click=${() => this.#requestCreate(newSegment)}
                >
                  ${str("tokenCreateHere").replace("{key}", newSegment)}
                </div>`
              : nothing
          }
          ${
            manual && list !== undefined
              ? html`<div
                  class="tp-option tp-manual"
                  role="option"
                  @click=${() => this.#emit("nlc-token-manual")}
                >
                  ${this.manualWithText && typed ? `${str("tokenManualText")}: ${typed}` : str("tokenManualText")}
                </div>`
              : nothing
          }
        </div>
      </div>`;
  }
}

define("nlc-token-picker", nlcTokenPicker);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-token-picker": nlcTokenPicker;
  }
}
