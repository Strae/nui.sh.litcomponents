# Entity Items

Last updated: 2026-12-05

`<nlc-entity-items>` presents related rows in the shared data table. It emits host-handled events for add, edit, delete and reorder; the host remains responsible for authorization, persistence and page-edits integration.

Properties: `heading`, `rows`, `columns`, `filters`, `groupBy`, `mode` (`compact|full`), `addLabel`, `emptyLabel`, `loading`, `error`, `stateKey`, `canEdit`, `canDelete`, `canReorder`, `canAddGroup`, `groupSubtotals`, `actionsPlacement`, `selectable`, `bulkActions`, and `pageSize`. `rows` and `columns` are property-only data. Compact mode hides optional table controls; full mode exposes search, selection, grouping, filters and column management. `selectable` enables selection in compact mode too, `bulkActions` supplies the actions shown while rows are selected, and `clearSelection()` clears the selection.

Columns are data-table columns with one extra key: `editable` shows an inline editor in the cells (text, or a number for `number` and `currency` columns) while `canEdit` is true. A row with `__changed` (an array of field keys) marks those editors as changed. The last column is a pencil that opens the full edit of the row. An `editable` column with `bulk: true` also has a field in its header, under the label ("All"): the value typed there goes to every row whose editor is enabled (one `item-change` per row), then the field empties; e.g. the quantity or the discount of every row at once. CSS part `bulk-editor`.

**Rows in groups** (the document items of invoices and quotes). With `groupBy` the rows are grouped under a heading
that shows the group value and count. The subtotal of the aggregate columns is in a row at the end of every group
("Total <group>"); `groupSubtotals` gives that row its own label ("Subtotal <group>"). Set `aggregate: "sum"` on a
number column; the grouping field does not need to be visible.

`canAddGroup` changes the header action to “Add group” and emits `items-add-group`; the normal header action emits
`item-add`. `actionsPlacement="left"` (the default) puts the pencil and delete icons before the data cells; `right`
puts both actions in the row menu. The menu inserts a separator before reorder and move commands when available. `canEdit`
and `canDelete` control whether those actions are rendered. Hosts must derive them from authorization and record state.
Row actions expose the `row-actions`, `edit` and `delete` CSS parts.

| Property       | Meaning                                                                                                                                                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `groupAdd`     | an "add item" link in every group heading → `item-add` with `{ group }`                                                                                                                                                                                        |
| `canMove`      | the row actions menu offers "Move to group: …" → `item-move` `{ row, group, before: "" }`                                                                                                                                                                      |
| `pencil`       | `"false"` hides the edit button                                                                                                                                                                                                                                |
| `selectionKey` | a leading "Include" checkbox column bound to that boolean of the row; a row with `false` is left out (struck through, editors disabled, not in the subtotals) → `item-select` `{ row, selected }`                                                              |
| `lineTotal`    | property, `(row) => number`: the live total of a row, so subtotals and the summary follow the edits                                                                                                                                                            |
| `summary`      | property, `{ totalKey, taxRateKey?, currency? }`: a panel with the subtotal of every group, taxable amount, VAT (by the row's `taxRateKey`, percent) and total                                                                                                 |
| `groupDetails` | property, `(group) => { label?, lines? }`: the name of a group heading and of its total row (default the group value) and a few detail lines under it (e.g. an address and a delivery time), muted on a line of their own; parts `group-details`, `group-line` |

Events: `item-add`, `item-edit` (`{ row }`, from the pencil), `item-change` (`{ row, field, value }`, an inline editor changed: a number or text, `null` when emptied), `item-delete` (`{ row }`), `items-reorder` (`{ rows }`), and `bulk-action`. The `actions` slot is forwarded to the underlying data table.

## Toolbar

`nlc-entity-items` header: add button with "+" icon, counts, and an **Options** button (`_options`) that shows the data-table toolbar
(`toolbar-hidden` otherwise). Properties: `emptyGroups` (group keys shown with no rows; they are also targets of "Move to group"), `can-edit-group` (pencil on group headings,
event `group-edit` `{ group }`), `rowEditable`, `header-hidden` (no toolbar of its own, for embedding). Group headings show the name and
"(n items)"; subtotal rows use small upper-case monospace text.
