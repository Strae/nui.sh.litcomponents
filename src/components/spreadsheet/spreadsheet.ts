import { css, html } from "lit";
import { base, define, nlcElement } from "../../core/nlc-element";
import { str } from "../../core/strings";
import "../button/button";
import { OPENCALC_MESSAGES_IT } from "./opencalc-messages-it";
import { spreadsheetChange, type CellChange } from "./spreadsheet-change";
import { delimitedSheet } from "./delimited";
import { readXlsx, type XlsxReadSheet } from "./xlsx-reader";
import { writeXlsx, type XlsxOptions, type XlsxSheet } from "./xlsx-writer";

export type { SpreadsheetChange } from "./spreadsheet-change";
export type { XlsxReadSheet, XlsxReadValue } from "./xlsx-reader";
export { readXlsx } from "./xlsx-reader";

type Access = "view" | "preview" | "edit";
interface OpenCalcSheet extends HTMLElement {
  ready: Promise<{ wasmApi?: () => unknown } | undefined>;
  configure(options: {
    access: Access;
    locale?: string;
    messages?: Record<string, Readonly<Record<string, string>>>;
  }): Promise<void>;
  open(bytes: ArrayBuffer | Uint8Array, name: string): Promise<void>;
  save(): Promise<ArrayBuffer | Uint8Array<ArrayBuffer>>;
  theme(tokens: Record<string, string>): void;
  setColorScheme(scheme: "light" | "dark" | "auto"): void;
  commands(rules: {
    hidden?: readonly string[];
    disabled?: readonly string[];
  }): Promise<unknown>;
  on(
    event: "cellsChanged",
    listener: (change: CellChange) => void,
  ): Promise<() => void>;
  on(
    event: "selectionChanged",
    listener: (change: {
      sheet: number;
      activeCell: { row: number; col: number };
    }) => void,
  ): Promise<() => void>;
}

/**
 * The editor's theme tokens from the `--nlc-*` theme: every surface, text and control colour, so the grid, its chrome
 * and its menus all follow the page theme. `var()` resolves on the editor element (it inherits the page tokens); the
 * light/dark scheme is set to the page's own (`#scheme`), never the operating system's, so the editor's defaults for
 * the tokens not listed here agree with the colours that are.
 */
const THEME_TOKENS: Record<string, string> = {
  backgroundColor: "var(--nlc-color-card)",
  textColor: "var(--nlc-color-card-foreground)",
  mutedTextColor: "var(--nlc-color-text-muted)",
  faintTextColor: "var(--nlc-color-text-muted)",
  iconColor: "var(--nlc-color-text-muted)",
  borderColor: "var(--nlc-color-border)",
  controlBorderColor: "var(--nlc-color-input)",
  borderHoverColor: "var(--nlc-color-input)",
  surfaceColor: "var(--nlc-color-muted)",
  popoverBackgroundColor: "var(--nlc-color-popover)",
  gridlineColor: "var(--nlc-color-border)",
  accentColor: "var(--nlc-color-primary)",
  accentHoverColor: "var(--nlc-color-primary)",
  accentContrastColor: "var(--nlc-color-on-primary)",
  successColor: "var(--nlc-color-success)",
  dangerColor: "var(--nlc-color-danger)",
  tableHeaderColor: "var(--nlc-color-muted)",
};

/** Attribute of the page theme that forces a scheme (`create-theme.ts`). */
const SCHEME_ATTR = "data-nlc-scheme";

/** The editor catalogues the component ships, by language: the editor itself only has English. */
const CATALOGUES: Record<string, Readonly<Record<string, string>>> = {
  it: OPENCALC_MESSAGES_IT,
};

/**
 * Loads a same-origin OpenCalc editor for a spreadsheet already read by its host.
 * Set `src` to a Blob or ArrayBuffer and `name` to a supported filename, or `workbook` to the sheets to build
 * (`writeXlsx`, with `workbookOptions`): a generated workbook can be protected, with only some cells editable.
 * `assetsUrl` locates the pinned OpenCalc distribution. Access defaults to view. With an Italian `locale` the
 * editor's labels are Italian. `hiddenCommands` hides editor commands by id (`listCommands()` of OpenCalc).
 * `readWorkbook()` returns the values of every sheet as they are now: pasted cells fire no change event, so a host
 * that turns the sheet into data reads it whole.
 *
 * @fires nlc-spreadsheet-change - a user's change to cells in edit mode (`SpreadsheetChange`)
 * @fires nlc-spreadsheet-save - edited XLSX bytes and the suggested filename
 * @cssprop --nlc-spreadsheet-height - editor height
 */
export class nlcSpreadsheet extends nlcElement {
  static override styles = [
    base,
    css`
      :host {
        display: block;
      }
      :host(:fullscreen) {
        background: var(--nlc-color-card);
        padding: var(--nlc-space-sm, 0.5rem);
        --nlc-spreadsheet-height: calc(100dvh - 3rem);
      }
      #sheet.loading {
        visibility: hidden;
      }
      #sheet > * {
        display: block;
        height: var(--nlc-spreadsheet-height, 28rem);
      }
    `,
  ];

  static override properties = {
    src: { attribute: false },
    workbook: { attribute: false },
    workbookOptions: { attribute: false },
    hiddenCommands: { attribute: false },
    name: {},
    assetsUrl: { attribute: "assets-url" },
    access: {},
    locale: {},
    _status: { state: true },
  };

  declare src: Blob | ArrayBuffer | null;
  declare workbook: XlsxSheet[] | null;
  declare workbookOptions: XlsxOptions;
  declare hiddenCommands: readonly string[];
  declare name: string;
  declare assetsUrl: string;
  declare access: Access;
  declare locale: string;
  declare private _status: "idle" | "loading" | "ready" | "error";
  #sheet?: OpenCalcSheet;
  #stop?: () => void;
  #stopSelection?: () => void;
  #generation = 0;
  /** Sheet index and active cell of the editor (its `selectionChanged`). */
  #active = { sheet: 0, row: 0, col: 0 };
  /** The list-validation menu open when the current press began (see `#pressStart`). */
  #menuAtPress: Element | null = null;
  /** The press that just opened a list menu: its `click` must not reach the editor's dismiss-on-click. */
  #swallowClick = false;
  /** The next list menu was asked for from the keyboard: it takes the focus. */
  #menuFromKeyboard = false;
  #menuObserver?: MutationObserver;
  #schemeObserver?: MutationObserver;
  #schemeQuery?: MediaQueryList;

  constructor() {
    super();
    this.src = null;
    this.workbook = null;
    this.workbookOptions = {};
    this.hiddenCommands = [];
    this.name = "";
    this.assetsUrl = "";
    this.access = "view";
    this.locale = "";
    this._status = "idle";
  }

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener("fullscreenchange", this.#fullscreenChanged);
    this.requestUpdate("src", null);
  }

  override disconnectedCallback() {
    this.removeEventListener("fullscreenchange", this.#fullscreenChanged);
    this.#release();
    // Connected again, the editor is opened anew.
    this.#opened = undefined;
    super.disconnectedCallback();
  }

  #release() {
    this.#generation++;
    this.#stop?.();
    this.#stop = undefined;
    this.#stopSelection?.();
    this.#stopSelection = undefined;
    this.#menuObserver?.disconnect();
    this.#menuObserver = undefined;
    this.#schemeObserver?.disconnect();
    this.#schemeObserver = undefined;
    this.#schemeQuery?.removeEventListener("change", this.#schemeChanged);
    this.#schemeQuery = undefined;
    const sheet = this.#sheet;
    if (sheet) {
      sheet.removeEventListener("mousedown", this.#pressStart, true);
      sheet.removeEventListener("mousedown", this.#pressEnd);
      sheet.removeEventListener("click", this.#clicked);
      sheet.removeEventListener("keydown", this.#keyDown, true);
    }
    this.#editorHandle = undefined;
    this.#sheet?.remove();
    this.#sheet = undefined;
  }

  #editorHandle: { wasmApi?: () => unknown } | undefined;

  /** The page's scheme where the editor sits: the `color-scheme` the theme sets, else the system preference. */
  #scheme(): "light" | "dark" {
    const declared = getComputedStyle(this).colorScheme;
    if (declared === "dark" || declared === "light") return declared;
    return matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  /** Applies the page scheme again (the tokens are re-read and the grid repainted by `setColorScheme`). */
  #schemeChanged = () => {
    const sheet = this.#sheet;
    if (sheet && this._status !== "error") sheet.setColorScheme(this.#scheme());
  };

  #themeSheet(sheet: OpenCalcSheet) {
    sheet.theme(THEME_TOKENS);
    sheet.setColorScheme(this.#scheme());
    // The scheme or the theme of the page changes on the root (`data-nlc-scheme`, inline tokens, class), or with the
    // system preference when the page follows it.
    this.#schemeObserver = new MutationObserver(this.#schemeChanged);
    this.#schemeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: [SCHEME_ATTR, "style", "class"],
    });
    this.#schemeQuery = matchMedia("(prefers-color-scheme: dark)");
    this.#schemeQuery.addEventListener("change", this.#schemeChanged);
  }

  /** The list menu of the editor (a data-validation dropdown), when one is open. */
  #listMenu(): HTMLElement | null {
    return (
      this.#sheet?.shadowRoot?.querySelector<HTMLElement>(
        "#sheet-ctx.dv-menu",
      ) ?? null
    );
  }

  #grid(): HTMLElement | null {
    return (
      this.#sheet?.shadowRoot?.querySelector<HTMLElement>("canvas#grid") ?? null
    );
  }

  /**
   * OpenCalc opens a cell's list menu on the `mousedown` of its arrow and arms "close on the next click" in a zero
   * timeout, so the `click` of that same press closed it again: the menu showed only while the button was held and an
   * option could not be clicked. The press that opened a menu has its `click` stopped at the editor element, before the
   * document; the next click (an option, or anywhere else) closes it as intended.
   */
  #pressStart = () => {
    this.#menuAtPress = this.#listMenu();
    this.#swallowClick = false;
  };

  #pressEnd = () => {
    const menu = this.#listMenu();
    this.#swallowClick = !!menu && menu !== this.#menuAtPress;
  };

  #clicked = (event: Event) => {
    if (!this.#swallowClick) return;
    this.#swallowClick = false;
    event.stopPropagation();
  };

  /** True when the active cell has a list validation (the editor draws its dropdown arrow). */
  #activeHasList(): boolean {
    const api = this.#editorHandle?.wasmApi?.() as
      | {
          session_validation_at?: (
            sheet: number,
            row: number,
            col: number,
          ) => string;
        }
      | undefined;
    try {
      const values = api?.session_validation_at?.(
        this.#active.sheet,
        this.#active.row,
        this.#active.col,
      );
      return !!values && values !== "null";
    } catch {
      return false;
    }
  }

  /**
   * Keyboard on the grid: Space on a cell with a list opens its options (as Alt+Down, the editor's own chord); in an
   * open list menu the arrows, Home and End move between the options, Enter or Space picks one, Esc and Tab close it.
   */
  #keyDown = (event: KeyboardEvent) => {
    const grid = this.#grid();
    const target = event.composedPath()[0];
    if (grid && target === grid && this.access === "edit") {
      const plain =
        !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
      if (plain && event.key === " " && this.#activeHasList()) {
        event.preventDefault();
        event.stopPropagation();
        this.#menuFromKeyboard = true;
        grid.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "ArrowDown",
            code: "ArrowDown",
            altKey: true,
            bubbles: true,
            composed: true,
            cancelable: true,
          }),
        );
        return;
      }
      if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        event.key === "ArrowDown"
      )
        this.#menuFromKeyboard = true;
      return;
    }
    const menu = this.#listMenu();
    if (!menu || !(target instanceof HTMLElement) || !menu.contains(target))
      return;
    const options = [...menu.querySelectorAll<HTMLButtonElement>("button")];
    const index = options.indexOf(target as HTMLButtonElement);
    const move = (to: number) => {
      event.preventDefault();
      event.stopPropagation();
      options[Math.max(0, Math.min(options.length - 1, to))]?.focus();
    };
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(options.length - 1);
    else if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      menu.remove();
      grid?.focus();
    }
  };

  /** A list menu just opened: options get list semantics, and the keyboard one takes the focus. */
  #menuAdded(menu: HTMLElement) {
    menu.setAttribute("role", "listbox");
    const options = [...menu.querySelectorAll<HTMLButtonElement>("button")];
    for (const option of options) {
      option.setAttribute("role", "option");
      // After a pick the editor removes the menu: the grid gets the focus back, to go on with the keyboard.
      option.addEventListener("click", () =>
        queueMicrotask(() => this.#grid()?.focus()),
      );
    }
    if (this.#menuFromKeyboard) options[0]?.focus();
    this.#menuFromKeyboard = false;
  }

  #watchMenus(sheet: OpenCalcSheet) {
    const root = sheet.shadowRoot;
    if (!root) return;
    this.#menuObserver = new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes)
          if (
            node instanceof HTMLElement &&
            node.id === "sheet-ctx" &&
            node.classList.contains("dv-menu")
          )
            this.#menuAdded(node);
    });
    this.#menuObserver.observe(root, { childList: true });
    sheet.addEventListener("mousedown", this.#pressStart, true);
    sheet.addEventListener("mousedown", this.#pressEnd);
    sheet.addEventListener("click", this.#clicked);
    sheet.addEventListener("keydown", this.#keyDown, true);
  }

  /**
   * What the editor was opened with: the same `src` or `workbook` object, equal options, name and assets. A host that
   * re-renders with a new but equal `workbookOptions` must not reopen the sheet, which would drop the user's edits.
   */
  #opened: { source: unknown; key: string } | undefined;

  protected override updated(changed: Map<PropertyKey, unknown>) {
    const reopen = [
      "src",
      "workbook",
      "workbookOptions",
      "name",
      "assetsUrl",
    ].some((key) => changed.has(key));
    const source = this.src ?? this.workbook;
    const key = JSON.stringify([
      this.workbookOptions ?? {},
      this.name,
      this.assetsUrl,
    ]);
    if (
      reopen &&
      (this.#opened?.source !== source || this.#opened.key !== key)
    ) {
      this.#opened = { source, key };
      void this.#open();
    } else if (
      (changed.has("locale") || changed.has("access")) &&
      this.#sheet &&
      this._status === "ready"
    ) {
      const sheet = this.#sheet;
      void this.#configure(sheet).catch(() => {
        if (this.#sheet === sheet) this._status = "error";
      });
    }
  }

  #configure(sheet: OpenCalcSheet) {
    const access =
      this.access === "edit" || this.access === "preview"
        ? this.access
        : "view";
    const language = this.locale.toLowerCase().split("-")[0] ?? "";
    const catalogue = CATALOGUES[language];
    return sheet.configure({
      access,
      locale: this.locale || undefined,
      // The editor looks the catalogue up by the locale it was given: both the language and the full tag.
      ...(catalogue
        ? { messages: { [language]: catalogue, [this.locale]: catalogue } }
        : {}),
    });
  }

  async #open() {
    this.#release();
    const generation = this.#generation;
    const workbook = this.workbook;
    const source = this.src ?? (workbook?.length ? "workbook" : null);
    this._status = source ? "loading" : "idle";
    if (!source || !this.isConnected) return;
    let sheet: OpenCalcSheet | undefined;
    try {
      const assets = new URL(this.assetsUrl, location.origin);
      if (
        !this.assetsUrl ||
        assets.origin !== location.origin ||
        assets.search ||
        assets.hash
      )
        throw new Error("OpenCalc assets must be served from this origin.");
      if (!assets.pathname.endsWith("/")) assets.pathname += "/";
      await import(/* @vite-ignore */ new URL("embed.js", assets).href);
      if (generation !== this.#generation) return;
      sheet = document.createElement("opencalc-sheet") as OpenCalcSheet;
      this.#sheet = sheet;
      sheet.setAttribute("assets-url", assets.href);
      this.renderRoot.querySelector("#sheet")!.append(sheet);
      const handle = await sheet.ready;
      if (generation !== this.#generation) return;
      this.#editorHandle = handle ?? undefined;
      await this.#configure(sheet);
      this.#themeSheet(sheet);
      this.#watchMenus(sheet);
      if (this.hiddenCommands.length)
        await sheet.commands({ hidden: this.hiddenCommands });
      let bytes =
        source === "workbook"
          ? writeXlsx(workbook!, this.workbookOptions)
          : source instanceof Blob
            ? await source.arrayBuffer()
            : source;
      if (generation !== this.#generation) return;
      const base = this.name.replace(/\.[^.]+$/, "") || "spreadsheet";
      let name = source === "workbook" ? `${base}.xlsx` : this.name;
      // A CSV OpenCalc would misread (`;` or `|`, Latin-1) opens as text cells, kept exactly as written.
      const rows =
        source === "workbook"
          ? undefined
          : delimitedSheet(
              bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
              name,
            );
      if (rows) {
        bytes = writeXlsx(
          [
            {
              name:
                base
                  .replace(/[\\/?*[\]:]+/g, " ")
                  .slice(0, 31)
                  .trim() || "Sheet1",
              rows,
            },
          ],
          this.workbookOptions,
        );
        name = `${base}.xlsx`;
      }
      await sheet.open(bytes, name);
      if (generation !== this.#generation) return;
      const stop = await sheet.on("cellsChanged", (change) => {
        if (
          generation === this.#generation &&
          this.access === "edit" &&
          change.source !== "api"
        ) {
          const detail = spreadsheetChange(change);
          if (detail) this.#emit("change", detail);
        }
      });
      if (generation !== this.#generation) {
        stop();
        return;
      }
      this.#stop = stop;
      this.#stopSelection = await sheet.on("selectionChanged", (change) => {
        if (generation === this.#generation)
          this.#active = {
            sheet: change.sheet,
            row: change.activeCell.row,
            col: change.activeCell.col,
          };
      });
      if (generation !== this.#generation) return;
      await this.#configure(sheet);
      if (generation !== this.#generation) return;
      this._status = "ready";
    } catch {
      if (generation === this.#generation) {
        this.#release();
        this._status = "error";
      }
    }
  }

  /**
   * The values of every sheet as the editor holds them now (`readXlsx` of its XLSX), or `undefined` while no editor is
   * ready. Throws when the editor cannot save its workbook.
   */
  async readWorkbook(): Promise<XlsxReadSheet[] | undefined> {
    const bytes = await this.workbookBytes();
    return bytes && readXlsx(bytes);
  }

  /**
   * The workbook as the editor holds it now, as XLSX bytes (any access), or `undefined` while no editor is ready; for a
   * host that stores it itself (the `spreadsheet` form control). Throws when the editor cannot save its workbook.
   */
  async workbookBytes(): Promise<Uint8Array | undefined> {
    const sheet = this.#sheet;
    if (!sheet || this._status !== "ready") return undefined;
    const saved = await sheet.save();
    return saved instanceof Uint8Array ? saved : new Uint8Array(saved);
  }

  async save(): Promise<void> {
    const sheet = this.#sheet;
    if (!sheet || this.access !== "edit" || this._status !== "ready") return;
    try {
      const bytes = await sheet.save();
      if (this.#sheet === sheet && this.access === "edit") {
        this.#emit("save", {
          bytes,
          name: `${this.name.replace(/\.[^.]+$/, "") || "spreadsheet"}.xlsx`,
          format: "xlsx",
        });
      }
    } catch {
      if (this.#sheet === sheet) this._status = "error";
    }
  }

  #emit(name: string, detail: unknown) {
    this.dispatchEvent(
      new CustomEvent(`nlc-spreadsheet-${name}`, {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
  }

  #isFullscreen() {
    return (
      (this.getRootNode() as Document | ShadowRoot).fullscreenElement === this
    );
  }

  #fullscreenChanged = () => this.requestUpdate();

  #toggleFullscreen = async () => {
    const doc = this.ownerDocument;
    try {
      if (this.#isFullscreen()) await doc.exitFullscreen();
      else await this.requestFullscreen();
    } catch {
      // An embedding policy can deny fullscreen. The inline grid is still usable.
    }
  };

  override render() {
    const fullscreen = this.#isFullscreen();
    return html`
      ${
        this._status === "ready" &&
        this.access !== "preview" &&
        this.ownerDocument.fullscreenEnabled
          ? html`<nlc-button
              size="xs"
              variant="subtle"
              @click=${this.#toggleFullscreen}
            >
              ${str(fullscreen ? "spreadsheetExitFullscreen" : "spreadsheetFullscreen")}
            </nlc-button>`
          : ""
      }
      <div
        id="sheet"
        part="content"
        class=${this._status === "loading" ? "loading" : ""}
      ></div>
      ${this._status === "loading" ? html`<p role="status">${str("loading")}</p>` : ""}
      ${this._status === "error" ? html`<p role="status">${str("spreadsheetError")}</p>` : ""}
    `;
  }
}

define("nlc-spreadsheet", nlcSpreadsheet);

declare global {
  interface HTMLElementTagNameMap {
    "nlc-spreadsheet": nlcSpreadsheet;
  }
}
