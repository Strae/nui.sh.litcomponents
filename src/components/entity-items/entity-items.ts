import { html, nothing, svg, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import type {
  DataTableAction,
  DataTableColumn,
  DataTableFilter,
} from "../data-table/data-table";
import "../button/button";
import "../checkbox/checkbox";
import "../data-table/data-table";
import "../icon-button/icon-button";
import "../number-input/number-input";
import "../text-input/text-input";
import "../title/title";
import { str } from "../../core/strings";
import styles from "./entity-items.scss?inline";

export interface NlcEntityItemsRow extends Record<string, unknown> {
  id: string;
  /** Keys of the fields with a change waiting to be saved: their editors are marked. */
  __changed?: string[];
}

/**
 * The summary panel and the live totals: `totalKey` is the field of the row total (kept in step with the edits by
 * `lineTotal`), `taxRateKey` the field of its VAT rate (percent), `currency` the ISO code of the amounts.
 */
export interface NlcEntityItemsSummary {
  totalKey: string;
  taxRateKey?: string;
  currency?: string;
}

/** Heading of a group of rows (`groupDetails`): its name and a few detail lines under it. */
export interface NlcEntityItemsGroupDetails {
  label?: string;
  lines?: string[];
}

/** A data-table column; `editable` shows an editor in its cells while `canEdit` (text, or number for number/currency columns). */
export type NlcEntityItemsColumn = DataTableColumn<NlcEntityItemsRow> & {
  editable?: boolean;
  /**
   * With `editable`: a field in the column header, under the label, that sets the value on every row at once (an
   * `item-change` per row whose editor is enabled); it empties itself after the change.
   */
  bulk?: boolean;
};

const TRASH = svg`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>`;
const PLUS = svg`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
const PLUS_CIRCLE = svg`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>`;
const TUNE = svg`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>`;
const PENCIL = svg`<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`;

/**
 * Data-table editor surface; persistence stays with the host that handles its events.
 * Properties: `heading`, `rows`, `columns`, `filters`, `groupBy`, `mode`, `addLabel`,
 * `emptyLabel`, `loading`, `error`, `stateKey`, `canEdit`, `canDelete`, `canReorder`, `pageSize`, and for rows in groups:
 * `groupAdd` (an add link in every group heading), `canMove` ("move to group" actions), `pencil`
 * (`false` hides the edit button), `selectionKey` (a leading checkbox column bound to that boolean of the row; a row
 * with `false` is left out: struck through, its editors disabled, not in the subtotals), `lineTotal` (live total of a
 * row, property) and `summary` (`NlcEntityItemsSummary`: panel with the subtotal of every group, taxable, VAT and total).
 * @slot add-label - Replaces the add button text
 * @slot actions - Data-table toolbar actions
 * Also: `canAddGroup` (the header button reads "Add group" and fires `items-add-group`; with a `groupBy` the header counts
 * "N groups, M items"), `groupSubtotals` (a subtotal row at the end of every group), `actionsPlacement` (`left`: pencil and
 * delete icons before the cells; `right`: both in the row menu), `selectable` (row selection in compact mode), and `bulkActions`.
 * `groupDetails` (property, `(group) => { label?, lines? }`) gives a group heading and its total row their own name (default the group value)
 * and a few detail lines under it (e.g. an address, a delivery time).
 * @fires items-add-group - Add group button activated
 * @fires item-add - Add button activated; `{ group }` (the group value) from the link of a group heading
 * @fires item-move - `{ row, group, before }` when a row is moved with the actions menu
 * @fires item-select - `{ row, selected }` the checkbox of a row (with `selectionKey`)
 * @fires item-edit - `{ row }` the pencil of the row: full edit (the host opens its form)
 * @fires item-change - `{ row, field, value }` an inline editor of an `editable` column changed (a number for number/currency
 *   columns, else text; `null` when emptied); the header field of a `bulk` column fires one per row it sets
 * @fires item-delete - `{ row }` delete action
 * @fires items-reorder - `{ rows }` after a move action
 * @fires bulk-action - Forwards the data-table bulk action
 * @csspart root / header / count / add / table / row-actions / edit / delete / bulk-editor
 * @csspart group-title / group-name / group-count / group-details / group-line - The heading of a group (`groupBy`)
 */
export class nlcEntityItems extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    heading: {},
    rows: { attribute: false },
    columns: { attribute: false },
    filters: { attribute: false },
    groupBy: { attribute: "group-by" },
    mode: { reflect: true },
    addLabel: { attribute: "add-label" },
    emptyLabel: { attribute: "empty-label" },
    loading: { type: Boolean, reflect: true },
    error: {},
    stateKey: { attribute: "state-key" },
    canEdit: { type: Boolean, attribute: "can-edit" },
    canDelete: { type: Boolean, attribute: "can-delete" },
    canReorder: { type: Boolean, attribute: "can-reorder" },
    pageSize: { type: Number, attribute: "page-size" },
    groupAdd: { type: Boolean, attribute: "group-add" },
    addHidden: { type: Boolean, attribute: "add-hidden" },
    canMove: { type: Boolean, attribute: "can-move" },
    pencil: { converter: (v: string | null) => v !== "false" },
    selectionKey: { attribute: "selection-key" },
    lineTotal: { attribute: false },
    summary: { attribute: false },
    canAddGroup: { type: Boolean, attribute: "can-add-group" },
    groupSubtotals: { type: Boolean, attribute: "group-subtotals" },
    actionsPlacement: { attribute: "actions-placement", reflect: true },
    summaryLayout: { attribute: "summary-layout", reflect: true },
    rowDeletable: { attribute: false },
    rowEditable: { attribute: false },
    emptyGroups: { attribute: false },
    headerHidden: { type: Boolean, attribute: "header-hidden" },
    canEditGroup: { type: Boolean, attribute: "can-edit-group" },
    groupDetails: { attribute: false },
    selectable: { type: Boolean },
    bulkActions: { attribute: false },
    _options: { state: true },
  };

  declare heading: string;
  declare rows: NlcEntityItemsRow[];
  declare columns: NlcEntityItemsColumn[];
  declare filters: DataTableFilter[];
  declare groupBy: string | undefined;
  declare mode: "compact" | "full";
  declare addLabel: string;
  declare emptyLabel: string;
  declare loading: boolean;
  declare error: string;
  declare stateKey: string;
  declare canEdit: boolean;
  declare canDelete: boolean;
  declare canReorder: boolean;
  declare pageSize: number;
  declare groupAdd: boolean;
  /** Leaves out the header add button (read-only rows). */
  declare addHidden: boolean;
  declare canMove: boolean;
  declare pencil: boolean;
  declare selectionKey: string | undefined;
  declare lineTotal: ((row: NlcEntityItemsRow) => number) | undefined;
  declare summary: NlcEntityItemsSummary | undefined;
  declare canAddGroup: boolean;
  declare groupSubtotals: boolean;
  declare actionsPlacement: "left" | "right";
  /** `panel` (default): the summary under the table, with the groups; `bar`: one sticky bar with taxable, VAT and total. */
  declare summaryLayout: "panel" | "bar";
  /** Rows that can be deleted (default: all when `canDelete`). */
  declare rowDeletable: ((row: NlcEntityItemsRow) => boolean) | undefined;
  /** Rows that can be edited (default: all when `canEdit`); the pencil and the inline editors of the others are left out. */
  /** Groups shown without rows (a new group has none yet). */
  declare emptyGroups: string[] | undefined;
  /** Leaves out the toolbar over the table (heading, add button, counts, options): the host provides its own. */
  declare headerHidden: boolean;
  /** Shows the pencil of a group heading (`group-edit`). */
  declare canEditGroup: boolean;
  /** Name and detail lines of a group heading, by group value (default: the value, no lines). */
  declare groupDetails:
    ((group: string) => NlcEntityItemsGroupDetails | undefined) | undefined;
  declare selectable: boolean;
  declare bulkActions: DataTableAction[];
  /** The data-table options (search, filters, grouping, columns, density) are shown. */
  declare _options: boolean;
  declare rowEditable: ((row: NlcEntityItemsRow) => boolean) | undefined;

  constructor() {
    super();
    this.heading = "";
    this.rows = [];
    this.columns = [];
    this.filters = [];
    this.mode = "compact";
    this.addLabel = "";
    this.emptyLabel = "";
    this.loading = false;
    this.error = "";
    this.stateKey = "";
    this.canEdit = true;
    this.canDelete = false;
    this.canReorder = false;
    this.pageSize = 20;
    this.groupAdd = false;
    this.addHidden = false;
    this.canMove = false;
    this.pencil = true;
    this.summaryLayout = "panel";
    this.canAddGroup = false;
    this.groupSubtotals = false;
    this.actionsPlacement = "left";
    this.canEditGroup = false;
    this.selectable = false;
    this.bulkActions = [];
    this._options = false;
  }

  /** The rows with their total kept in step with the edits (`lineTotal`), so aggregates and summary follow. */
  get #rows(): NlcEntityItemsRow[] {
    const key = this.summary?.totalKey;
    const compute = this.lineTotal;
    if (!key || !compute) return this.rows;
    return this.rows.map((row) => ({ ...row, [key]: compute(row) }));
  }

  /** A row left out through its selection checkbox. */
  /** A row value by key, also through a dotted path (`invoice_item_group.name`). */
  #get(row: NlcEntityItemsRow, key: string): unknown {
    if (key in row) return row[key];
    return key
      .split(".")
      .reduce<unknown>(
        (value, part) =>
          value && typeof value === "object"
            ? (value as Record<string, unknown>)[part]
            : undefined,
        row,
      );
  }

  get #iconsLeft() {
    return this.actionsPlacement === "left";
  }

  /** Pencil and delete as icons before the cells (`actionsPlacement="left"`), each only when the user may use it. */
  #leadingActions(): DataTableColumn<NlcEntityItemsRow>[] {
    const edit = this.canEdit && this.pencil;
    if (!this.#iconsLeft || (!edit && !this.canDelete)) return [];
    return [
      {
        key: "__actions",
        label: "",
        sortable: false,
        hideable: false,
        groupable: false,
        // drawn in the table's shadow root, where the styles of this element do not reach: the layout is inline
        render: (_value: unknown, row: NlcEntityItemsRow) =>
          html`<span
            part="row-actions"
            style="display:inline-flex;align-items:center;gap:0.25rem;white-space:nowrap"
          >
            ${
              edit && (this.rowEditable?.(row) ?? true)
                ? html`<nlc-icon-button
                    part="edit"
                    size="xs"
                    aria-label=${str("entityItemsEdit")}
                    title=${str("entityItemsEdit")}
                    @click=${() => this.emit("item-edit", { row })}
                    >${PENCIL}</nlc-icon-button
                  >`
                : nothing
            }
            ${
              this.canDelete && (this.rowDeletable?.(row) ?? true)
                ? html`<nlc-icon-button
                    part="delete"
                    size="xs"
                    color="danger"
                    aria-label=${str("entityItemsDelete")}
                    title=${str("entityItemsDelete")}
                    @click=${() => this.emit("item-delete", { row })}
                    >${TRASH}</nlc-icon-button
                  >`
                : nothing
            }
          </span>`,
      },
    ];
  }

  /** "N groups, M items" of the header (the rows are in groups when `groupBy` is set). */
  #counts(): string {
    const plural = (
      n: number,
      one: Parameters<typeof str>[0],
      many: Parameters<typeof str>[0],
    ) => str(n === 1 ? one : many).replace("{n}", String(n));
    const groups = new Set(
      [...this.#groups(), ...(this.emptyGroups ?? [])].filter(
        (group) => group !== "",
      ),
    ).size;
    return `${plural(groups, "entityItemsGroupOne", "entityItemsGroupMany")}, ${plural(this.rows.length, "entityItemsItemOne", "entityItemsItemMany")}`;
  }

  #excluded = (row: NlcEntityItemsRow) =>
    !!this.selectionKey && row[this.selectionKey] === false;

  /** Distinct group values in order of appearance (empty ones as `""`). */
  #groups(): string[] {
    const key = this.groupBy;
    if (!key) return [];
    return [
      ...new Set(this.#rows.map((row) => String(this.#get(row, key) ?? ""))),
    ];
  }

  #rowActions = (row: NlcEntityItemsRow): DataTableAction[] => {
    const siblings = this.groupBy
      ? this.rows.filter(
          (item) =>
            String(this.#get(item, this.groupBy!) ?? "") ===
            String(this.#get(row, this.groupBy!) ?? ""),
        )
      : this.rows;
    const index = siblings.findIndex((item) => item.id === row.id);
    const editable =
      this.canEdit && this.pencil && (this.rowEditable?.(row) ?? true);
    const deletable = this.canDelete && (this.rowDeletable?.(row) ?? true);
    const currentGroup = String(this.#get(row, this.groupBy ?? "") ?? "");
    const hasMoveActions =
      this.canReorder ||
      (this.canMove &&
        !!this.groupBy &&
        [
          ...new Set([
            ...this.#groups(),
            ...(this.emptyGroups ?? []).filter(Boolean),
          ]),
        ].some((group) => group !== currentGroup));
    return [
      ...(!this.#iconsLeft && editable
        ? [{ key: "edit", label: str("entityItemsEdit") }]
        : []),
      ...(!this.#iconsLeft && deletable
        ? [{ key: "delete", label: str("entityItemsDelete"), color: "danger" }]
        : []),
      ...(!this.#iconsLeft && (editable || deletable) && hasMoveActions
        ? [{ key: "actions-divider", label: "", separator: true }]
        : []),
      ...(this.canReorder
        ? [
            {
              key: "move-up",
              label: str("entityItemsMoveUp"),
              disabled: index <= 0,
            },
            {
              key: "move-down",
              label: str("entityItemsMoveDown"),
              disabled: index < 0 || index >= siblings.length - 1,
            },
          ]
        : []),
      ...(this.canMove && this.groupBy
        ? // the empty groups too: a group just created has no row yet, and is where rows go
          [
            ...new Set([
              ...this.#groups(),
              ...(this.emptyGroups ?? []).filter(Boolean),
            ]),
          ]
            .filter(
              (group) => group !== String(this.#get(row, this.groupBy!) ?? ""),
            )
            .map((group) => ({
              key: `move:${group}`,
              label: str("entityItemsMoveTo").replace(
                "{group}",
                group || str("entityItemsNoGroup"),
              ),
            }))
        : []),
    ];
  };

  #rowAction(
    event: CustomEvent<{ action: DataTableAction; row: NlcEntityItemsRow }>,
  ) {
    const { action, row } = event.detail;
    if (action.key === "edit") {
      this.emit("item-edit", { row });
      return;
    }
    if (action.key === "move-up" || action.key === "move-down") {
      const rows = [...this.rows];
      const siblings = this.groupBy
        ? rows.filter(
            (item) =>
              String(this.#get(item, this.groupBy!) ?? "") ===
              String(this.#get(row, this.groupBy!) ?? ""),
          )
        : rows;
      const index = siblings.findIndex((item) => item.id === row.id);
      const target = siblings[index + (action.key === "move-up" ? -1 : 1)];
      if (!target) return;
      const sourceIndex = rows.findIndex((item) => item.id === row.id);
      const targetIndex = rows.findIndex((item) => item.id === target.id);
      [rows[sourceIndex], rows[targetIndex]] = [
        rows[targetIndex]!,
        rows[sourceIndex]!,
      ];
      this.emit("items-reorder", { rows });
      return;
    }
    if (action.key === "delete") this.emit("item-delete", { row });
    else if (action.key.startsWith("move:"))
      this.emit("item-move", { row, group: action.key.slice(5), before: "" });
  }

  /** The cell editor of an `editable` column: text or number, with the change reported to the host. */
  #editor(
    column: NlcEntityItemsColumn,
    value: unknown,
    row: NlcEntityItemsRow,
  ) {
    const numeric = column.type === "number" || column.type === "currency";
    const changed = row.__changed?.includes(column.key) ? "" : undefined;
    const report = (event: Event) => {
      const raw = (event.target as unknown as { value: string }).value;
      const next =
        raw === ""
          ? null
          : numeric
            ? Number(String(raw).replace(",", "."))
            : raw;
      if (numeric && next !== null && Number.isNaN(next)) return;
      this.emit("item-change", { row, field: column.key, value: next });
    };
    return numeric
      ? html`<nlc-number-input
          part="editor"
          style="contain:inline-size;max-width:100%;box-sizing:border-box"
          size="xs"
          hide-controls
          aria-label=${column.label}
          data-changed=${changed ?? nothing}
          ?disabled=${this.#excluded(row)}
          .value=${value === null || value === undefined ? "" : String(value)}
          @change=${report}
        ></nlc-number-input>`
      : html`<nlc-text-input
          part="editor"
          style="contain:inline-size;width:100%;min-width:3rem;box-sizing:border-box"
          size="xs"
          aria-label=${column.label}
          data-changed=${changed ?? nothing}
          ?disabled=${this.#excluded(row)}
          .value=${value === null || value === undefined ? "" : String(value)}
          @change=${report}
        ></nlc-text-input>`;
  }

  /** The field of a `bulk` column header: its value goes to every row whose editor is enabled, then it empties. */
  #bulkEditor(column: NlcEntityItemsColumn) {
    const numeric = column.type === "number" || column.type === "currency";
    const label = str("entityItemsSetAll").replace("{column}", column.label);
    const apply = (event: Event) => {
      const field = event.target as unknown as { value: string };
      const raw = String(field.value ?? "").trim();
      if (raw === "") return;
      const value = numeric ? Number(raw.replace(",", ".")) : raw;
      if (numeric && Number.isNaN(value)) return;
      for (const row of this.rows)
        if ((this.rowEditable?.(row) ?? true) && !this.#excluded(row))
          this.emit("item-change", { row, field: column.key, value });
      field.value = "";
    };
    return numeric
      ? html`<nlc-number-input
          part="bulk-editor"
          style="contain:inline-size;max-width:100%;box-sizing:border-box"
          size="xs"
          hide-controls
          aria-label=${label}
          title=${label}
          placeholder=${str("entityItemsAllRows")}
          ?disabled=${!this.rows.length}
          @change=${apply}
        ></nlc-number-input>`
      : html`<nlc-text-input
          part="bulk-editor"
          style="contain:inline-size;width:100%;min-width:3rem;box-sizing:border-box"
          size="xs"
          aria-label=${label}
          title=${label}
          placeholder=${str("entityItemsAllRows")}
          ?disabled=${!this.rows.length}
          @change=${apply}
        ></nlc-text-input>`;
  }

  /** The columns of the table: editors in the `editable` ones and, last, the pencil of the full edit. */
  #tableColumns(): DataTableColumn<NlcEntityItemsRow>[] {
    const columns = this.columns.map((column) =>
      column.editable && this.canEdit
        ? {
            ...column,
            render: (value: unknown, row: NlcEntityItemsRow) =>
              (this.rowEditable?.(row) ?? true)
                ? this.#editor(column, value, row)
                : column.render
                  ? column.render(value, row)
                  : value,
            ...(column.bulk ? { header: this.#bulkEditor(column) } : {}),
          }
        : column,
    );
    const lead: DataTableColumn<NlcEntityItemsRow>[] = [];
    if (this.selectionKey) {
      const key = this.selectionKey;
      lead.push({
        key: "__select",
        label: str("entityItemsInclude"),
        sortable: false,
        hideable: false,
        groupable: false,
        render: (_value: unknown, row: NlcEntityItemsRow) =>
          html`<nlc-checkbox
            part="select"
            size="xs"
            class="bare"
            label=${str("entityItemsInclude")}
            .checked=${row[key] !== false}
            @change=${(event: Event) =>
              this.emit("item-select", {
                row,
                selected: (event.target as HTMLInputElement).checked,
              })}
          ></nlc-checkbox>`,
      });
    }
    lead.push(...this.#leadingActions());
    // The table groups by a column: the grouping field is one (hidden) even when it is not shown.
    const groupColumn: DataTableColumn<NlcEntityItemsRow>[] =
      this.groupBy && !columns.some((column) => column.key === this.groupBy)
        ? [
            {
              key: this.groupBy,
              label: str("entityItemsGroup"),
              hidden: true,
              hideable: false,
            },
          ]
        : [];
    const all = [...lead, ...columns, ...groupColumn];
    return all;
  }

  /** The name of a group: its `groupDetails` label, else its value. */
  #groupName(key: string): string {
    return this.groupDetails?.(key)?.label || key || str("entityItemsNoGroup");
  }

  /** The detail lines of a group heading (`groupDetails`), on a line of their own under the name. */
  #groupLines(group: string) {
    const lines = (this.groupDetails?.(group)?.lines ?? []).filter(
      (line) => typeof line === "string" && line.trim(),
    );
    return lines.length
      ? html`<span
          part="group-details"
          style="display:flex;flex-wrap:wrap;flex-basis:100%;gap:0 var(--nlc-space-md);margin-top:2px;font-weight:400;font-size:var(--nlc-font-size-xs);letter-spacing:normal;text-transform:none;white-space:normal;color:var(--nlc-color-text-muted)"
          >${lines.map((line) => html`<span part="group-line">${line}</span>`)}</span
        >`
      : nothing;
  }

  /** Subtotal of every group, then taxable amount, VAT and total of the rows that are in. */
  #renderSummary() {
    const summary = this.summary;
    if (!summary) return nothing;
    const rows = this.#rows.filter((row) => !this.#excluded(row));
    const num = (value: unknown) => Number(value) || 0;
    const total = (row: NlcEntityItemsRow) => num(row[summary.totalKey]);
    const groups = this.groupBy
      ? this.#groups().map((group) => ({
          group,
          sum: rows
            .filter(
              (row) => String(this.#get(row, this.groupBy!) ?? "") === group,
            )
            .reduce((acc, row) => acc + total(row), 0),
        }))
      : [];
    const taxable = rows.reduce((acc, row) => acc + total(row), 0);
    const tax = summary.taxRateKey
      ? rows.reduce(
          (acc, row) =>
            acc + (total(row) * num(row[summary.taxRateKey!])) / 100,
          0,
        )
      : 0;
    const money = (value: number) =>
      new Intl.NumberFormat(this.lang || undefined, {
        style: "currency",
        currency: summary.currency || "EUR",
      }).format(value);
    return html`<aside part="summary" aria-label=${str("entityItemsSummary")}>
      ${
        groups.length && this.summaryLayout !== "bar"
          ? html`<h4>${str("entityItemsSummary")}</h4>
              <ul>
                ${groups.map(
                  (g) =>
                    html`<li>
                      <span>${g.group || str("entityItemsNoGroup")}</span>
                      <output>${money(g.sum)}</output>
                    </li>`,
                )}
              </ul>`
          : nothing
      }
      <dl>
        <div>
          <dt>${str("entityItemsTaxable")}</dt>
          <dd><output>${money(taxable)}</output></dd>
        </div>
        ${
          summary.taxRateKey
            ? html`<div>
                <dt>${str("entityItemsTax")}</dt>
                <dd><output>${money(tax)}</output></dd>
              </div>`
            : nothing
        }
        <div part="summary-total">
          <dt>${str("entityItemsTotal")}</dt>
          <dd><output>${money(taxable + tax)}</output></dd>
        </div>
      </dl>
    </aside>`;
  }

  override render() {
    const full = this.mode === "full";
    return html`<section part="root">
      ${
        this.headerHidden
          ? nothing
          : html`<header part="header">
              ${this.heading ? html`<nlc-title order="4">${this.heading}</nlc-title>` : nothing}
              ${
                this.addHidden
                  ? nothing
                  : html`<nlc-button
                      part="add"
                      size="xs"
                      variant="primary"
                      @click=${() => this.emit(this.canAddGroup ? "items-add-group" : "item-add")}
                      ><span slot="left-section">${PLUS}</span
                      ><slot name="add-label"
                        >${
                          this.addLabel ||
                          str(
                            this.canAddGroup
                              ? "entityItemsAddGroup"
                              : "entityItemsAdd",
                          )
                        }</slot
                      >
                    </nlc-button>`
              }
              <span part="count"
                >${this.groupBy ? this.#counts() : this.rows.length ? `${this.rows.length}` : ""}</span
              >
              <nlc-button
                part="options"
                size="xs"
                variant="default"
                aria-expanded=${this._options ? "true" : "false"}
                @click=${() => (this._options = !this._options)}
                ><span slot="left-section">${TUNE}</span
                >${str("entityItemsOptions")}</nlc-button
              >
            </header>`
      }
      <nlc-data-table
        part="table"
        row-key="id"
        ?toolbar-hidden=${!this._options}
        .pageTotals=${!this.summary && !(this.groupSubtotals && this.groupBy)}
        .emptyGroups=${this.emptyGroups}
        mobile="stack"
        ?local=${true}
        ?searchable=${full}
        ?selectable=${full || this.selectable}
        ?groupable=${full}
        ?column-manager=${full}
        .columns=${this.#tableColumns()}
        .bulkActions=${this.bulkActions}
        actions-position="start"
        .filters=${full ? this.filters : []}
        .rows=${this.#rows}
        .rowActions=${
          this.#iconsLeft
            ? this.canReorder || this.canMove
              ? this.#rowActions
              : undefined
            : this.canReorder ||
                this.canMove ||
                (this.canEdit && this.pencil) ||
                this.canDelete
              ? this.#rowActions
              : undefined
        }
        .rowExcluded=${this.selectionKey ? this.#excluded : undefined}
        .groupFooter=${
          this.groupSubtotals && this.groupBy
            ? (group: { key: string }) =>
                html`<span
                  style="font-family:var(--nlc-font-family-condensed,var(--nlc-font-family-mono,ui-monospace,monospace));font-size:0.625rem;letter-spacing:0.05em;text-transform:uppercase;color:var(--nlc-color-text-muted)"
                  >${str("entityItemsSubtotal").replace("{group}", this.#groupName(group.key))}</span
                >`
            : this.groupBy && this.groupDetails
              ? // the group's own name (`groupDetails`) in the total row, not its value (an id, often)
                (group: { key: string }) =>
                  str("dtGroupTotal").replace(
                    "{group}",
                    this.#groupName(group.key),
                  )
              : undefined
        }
        .groupLabel=${
          this.groupBy
            ? (group: { key: string; rows: NlcEntityItemsRow[] }) =>
                html`<span part="group-title" style="flex-wrap:wrap">
                  ${
                    this.canEditGroup && group.key
                      ? html`<nlc-icon-button
                          part="group-edit"
                          size="xs"
                          aria-label=${str("entityItemsEditGroup")}
                          title=${str("entityItemsEditGroup")}
                          @click=${(event: Event) => {
                            event.stopPropagation();
                            this.emit("group-edit", { group: group.key });
                          }}
                          >${PENCIL}</nlc-icon-button
                        >`
                      : nothing
                  }
                  <span
                    part="group-name"
                    style="font-weight:600;font-size:0.875rem;letter-spacing:normal;text-transform:none;color:var(--nlc-color-text)"
                    >${this.#groupName(group.key)}</span
                  >
                  <span
                    part="group-count"
                    style="letter-spacing:normal;text-transform:none"
                    >(${str(
                      group.rows.length === 1
                        ? "entityItemsItemOne"
                        : "entityItemsItemMany",
                    )
                      .replace("{n}", String(group.rows.length))
                      .toLowerCase()})</span
                  >${this.#groupLines(group.key)}</span
                >`
            : undefined
        }
        .groupActions=${
          this.groupAdd && this.groupBy
            ? (group: { key: string }) =>
                html`<nlc-button
                  part="group-add"
                  size="xs"
                  variant="subtle"
                  @click=${(event: Event) => {
                    event.stopPropagation();
                    this.emit("item-add", { group: group.key });
                  }}
                  ><span slot="left-section">${PLUS_CIRCLE}</span
                  >${str("entityItemsAddToGroup")}</nlc-button
                >`
            : undefined
        }
        .total=${this.rows.length}
        .pageSize=${this.pageSize}
        .groupBy=${this.groupBy}
        .stateKey=${this.stateKey || undefined}
        ?loading=${this.loading}
        error=${this.error}
        @nlc-row-action=${this.#rowAction}
        @nlc-bulk-action=${(event: CustomEvent) => this.emit("bulk-action", event.detail)}
      >
        ${this.emptyLabel ? html`<span slot="empty">${this.emptyLabel}</span>` : nothing}
        <slot name="actions" slot="actions"></slot>
      </nlc-data-table>
      ${this.#renderSummary()}
    </section>`;
  }

  clearSelection() {
    this.renderRoot.querySelector("nlc-data-table")?.clearSelection();
  }
}

define("nlc-entity-items", nlcEntityItems);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-entity-items": nlcEntityItems;
  }
}
