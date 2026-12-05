# `nlc-data-table`

Last updated: 2026-12-05

Generic table for business lists. It provides quick filters, advanced filters,
sorting, column visibility/order/pinning, client-side grouping and aggregates,
row selection, row and bulk actions, and pagination. It has no application
data dependency: pass rows, handle query events, or provide a data source.
Row selection checkboxes keep their accessible labels while hiding the repeated
“Select row” text visually.

Quick filters stay on one line and scroll horizontally when space is limited.
Edge arrows, the wheel and keyboard focus reach filters outside the viewport.
Refresh, table options and the actions slot stay outside the scrolling area, on the same line at every width:
only the quick filters scroll. Below about 44rem _Advanced search_ shows its icon only (the label stays for screen
readers and as tooltip).

## Usage

```ts
import "nui.sh.litcomponents/data-table";
import type {
  DataTableColumn,
  DataTableFilter,
} from "nui.sh.litcomponents/data-table";

const columns: DataTableColumn<Invoice>[] = [
  { key: "number", label: "Number", pinned: "start", hideable: false },
  { key: "customer.name", label: "Customer" },
  { key: "issuedAt", label: "Issued", type: "date" },
  {
    key: "total",
    label: "Total",
    type: "currency",
    currency: "EUR",
    pinned: "end",
  },
];
const filters: DataTableFilter[] = [
  {
    key: "status",
    label: "Status",
    type: "select",
    quick: true,
    options: [
      { value: "open", label: "Open" },
      { value: "paid", label: "Paid" },
    ],
  },
  { key: "issuedAt", label: "Issued date", type: "date", group: "Dates" },
];

const table = document.querySelector("nlc-data-table")!;
table.columns = columns;
table.filters = filters;
table.dataSource = createFetchDataSource<Invoice>("/api/invoices", {
  fetch: authenticatedFetch,
});
```

Alternatively, listen for `nlc-query-change` and load rows through the app's
HTTP service, or set `local` with the complete `rows` array for client-side
filtering, sorting and pagination. The endpoint response is
`{ data: T[], total: number, page: number, limit: number }`.

## Columns and grouping

Column `key` is the field name used for sorting and filtering; dotted paths
such as `customer.name` work. `path`, `value(row)`, and `render(value, row)`
customize reading and display. Types `number`, `currency`, and `percent` offer
sum, average, minimum, maximum, and count summaries by default. Dates offer
minimum, maximum and count. Other columns offer count and distinct count.
Override these with `aggregates` and `aggregate`. Dates group by day, week,
month, quarter, or year. Group subtotals and page totals are computed from the
current page; a server-wide `totals` object can be supplied separately.

The column manager lets users hide columns, change their order, pin them to the
start or end, and choose a summary. `state-key` persists this view in local
storage. `groupable="false"`, `column-manager="false"`, or a column's
`groupable: false` / `hideable: false` can disable those controls.

Grouping is by field, and a column is only a way of showing fields: when the
columns combine fields (a code with its date on a second line) set the
`groupings` property to the fields the user may group by, with the same shape
as the columns (`key`, `label`, `type`, `value` / `path`, `options`). Without it
the groupable columns are offered. A field that holds a related record (an
object) groups by its `id`.

**Grouping levels.** The rows can be grouped by up to three levels, e.g. the
month of a date, then the seller: after "Group by" a "Then by…" select offers
the next level (each date level picks its interval; clearing a level drops the
levels after it). `group-by` takes the levels separated by commas
(`group-by="quoteDate:month,seller"`), and the view (`state.groups`, an array of
`{ key, granularity? }`, outermost first) keeps them; a view saved with the
former single `group` is read as one level. Every level is ordered by its value
(descending when the rows are sorted descending by that field), empty values
last. A group heading shows only the group name, its row count and the collapse
toggle; the aggregates of the group are in a subtotal row after its rows ("Total
<group>", when some column has a value), which stays visible when the group is
collapsed. Collapsing a group hides its rows and its nested groups.

### Nested groups

The theme tokens for grouped rows also apply to `nlc-entity-items`:

- **Open and close from the chevron only.** The heading starts with a chevron button (`button.group-toggle` with
  `data-group-toggle`, `aria-expanded`, `aria-label` "Open group" / "Close group", strings `dtExpandGroup` /
  `dtCollapseGroup`): a click on it, or Enter / Space while it has the focus, opens or closes the group; a click anywhere
  else on the heading (name, count, `groupActions`) does nothing. The row itself is not focusable any more (the button
  is, in the tab order). See [`nlc-table`](table.md) for the markup rule.
- **One tint per level**, never the primary: the heading, the rows and the subtotal of a group share the tint of its
  level (`data-depth` 0, 1, 2 on the rows; deeper levels share the third).
- **Stripes restart in every group**: the alternate rows of a group (`data-stripe`, counted from the group's first row)
  get a light overlay over the tint; the table-wide `striped` of `nlc-table` is off while the view is grouped.
- **One vertical bar per containing level** on the start edge of the first cell (3px wide, 5px apart: 1 bar for a
  top-level group, 2 inside a nested one, 3 at the third level), the outermost darkest.
- **Indent of 18px per level** of the group name, of the subtotal label and of the first column of the rows
  (`--nlc-data-table-group-indent`, default `18px`), so the code of a row lines up with the name of its group.

Theme tokens (per scheme, defined by every preset and catalog theme; see [Theme](../README.md#theme)):

| Token                      | Meaning                                                                                | Default (derived)             | Default light / dark                                |
| -------------------------- | -------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------- |
| `--nlc-table-group-bg-1`   | Tint of the rows of a top-level group (heading, rows, subtotal)                        | `card` + 20% `border` (OKLab) | `#fbf8f1` / `#292930` + 3% sand `#d8c9a3`           |
| `--nlc-table-group-bg-2`   | Tint of the rows of a group of the second level                                        | `card` + 40% `border`         | `#f5f0e3` / + 6% sand                               |
| `--nlc-table-group-bg-3`   | Tint of the rows of a group of the third level (and deeper)                            | `card` + 60% `border`         | `#eee7d4` / + 9% sand                               |
| `--nlc-table-group-bar-1`  | Bar of the outermost containing level                                                  | `border` + 35% `text`         | `#b5a67f` / sand at 55%                             |
| `--nlc-table-group-bar-2`  | Bar of the second containing level                                                     | `border` + 18% `text`         | `#cdbf9c` / sand at 35%                             |
| `--nlc-table-group-bar-3`  | Bar of the third containing level                                                      | `border`                      | `#ddd2b6` / sand at 20%                             |
| `--nlc-table-group-stripe` | Overlay of the alternate rows inside a group (a translucent color drawn over the tint) | `text` at 3%                  | `rgb(61 58 41 / 0.03)` / `rgb(255 255 255 / 0.025)` |

The level of a row and its stripe come from the pure `groupRowMarks(level, index)` of `data-table-model.ts`
(`{ depth, bars, stripe }`, `GROUP_TINT_LEVELS` = 3).

**Column header content.** A column's `header` is extra content shown on its own
line under the label in the column header (e.g. a field that sets the column on
every row, see `nlc-entity-items` `bulk`); clicks and keys inside it do not sort
the column.

## Engine, Shift ranges and virtual mode

The column layout, the selection, the groups and the aggregates run on TanStack Table (`@tanstack/table-core` 9.3.1,
headless): `data-table-engine.ts` builds one table per element and feeds it, on every update, the view the element
keeps (`DataTableState`: order, hidden and pinned columns, sort, page size) and the keys of the selected rows. Sorting,
filtering and paging stay with whoever owns the data (`manualSorting`, `manualPagination`): the engine never sorts or
slices the rows it is given. The saved view, the events and the properties are unchanged. The pure `groupRows` of
`data-table-model.ts` is gone (grouping is the engine's grouped row model, with dates bucketed as before).

A row checkbox clicked with **Shift** selects (or clears) every row between it and the previous one clicked, in the
order shown; the page checkbox selects the rows of the page and keeps the selection of other pages. Group headings
are never selected.

`virtual` (attribute, boolean) draws only the rows in view, plus a few around them (TanStack Virtual,
`@tanstack/virtual-core` 3.19.11, loaded on demand: a table without `virtual` never downloads it). The rows then
scroll inside the frame, `--nlc-data-table-max-height` high (default `70vh`, sticky header inside); two spacer
`tbody` elements keep the height of the rows that are not drawn, every drawn row gets `aria-rowindex` and the table
`aria-rowcount`. `row-height` (default 40) is the estimated height of a row before it is measured; rows of any height
are measured once drawn. Grouped views work too: the rows of a collapsed group take no room. Until the virtualizer is
loaded the table draws the first 30 rows. Measured in headless Chromium with local rows (median of three runs):
500 rows draw in 150 ms with 350 elements instead of 309 ms with 5,127; 2,000 rows in 154 ms instead of 942 ms. The
virtual mode works with the rows already loaded by the application.

## Search and options panel

The toolbar is one panel (a framed card with `appearance="cards"`):

```
[ search · quick filters ·········· Advanced search · Refresh ] [ actions slot · Options ]
[ advanced filters (when open), under the quick search, in the same column       ]
[ grouping levels · N results (50%)       ] [ page size · pagination (50%)        ]
```

- **Quick search**, left column, always one line (the right column with the commands never moves under it): the free-text
  box (`searchable`; placeholder `search-placeholder`, default "Search…"; `searchFields` names the row paths a `local`
  table searches, a path holding a list of texts matches when one of them does), then the quick filters, then
  _Advanced search_ (when some filter is not `quick`) and _Refresh_ last (`reloadable`). Filters carry no label of
  their own: a text filter shows it as its placeholder, the others as a small label resting on their top-left border
  that takes no room.
- A single `select` or a `boolean` filter is **one switch** (segments, "All" then one button per option with its
  `count` in brackets) when `display: "segments"`, or by default in the quick search when it has at most 10 options
  (`SEGMENT_MAX_OPTIONS`); with more, or `display: "select"`, a drop-down. A `boolean` filter may name its two sides
  with `options` (`[{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }]`).
- **Advanced search** opens a new row under the quick search, in the same column (no new card).
- **Options** (right column, formerly _Columns_): the density as an inline switch first, then the columns (visibility,
  order, pin, summary).
- Second row: the grouping levels in cascade (`groupable`) on the left half; the result count, the page size and the
  pagination on the right half, aligned to the right. The footer under the table keeps the range and the pagination.

In a `local` table a `select` or `boolean` filter matches its value exactly (a text filter keeps the
case-insensitive "contains").

### Composite columns

A column that shows several values (a code with the customer under it) lists them in `parts`. The column itself is
display only and never sorted; each part is a column of its own, hidden by default, offered under it in _Options_
and sorted on its own value from the payload. Parts need keys of their own: give the composite column a key other
than its fields' (e.g. `number:view`). `expandColumns(columns)` gives the columns with their parts.

## Filters and standard list query

Filter types are `text`, `select`, `boolean`, `number`, `date`, and `datetime`.
Mark filters `quick: true` to show them in the quick search; remaining filters are
available in the advanced panel ("Advanced search") and can be grouped with `group`. Date filters
support a selected day/week/month/quarter/year or a range.

`ListQuery`, `ListResponse`, `toListQueryParams`, `toListSearchParams`,
`parseListSearchParams`, `createFetchDataSource`, and `applyListQuery` are also
exported from `nui.sh.litcomponents/core` and the data-table entry point.
The GET query uses `page`, `limit`, optional `sortBy`/`sortDir`, optional free
text `q`, and `f_<field>` parameters (`__ne`, `__min`, `__max`, `__in`).

## API

Attributes include `row-key` (default `id`), `selectable`, `searchable`,
`page-size`, `page-sizes` (default `[10, 20, 50, 100, 200, 300, 500]`), `sort-by`, `sort-dir`, `group-by`, `density` (`compact`, `normal`, `comfortable`: cell
padding 0.2/0.4rem, 0.8/0.8rem and 1.2/1.1rem; the user's choice in the toolbar wins over the attribute),
`state-key`, `clickable-rows`, `mobile` (`scroll` or `stack`), `locale`, `virtual`, `row-height`,
`loading`, `error`, `search-placeholder` and `reloadable` (default true: _Refresh_, the last control of the quick
search, repeats the server call with the current page, sort, search and filters, i.e. `reload()`;
`reloadable="false"` hides it). The grouping selects show no visible label (the text is their accessible name).
Properties include `columns`, `filters`, `rows`, `dataSource`, `rowActions`, `bulkActions`, `totals`, `labels`,
`selected`, `searchFields`, `query`, `state`, and for the row detail `rowDetail`, `expanded`, `indeterminateKeys` and
`selectionCount` (attributes `expandable`, `expand-on-row-click`). The row-actions column and the selection checkboxes sit on the left
by default (`actions-position="start"`).

`appearance="cards"` frames the toolbar and the table in two cards (card color, border, `lg` radius, `xs` shadow): the
footer becomes a tinted bar closing the table's card, with the range of the page in bold and a pagination with
"Previous" / "Next" text buttons; the rows are divided by `--nlc-data-table-row-border`. The default `plain` keeps
toolbar, table and footer on the page. Tokens: `--nlc-data-table-card-bg`, `--nlc-data-table-card-radius`,
`--nlc-data-table-card-shadow`, `--nlc-data-table-footer-bg` (default the muted color), `--nlc-data-table-row-border`,
`--nlc-data-table-segments-bg`, and `--nlc-data-table-cell-py` / `--nlc-data-table-cell-px` (cell padding of the
normal density, default 0.8rem).

Cell helpers, classes for the content returned by a column's `render`: `dt-strong` (bold), `dt-code` (bold, mono font,
tabular numbers), `dt-person` (an `nlc-avatar` and a name on one line), `dt-sub` (a second, smaller and muted line
under the value), e.g. ``html`<span class="dt-code">${number}</span><span class="dt-sub">${date}</span>` ``.

### Direct configuration examples

```html
<nlc-data-table
  local
  searchable
  selectable
  page-size="20"
  page-sizes="[10,20,50]"
  sort-by="number"
  sort-dir="desc"
  appearance="cards"
  density="compact"
  mobile="stack"
  state-key="example-quotes"
  search-placeholder="Find a quote"
  groupable="false"
  column-manager="false"
  reloadable="false"
>
</nlc-data-table>
```

| Attribute or property                                                          | Behaviour and example                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `local`, `rows`, `dataSource`, `total`                                         | `local` processes the supplied rows in the browser. For a server list, handle `nlc-query-change` and set `rows` and the matching `total`, or supply `dataSource` to fetch pages.                                                       |
| `row-key`, `selectable`, `selected`                                            | Use `row-key="number"` for a stable unique field instead of `id`; `selectable` enables the checkbox and `table.selected = ["Q-1"]` controls it.                                                                                        |
| `searchable`, `searchFields`, `search-placeholder`                             | Enable search, optionally set `table.searchFields = ["number","customer.name"]`, and supply the placeholder.                                                                                                                           |
| `page-size`, `page-sizes`, `sort-by`, `sort-dir`, `group-by`                   | Configure initial pagination and sort (see HTML above). For an initial group use `group-by="status"`.                                                                                                                                  |
| `groupable`, `column-manager`, `reloadable`                                    | Set the attribute to `"false"` to hide the corresponding toolbar control.                                                                                                                                                              |
| `groupings`, `groupLabel`, `groupActions`, `groupFooter`, `emptyGroups`        | Set `groupings = [{key:"status",label:"State"}]` to choose candidates independently of columns. Callbacks render the group heading, its actions, and its subtotal label. `emptyGroups = ["draft"]` keeps a group visible without rows. |
| `toolbar-hidden`, `page-totals`, `totals`, `rowExcluded`                       | `toolbar-hidden` hides the toolbar. `table.pageTotals = false` hides page totals. `table.totals = {amount:450}` supplies totals; `table.rowExcluded = row => row.cancelled` strikes out those rows and excludes them from subtotals.   |
| `appearance`, `density`, `mobile`, `locale`, `labels`                          | Choose `cards` or `plain`, density `compact` / `normal` / `comfortable`, mobile `stack` or `scroll`. Set `locale="en-GB"` for formatting and override interface strings via `labels`.                                                  |
| `state-key`, `state`, `query`                                                  | The key persists a view. `state` exposes order, hidden columns, pins, aggregates, groups (key and optional date granularity), density, limit, sort and filters. `query` reads the current list query.                                  |
| `loading`, `error`                                                             | Show loading or an error message, e.g. `table.error = "Unable to load quotes"`.                                                                                                                                                        |
| `virtual`, `row-height`                                                        | Virtualize rendering and set an estimated row height such as `row-height="48"`.                                                                                                                                                        |
| `clickable-rows`, `expandable`, `expand-on-row-click`, `rowDetail`, `expanded` | Enable row activation or an expandable detail renderer, for example `table.rowDetail = row => row.description` and `table.expanded = ["Q-1"]`.                                                                                         |
| `indeterminateKeys`, `selectionCount`                                          | Set partially selected parent row keys and override the count when counting nested rows, e.g. `table.indeterminateKeys = ["Q-1"]; table.selectionCount = 2`.                                                                           |
| `rowActions`, `bulkActions`, `actions-position`                                | Configure row or selection commands below; position is `start` (default) or `end`.                                                                                                                                                     |

A record can be formatted by properties of its column. This is JavaScript
because `value`, `render` and dynamic `currency` may be callbacks.

```js
table.columns = [
  {
    key: "number",
    label: "Quote",
    type: "text",
    pinned: "start",
    hideable: false,
    width: "9rem",
  },
  {
    key: "amount",
    label: "Total",
    path: "fields.amount",
    type: "currency",
    currency: (row) => row.currency ?? "EUR",
    format: { maximumFractionDigits: 2 },
    aggregates: ["sum", "avg"],
    aggregate: "sum",
    groupable: false,
  },
  {
    key: "state",
    label: "State",
    type: "enum",
    options: [{ value: "draft", label: "Draft", color: "neutral" }],
  },
];
table.filters = [
  {
    key: "state",
    label: "State",
    type: "select",
    quick: true,
    display: "segments",
    options: [{ value: "draft", label: "Draft", count: 4 }],
  },
  {
    key: "date",
    label: "Date",
    type: "date",
    group: "Dates",
    modes: ["month", "range"],
  },
];
```

In addition to the keys shown above, a column can use `value: row => row.amount`
instead of `path`, `render: value => String(value)` to change the cell's
rendering, `sortable: false`, `hidden: true`, extra `header` content or
`parts` for [composite columns](#composite-columns). Supported column types
also include `number`, `percent`, `date`, `datetime` and `boolean`.
Aggregate choices are `none`, `sum`, `avg`, `min`, `max`, `count`
and `distinct`. A filter can also set `multiple: true` for select values
or `placeholder: "Filter customer"` for a text field.

### Row actions

`rowActions` is an array of `DataTableAction` (`{ key, label, color?, disabled?, icon?, separator? }`) or a function
`(row) => DataTableAction[]`. An action with `separator: true` renders a divider at that position in the menu. The column of row actions sits on the **left** by default, right after the selection
checkbox (both pinned to the start): `actions-position="end"` (property `actionsPosition`) moves it back to the right.
`icon` is any Lit renderable (an inline `svg` template, or a short text such as an emoji) shown in the
`left-section` of the menu item. A row with **a single action that has an `icon`** shows it directly as an `nlc-icon-button` with a
tooltip instead of the ⋮ menu; a single action without icon stays in the menu (a text button would overflow the
actions column). Both fire `nlc-row-action`.

### Bulk actions

`bulkActions` (`DataTableAction[]`) are buttons of the selection bar (part `selection`), shown only while something is
selected. Each is an `nlc-button` (`xs`) with `variant` (default `light`; `filled` with the default `color` `primary` is
the theme's primary button) and `color`, and its `icon` in the button's `left-section`; `disabled` greys it out. A click
fires `nlc-bulk-action` (`{ action, keys, rows }`); the button carries `data-action` = its `key`.

### Row detail (expandable rows)

`expandable` with a `rowDetail(row, key)` render hook adds a chevron button (`data-row-expander`, `aria-expanded`,
`aria-controls`, label "Show details" / "Hide details") before the value of the first data cell. An open row
(`aria-expanded="true"`, `data-expanded`) is followed by a detail row (`<tr data-detail data-detail-of="key">`) with a
single cell across the whole table holding the hook's content (part `row-detail`; background
`--nlc-data-table-detail-bg`). With `expand-on-row-click` a click anywhere on the row toggles it, except on the selection
cell, the row-actions cell and the interactive elements inside the row (links, buttons, inputs, `nlc-*` controls);
Enter or Space on the focused row (`tabindex="0"`) toggles it too. With `clickable-rows` as well, the click also fires
`nlc-row-click`. Every change fires `nlc-row-toggle` (`{ key, row, expanded }`). `expanded` (property) reads or sets the
keys of the open rows, kept across pages; `toggleExpanded(key, force?)` opens or closes one. It works in the flat and the
grouped view (a detail row is hidden with its group) and in the virtual mode (the detail row is one more item). An
expandable table is not striped.

Hosts that select nested rows (e.g. a selectable table inside the detail) can mirror their state on the parent:
`indeterminateKeys` (row keys) shows those rows' checkboxes as partly selected (the header checkbox too, when the page
has some), and `selectionCount` sets the count of the selection bar, which is then also shown while no row of the table
itself is selected. _Clear selection_ fires `nlc-selection-change` with no keys, so the host clears its nested choice too.
The events of a table inside a detail are composed and bubble through the outer table: stop them in the detail
(`stopPropagation`) so the outer listeners do not take them for their own.

Events: `nlc-query-change` (`{ query }`), `nlc-view-change` (`{ state }`),
`nlc-selection-change` (`{ keys, rows }`), `nlc-row-click` (`{ row, key }`; fired by a click anywhere on the row except on interactive elements inside it, such as links, buttons, inputs and `nlc-*` controls; display-only components — badge, text, pill, code, status stamp, number formatter, token tag without `href` — still open the row),
`nlc-row-action` (`{ action, row }`), `nlc-bulk-action` (`{ action, keys,
rows }`), `nlc-row-toggle` (`{ key, row, expanded }`), and `nlc-load-error` (`{ error }`).

Optional hooks for rows in groups (all off by default): `groupLabel(group)` replaces the heading of a group row,
`groupActions(group)` adds content at its end (an "add" link), `groupFooter(group)` gives the label of the subtotal row
after the group's rows (default "Total <group>"), and `rowExcluded(row)` shows a row struck through and muted and leaves
it out of the group subtotals and the page total. The heading never carries aggregate values. Rows carry
`data-row-key`, and a row or group heading under a drag carries `data-drop`. `group` is `{ key, value, rows, level,
path }`: `rows` are all the rows of the group (nested groups included), `level` is 0 for the outermost level and `path`
joins the keys of the group and of its parents (unique in the table; the key itself at the outermost level).

Slots: `actions`, `bulk-actions`, `empty`. CSS parts: `toolbar`, `filters`,
`tools`, `advanced`, `selection`, `table`, `footer`, `error`, `loading`, `row-detail`.
CSS custom property `--nlc-table-text-scale` scales all the table's text (default 1, see
[Text size by category](../README.md#text-size-by-category-and-density)).

See the component's `data-table.demo.html` for a working example.

`toolbar-hidden` hides the toolbar; `emptyGroups` (array of keys) shows groups without rows in a grouped view. Added 2026-11-07.

Rows are striped by default to make long records easier to scan.
