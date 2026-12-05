import { html, nothing, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { SpringList } from "../../core/spring";
import "../button/button";
import "../badge/badge";
import "../scroll-area/scroll-area";
import {
  MODAL_LOOK_EVENT,
  storedModalLook,
  type NlcModalLookChange,
} from "../modal/modal";
import styles from "./page-edits.scss?inline";

export type NlcPageChangeType =
  | "form"
  | "item-draft"
  | "group-draft"
  | "group-add"
  | "group-edit"
  | "group-delete"
  | "item-add"
  | "item-delete";
export type NlcPageEditSaveState = "idle" | "saving" | "saved" | "error";
export interface NlcPageEditDiff {
  fieldLabel: string;
  beforeValue?: string;
  afterValue?: string;
}
export interface NlcPageEdit {
  id: string;
  label: string;
  type: NlcPageChangeType;
  enabled: boolean;
  /** True when the change still needs to be persisted. */
  pending: boolean;
  undoFn?: () => void;
  /** May return a Promise or an Observable-like value with `subscribe`. */
  saveFn?: () => unknown;
  fields?: string[];
  groupLabel?: string;
  fieldDiffs?: NlcPageEditDiff[];
  timestamp?: number;
}

interface GroupedEdits {
  label: string;
  items: NlcPageEdit[];
}

/**
 * Page edits panel for pending and recently committed changes.
 *
 * Set `.changes` to an array of `NlcPageEdit` objects. Save callbacks can return
 * Promises or Observable-like values; without callbacks, the component emits
 * `nlc-page-edits-save` so the host can persist the changes. Discard, undo and
 * dismiss are also reported as composed events.
 *
 * Attributes: `heading`, `description`, `auto-track-label`, `save-label`,
 * `discard-label`, `dismiss-label`, `close-label`, `undo-label`, `empty-label`, `saving-label`, `saved-label`,
 * `done-label`, `failed-label`, `collapsed` (default false), `max-height`,
 * `closable` (a close button in the header: `nlc-page-edits-close`, for a host
 * that shows the panel as a popup), `tone="inverse"` (the inverse colors of the
 * theme, text color as background, like a command bar), `appearance="cards"`
 * (for a host column that has its own title: no frame and no header while idle,
 * each group a card with its undo / save commands in the card's footer, no
 * height limit; a status line shows the saving, saved and failed states),
 * `page-style` (`paper` | `material`, reflected; the look of the cards, see below).
 *
 * **Page style** (`appearance="cards"`): `paper` or `material` change only the look of the cards, never their size or
 * position (same box, padding and 1px border in both). `paper`: each card is a light post-it (pale warm tint
 * `--nlc-postit-bg` / `--nlc-postit-border`, almost square corners, a faint shadow; no sheet under it, nothing turned),
 * the count badge outlined and uppercase, dashed dividers; `material`: rounded cards with a light elevation, the count badge a tonal pill, solid dividers. By
 * default it follows the user's global page style, like `nlc-modal` (`localStorage` `nlc-modal-look`, the window event
 * `MODAL_LOOK_EVENT`: `metro` is `material`); the attribute sets it until the next change of that choice.
 *
 * When every change of a save is saved the panel closes by itself (after a
 * moment, `nlc-page-edits-dismiss`). When some fail it stays open: the header
 * counts them and each failed change shows the error of its save (the message
 * of the rejected Promise or of the Observable error).
 *
 * Methods: `save()` and `discard()` do what the buttons do.
 *
 * @fires nlc-page-edits-save - Save requested; detail `{ changes }`
 * @fires nlc-page-edits-saved - A save of every pending change finished; detail `{ saved, failed }` (counts; the failed
 *   ones show their error next to them)
 * @fires nlc-page-edits-discard - Discard requested
 * @fires nlc-page-edits-undo - Undo requested; detail `{ change }`
 * @fires nlc-page-edits-dismiss - Dismiss requested (also after a save where every change was saved)
 * @fires nlc-page-edits-close - The header close button was pressed (`closable`); the changes stay
 * @csspart panel / header / list / group / item / diff / field (the label of the field of a diff row) / footer
 * @cssprop --nlc-page-edits-width / --nlc-page-edits-max-height
 * @cssprop --nlc-page-edits-inverse-bg / --nlc-page-edits-inverse-color - Colors of `tone="inverse"` (default the
 *   theme text and background colors)
 */
export class nlcPageEdits extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    changes: { attribute: false },
    heading: {},
    description: {},
    autoTrackLabel: { attribute: "auto-track-label" },
    saveLabel: { attribute: "save-label" },
    discardLabel: { attribute: "discard-label" },
    dismissLabel: { attribute: "dismiss-label" },
    closeLabel: { attribute: "close-label" },
    undoLabel: { attribute: "undo-label" },
    emptyLabel: { attribute: "empty-label" },
    collapsed: { type: Boolean, reflect: true },
    maxHeight: { attribute: "max-height" },
    hideActions: { type: Boolean, attribute: "hide-actions" },
    savingLabel: { attribute: "saving-label" },
    savedLabel: { attribute: "saved-label" },
    doneLabel: { attribute: "done-label" },
    failedLabel: { attribute: "failed-label" },
    closable: { type: Boolean, reflect: true },
    tone: { reflect: true },
    appearance: { reflect: true },
    pageStyle: { attribute: "page-style", reflect: true },
  };

  declare changes: NlcPageEdit[];
  declare heading: string;
  declare description: string;
  declare autoTrackLabel: string;
  declare saveLabel: string;
  declare discardLabel: string;
  declare dismissLabel: string;
  declare closeLabel: string;
  declare undoLabel: string;
  declare emptyLabel: string;
  declare collapsed: boolean;
  declare maxHeight: string;
  /** Leaves out the save/discard buttons of the footer while changes are pending: the host shows them elsewhere. */
  declare hideActions: boolean;
  declare savingLabel: string;
  declare savedLabel: string;
  /** A change saved (its row). */
  declare doneLabel: string;
  /** A change whose save failed; also the header count of the failed ones. */
  declare failedLabel: string;
  declare closable: boolean;
  declare tone: "default" | "inverse";
  /** `panel` (default): a framed panel with its header; `cards`: frameless, one card per group (a host column). */
  declare appearance: "panel" | "cards";
  /** The look of the cards: `paper` (default, or the user's page style) or `material`; sizes never change. */
  declare pageStyle: "paper" | "material";

  /** Saves the pending changes, as the save button does (nothing without pending changes). */
  save() {
    if (this.#hasPendingChanges()) this.#save();
  }

  /** Discards the pending changes, as the discard button does (nothing without pending changes). */
  discard() {
    if (this.#hasPendingChanges()) this.#discard();
  }

  #undone = new Map<string, NlcPageEdit>();
  #savingSnapshot: NlcPageEdit[] = [];
  #rowStates = new Map<string, NlcPageEditSaveState>();
  /** The error message of each change whose last save failed. */
  #rowErrors = new Map<string, string>();
  #failedCount = 0;
  #isSaving = false;
  #savedCount = 0;
  #totalToSave = 0;
  #allDone = false;
  #closeTimer = 0;

  constructor() {
    super();
    this.changes = [];
    this.heading = "Pending edits";
    this.description = "Changes made on this page";
    this.autoTrackLabel = "Auto-track";
    this.saveLabel = "Save changes";
    this.discardLabel = "Discard all";
    this.dismissLabel = "Dismiss";
    this.closeLabel = "Close";
    this.undoLabel = "Undo";
    this.emptyLabel = "No changes to show";
    this.collapsed = false;
    this.maxHeight = "580px";
    this.savingLabel = "Saving";
    this.savedLabel = "All changes saved";
    this.doneLabel = "Saved";
    this.failedLabel = "Not saved";
    this.closable = false;
    this.tone = "default";
    this.appearance = "panel";
    this.pageStyle = storedModalLook() === "metro" ? "material" : "paper";
  }

  /** The user's page style changed (Paper / Material): the cards follow it. */
  #onLook = (e: Event) => {
    this.pageStyle =
      (e as CustomEvent<NlcModalLookChange>).detail.look === "metro"
        ? "material"
        : "paper";
  };

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener(MODAL_LOOK_EVENT, this.#onLook);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener(MODAL_LOOK_EVENT, this.#onLook);
    window.clearTimeout(this.#closeTimer);
  }

  /** Changes that arrive while the panel is shown enter with the spring of the toasts; the others slide down. */
  #motion = new SpringList(() => this.renderRoot, "article.item[data-key]", {
    from: "top",
    distance: 18,
  });
  /** Ids drawn at the last render (`undefined` before the first: nothing springs at load). */
  #drawn: Set<string> | undefined;
  #fresh: string[] = [];

  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    super.willUpdate?.(changed);
    if (!changed.has("changes")) return;
    const ids = this.changes.map((change) => change.id);
    this.#fresh = this.#drawn ? ids.filter((id) => !this.#drawn!.has(id)) : [];
    this.#drawn = new Set(ids);
    if (this.#fresh.length) this.#motion.before();
  }

  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated?.(changed);
    if (!this.#fresh.length) return;
    this.#motion.after(this.#fresh);
    this.#fresh = [];
  }

  #displayChanges() {
    if (this.#isSaving || this.#allDone) {
      // A run on some of the changes (a row, a group) leaves the others in the list.
      const ids = new Set(this.#savingSnapshot.map((change) => change.id));
      return [
        ...this.#savingSnapshot,
        ...this.changes.filter(
          (change) => change.pending && !ids.has(change.id),
        ),
      ];
    }
    const liveIds = new Set(this.changes.map((change) => change.id));
    for (const id of liveIds) this.#undone.delete(id);
    return [...this.changes, ...this.#undone.values()];
  }

  #groupChanges(changes: NlcPageEdit[]): GroupedEdits[] {
    const groups = new Map<string, NlcPageEdit[]>();
    for (const change of changes) {
      const label = change.groupLabel || "Other";
      const items = groups.get(label) ?? [];
      items.push(change);
      groups.set(label, items);
    }
    return Array.from(groups, ([label, items]) => ({ label, items }));
  }

  #hasPendingChanges() {
    return this.changes.some((change) => change.pending);
  }

  #rowState(id: string): NlcPageEditSaveState {
    return this.#rowStates.get(id) ?? "idle";
  }

  #undo(change: NlcPageEdit) {
    if (!change.undoFn) return;
    this.#undone.set(change.id, { ...change, enabled: false });
    this.changes = this.changes.filter((item) => item.id !== change.id);
    change.undoFn();
    this.emit("nlc-page-edits-undo", { change });
    this.requestUpdate();
  }

  #undoGroup(group: GroupedEdits) {
    for (const change of group.items.filter(
      (item) => item.pending && item.undoFn,
    ))
      this.#undo(change);
  }

  #discard() {
    this.#undone.clear();
    this.emit("nlc-page-edits-discard");
    this.requestUpdate();
  }

  #dismiss() {
    this.#reset();
    this.changes = [];
    this.emit("nlc-page-edits-dismiss");
  }

  #reset() {
    window.clearTimeout(this.#closeTimer);
    this.#allDone = false;
    this.#isSaving = false;
    this.#savedCount = 0;
    this.#totalToSave = 0;
    this.#rowStates.clear();
    this.#rowErrors.clear();
    this.#failedCount = 0;
    this.#savingSnapshot = [];
    this.#undone.clear();
    this.requestUpdate();
  }

  #close() {
    this.#reset();
    this.changes = [];
    this.emit("nlc-page-edits-dismiss");
  }

  /** Saves one change or the pending changes of a group, leaving the others pending. */
  #saveSome(subset: NlcPageEdit[]) {
    this.#save(subset.filter((change) => change.pending && change.saveFn));
  }

  #save(subset?: NlcPageEdit[]) {
    if (this.#isSaving) return;
    const changes =
      subset ??
      this.changes.filter((change) => change.pending && change.saveFn);
    const partial = !!subset;
    if (!changes.length) {
      if (!partial) this.emit("nlc-page-edits-save", { changes: this.changes });
      return;
    }

    this.#savingSnapshot = [...changes];
    this.#totalToSave = changes.length;
    this.#savedCount = 0;
    this.#isSaving = true;
    this.#allDone = false;
    this.#undone.clear();
    this.#rowStates = new Map(changes.map((change) => [change.id, "saving"]));
    this.#rowErrors.clear();
    this.#failedCount = 0;
    this.requestUpdate();

    let completed = 0;
    let errors = 0;
    const complete = (
      change: NlcPageEdit,
      failed: boolean,
      reason?: unknown,
    ) => {
      if (this.isConnected === false) return;
      this.#rowStates.set(change.id, failed ? "error" : "saved");
      if (failed) this.#rowErrors.set(change.id, errorMessage(reason));
      this.#savedCount = ++completed;
      if (failed) this.#failedCount = ++errors;
      if (completed === changes.length) {
        this.#isSaving = false;
        if (!partial)
          this.emit("nlc-page-edits-saved", {
            saved: completed - errors,
            failed: errors,
          });
        const ids = new Set(changes.map((item) => item.id));
        const othersPending = this.changes.some(
          (item) => item.pending && !ids.has(item.id),
        );
        if (!errors && partial && othersPending) {
          // The saved ones leave the list after a moment; the others stay pending.
          this.#closeTimer = window.setTimeout(() => {
            this.emit("nlc-page-edits-remove", { ids: [...ids] });
            this.#savingSnapshot = [];
            this.#rowStates.clear();
            this.#savedCount = 0;
            this.#totalToSave = 0;
            this.requestUpdate();
          }, 900);
        } else if (!errors) {
          // Everything saved: the ticks show for a moment, then the panel closes.
          this.#allDone = true;
          this.changes = this.changes.filter((item) => item.pending === false);
          this.#closeTimer = window.setTimeout(() => this.#close(), 800);
        }
      }
      this.requestUpdate();
    };

    for (const change of changes) {
      try {
        const result = change.saveFn!() as {
          then?: (
            resolve: () => void,
            reject: (reason?: unknown) => void,
          ) => unknown;
          subscribe?: (observer: {
            next?: () => void;
            error?: (reason?: unknown) => void;
          }) => unknown;
        } | null;
        if (result && typeof result.subscribe === "function") {
          let settled = false;
          result.subscribe({
            next: () => {
              if (settled) return;
              settled = true;
              complete(change, false);
            },
            error: (reason?: unknown) => {
              if (settled) return;
              settled = true;
              complete(change, true, reason);
            },
          });
        } else if (result && typeof result.then === "function") {
          result.then(
            () => complete(change, false),
            (reason?: unknown) => complete(change, true, reason),
          );
        } else {
          complete(change, false);
        }
      } catch (error) {
        complete(change, true, error);
      }
    }
  }

  /**
   * The cells of a change in the grid of its row: the label of the field or attribute (left, once per row), what it
   * was (red, right-aligned) and what it became (green, left-aligned).
   */
  #diffRows(
    change: NlcPageEdit,
  ): Array<{ field: string; before: string; after: string }> {
    if (change.fieldDiffs?.length) {
      return change.fieldDiffs.map((diff) => {
        if (change.type === "item-add" || change.type === "group-add")
          return {
            field: diff.fieldLabel,
            before: "",
            after: `+ ${diff.afterValue || change.label}`,
          };
        if (change.type === "item-delete" || change.type === "group-delete")
          return {
            field: diff.fieldLabel,
            before: `− ${diff.beforeValue || change.label}`,
            after: "",
          };
        return {
          field: diff.fieldLabel,
          before: String(diff.beforeValue ?? ""),
          after: String(diff.afterValue ?? ""),
        };
      });
    }
    return change.fields?.length
      ? [{ field: "", before: "", after: change.fields.join(", ") }]
      : [];
  }

  /** `alone`: the only change of a card, whose footer already has its undo / save commands (no row icons). */
  #renderItem(change: NlcPageEdit, alone = false) {
    const undone = this.#undone.has(change.id);
    const state = this.#rowState(change.id);
    const rows = this.#diffRows(change);
    const error =
      state === "error" ? this.#rowErrors.get(change.id) : undefined;
    const actions =
      state === "saving"
        ? html`<span
            class="spinner"
            role="status"
            aria-label=${this.savingLabel}
          ></span>`
        : state === "saved"
          ? html`<span
              class="state-icon success"
              role="img"
              aria-label=${this.doneLabel}
              >✓</span
            >`
          : state === "error"
            ? html`<span
                class="state-icon danger"
                role="img"
                aria-label=${this.failedLabel}
                >!</span
              >`
            : undone
              ? nothing
              : alone
                ? nothing
                : this.#renderRowActions(
                    [change],
                    () => this.#undo(change),
                    () => this.#saveSome([change]),
                  );
    return html`<article
      class="item"
      part="item"
      data-key=${change.id}
      ?data-undone=${undone}
      data-state=${state}
    >
      <div class="item-label">${change.label}</div>
      <div class="item-grid" part="diff">
        <div
          class="item-actions"
          style=${`grid-row: span ${Math.max(1, rows.length)}`}
        >
          ${actions}
        </div>
        ${rows.map(
          (row) =>
            html`<span class="field" part="field" title=${row.field}
                >${row.field}</span
              ><span class="before ${row.before ? "removed" : ""}"
                >${row.before}</span
              ><span class="after ${row.after ? "added" : ""}"
                >${row.after}</span
              >`,
        )}
      </div>
      ${state === "saving" ? html`<div class="progress" aria-hidden="true"></div>` : nothing}
      ${
        state === "error"
          ? html`<p class="item-error" part="error" role="alert">
              <strong>${this.failedLabel}</strong
              >${error ? html`: ${error}` : nothing}
            </p>`
          : nothing
      }
    </article>`;
  }

  /** Revert and save buttons of one change or of a group (only for changes still pending). */
  #renderRowActions(
    items: NlcPageEdit[],
    undo: () => void,
    save: () => void,
    labelled = false,
  ) {
    const pending = items.filter((item) => item.pending);
    if (!pending.length || this.#isSaving) return nothing;
    if (labelled)
      return html`<span class="row-actions">
        ${
          pending.some((item) => item.undoFn)
            ? html`<nlc-button
                variant="subtle"
                color="danger"
                size="xs"
                @click=${undo}
                ><span slot="left-section" aria-hidden="true">↶</span
                >${this.undoLabel}</nlc-button
              >`
            : nothing
        }
        ${
          pending.some((item) => item.saveFn)
            ? html`<nlc-button variant="light" size="xs" @click=${save}
                >${
                  // The label without the hotkey hint of the global button ("Save (Alt+S)"): it saves this card only.
                  this.saveLabel.replace(/\s*\([^)]*\)\s*$/, "")
                }</nlc-button
              >`
            : nothing
        }
      </span>`;
    return html`<span class="row-actions">
      ${
        pending.some((item) => item.undoFn)
          ? html`<nlc-button
              variant="subtle"
              size="xs"
              aria-label=${this.undoLabel}
              title=${this.undoLabel}
              @click=${undo}
              ><span aria-hidden="true">↶</span></nlc-button
            >`
          : nothing
      }
      ${
        pending.some((item) => item.saveFn)
          ? html`<nlc-button
              variant="subtle"
              size="xs"
              aria-label=${this.saveLabel}
              title=${this.saveLabel}
              @click=${save}
              ><svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 3h11l3 3v15H5z" />
                <path d="M8 3v6h8V3M8 21v-7h8v7" /></svg
            ></nlc-button>`
          : nothing
      }
    </span>`;
  }

  #headingText() {
    if (this.#allDone) return this.savedLabel;
    if (this.#isSaving)
      return `${this.savingLabel} (${this.#savedCount}/${this.#totalToSave})`;
    if (this.#failedCount)
      return `${this.failedLabel}: ${this.#failedCount}/${this.#totalToSave}`;
    return this.heading;
  }

  /** `appearance="cards"`: a status line (not while idle), one card per group, the commands at the bottom. */
  #renderCards(groups: GroupedEdits[], state: string, pending: boolean) {
    return html`<section class="cards" part="panel" data-state=${state}>
      ${
        state === "idle"
          ? nothing
          : html`<p class="status" part="header" aria-live="polite">
              <span class="heading-icon" aria-hidden="true"
                >${state === "saving" ? html`<span class="spinner"></span>` : state === "saved" ? "✓" : "!"}</span
              >${this.#headingText()}
            </p>`
      }
      ${groups.map(
        (group) =>
          html`<section class="group card" part="group">
            <h3>
              <span class="group-name">${group.label}</span
              ><span class="group-count">${group.items.length}</span>
            </h3>
            <div class="group-items">
              ${group.items.map((change) => this.#renderItem(change, group.items.length === 1))}
            </div>
            ${
              group.items.some((item) => item.pending) && !this.#isSaving
                ? html`<div class="card-foot">
                    ${this.#renderRowActions(
                      group.items,
                      () => this.#undoGroup(group),
                      () => this.#saveSome(group.items),
                      true,
                    )}
                  </div>`
                : nothing
            }
          </section>`,
      )}
      ${
        state === "saving" || state === "saved" || (this.hideActions && pending)
          ? nothing
          : html`<footer class="footer" part="footer">
              ${
                pending
                  ? html`<nlc-button
                        size="sm"
                        color="danger"
                        variant="outline"
                        @click=${this.#discard}
                        >${this.discardLabel}</nlc-button
                      >
                      <nlc-button size="sm" @click=${() => this.#save()}
                        >${this.saveLabel}</nlc-button
                      >`
                  : html`<nlc-button
                      size="sm"
                      variant="outline"
                      @click=${this.#dismiss}
                      >${this.dismissLabel}</nlc-button
                    >`
              }
            </footer>`
      }
    </section>`;
  }

  override render() {
    const displayed = this.#displayChanges();
    if (!displayed.length && !this.#allDone) return nothing;
    const groups = this.#groupChanges(displayed);
    const state = this.#allDone
      ? "saved"
      : this.#isSaving
        ? "saving"
        : this.#failedCount
          ? "error"
          : "idle";
    const pending = this.#hasPendingChanges();
    if (this.appearance === "cards")
      return this.#renderCards(groups, state, pending);
    return html`<section class="panel" part="panel" data-state=${state}>
      <header class="header" part="header">
        <span class="heading-icon" aria-hidden="true"
          >${
            state === "saving"
              ? html`<span class="spinner"></span>`
              : state === "saved"
                ? "✓"
                : state === "error"
                  ? "!"
                  : "↶"
          }</span
        >
        <h2 aria-live="polite">${this.#headingText()}</h2>
        ${
          state === "idle"
            ? html`<span class="count" title=${String(displayed.length)}
                >${displayed.length}</span
              >`
            : nothing
        }
        <p class="description">${this.description}</p>
        ${
          this.closable
            ? html`<button
                type="button"
                class="close"
                part="close"
                aria-label=${this.closeLabel}
                title=${this.closeLabel}
                @click=${() => this.emit("nlc-page-edits-close")}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>`
            : nothing
        }
      </header>
      ${
        this.collapsed
          ? nothing
          : html`<nlc-scroll-area
              class="list"
              part="list"
              style=${`--nlc-page-edits-max-height:${this.maxHeight}`}
            >
              ${
                groups.length
                  ? groups.map(
                      (group) =>
                        html`<section class="group" part="group">
                          <h3>
                            <span class="group-name">${group.label}</span
                            ><span class="group-count"
                              >${group.items.length}</span
                            >
                            ${this.#renderRowActions(
                              group.items,
                              () => this.#undoGroup(group),
                              () => this.#saveSome(group.items),
                            )}
                          </h3>
                          <div class="group-items">
                            ${group.items.map((change) => this.#renderItem(change))}
                          </div>
                        </section>`,
                    )
                  : html`<p class="empty">${this.emptyLabel}</p>`
              }
            </nlc-scroll-area>`
      }
      ${
        state === "saving" || state === "saved" || (this.hideActions && pending)
          ? nothing
          : html`<footer class="footer" part="footer">
              ${
                pending
                  ? html`<nlc-button
                        size="sm"
                        color="danger"
                        variant="outline"
                        @click=${this.#discard}
                        >${this.discardLabel}</nlc-button
                      >
                      <nlc-button size="sm" @click=${() => this.#save()}
                        >${this.saveLabel}</nlc-button
                      >`
                  : html`<nlc-button
                      size="sm"
                      variant="outline"
                      @click=${this.#dismiss}
                      >${this.dismissLabel}</nlc-button
                    >`
              }
            </footer>`
      }
    </section>`;
  }
}

/** The message of a failed save: an Error, a string, or an object with `message` (an HTTP error of the services). */
function errorMessage(reason: unknown): string {
  if (typeof reason === "string") return reason;
  if (reason && typeof reason === "object") {
    const value = reason as {
      message?: unknown;
      error?: { message?: unknown };
    };
    if (typeof value.message === "string" && value.message)
      return value.message;
    if (typeof value.error?.message === "string") return value.error.message;
  }
  return "";
}

define("nlc-page-edits", nlcPageEdits);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-page-edits": nlcPageEdits;
  }
}
