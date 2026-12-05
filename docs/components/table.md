# `<nlc-table>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/table";
```

Styles a native `<table>` placed inside it (or renders one from `data`). The table
scrolls horizontally on small screens; with `mobile="stack"` rows become label/value
cards below 576px instead.

Attributes: `striped` (`""`/`odd` or `even`), `highlight-on-hover`, `with-table-border`,
`with-column-borders`, `with-row-borders="false"`, `sticky-header`, `layout="fixed"`,
`vertical-spacing` / `horizontal-spacing` / `size` (`xs..xl`), `caption-side="top"`,
`mobile` (`scroll|stack`), `no-scroll` (no scroll container: needed for a sticky header
that sticks to the page), `sticky-footer` (the `<tfoot>` sticks to the bottom of the
scroll container, e.g. totals), `actions-on-hover`. Property `data: { caption, head, body, foot }`.

Markup conventions on the `<table>`:

- selected rows: `<tr data-selected>` or `aria-selected="true"`;
- group rows: `<tr data-group>` (one cell with `colspan`); with `aria-expanded` they are
  collapsible (click/Enter toggles the rows up to the next group) and fire `nlc-group-toggle`; nested groups carry
  `data-level` (0 outermost) and may end with a `<tr data-group-end data-level>` row (a subtotal), still shown when its
  own group is collapsed; a row is hidden when any group holding it is collapsed. A group row holding a
  `<button data-group-toggle aria-expanded>` opens and closes **from that button only** (click, or Enter / Space on the
  focused button); the row is then not focusable and has no chevron of its own: an empty button gets the chevron
  (rotated when closed), an icon inside it rotates the same way, the button's `aria-expanded` follows the row;
- sortable headers: `<th data-sort>` (`asc`, `desc` or empty) with an optional
  `data-key`; click/Enter cycles asc → desc → none, sets `aria-sort` and fires `nlc-sort`
  (cancelable; sorting the rows is up to the app);
- figures: `data-numeric` on `th`/`td` (end aligned, mono, tabular numbers);
- row actions: `<td data-actions>` (compact; with `actions-on-hover` shown on row hover
  or focus on hover-capable devices).

## Properties

| Property | Attribute | Type                     | Default | Description |
| -------- | --------- | ------------------------ | ------- | ----------- |
| `data`   | —         | `TableData \| undefined` |         |             |

## Events

| Name               | Description                         |
| ------------------ | ----------------------------------- |
| `nlc-sort`         | `{ th, key, index, direction: "asc" | "desc" | "" }`, cancelable |
| `nlc-group-toggle` | `{ row, expanded }`                 |

## Slots

| Name      | Description                                                       |
| --------- | ----------------------------------------------------------------- |
| (default) | A `<table>` element                                               |
| `toolbar` | Bar above the table (counter, "N selected", export/print actions) |
| `footer`  | Bar below the table (results summary, pagination)                 |

## CSS parts

| Name                          | Description                                  |
| ----------------------------- | -------------------------------------------- |
| `toolbar`, `scroll`, `footer` | Toolbar, horizontal scroll container, footer |

## CSS custom properties

| Name                                                                           | Description                                                                                                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--nlc-table-striped-bg`, `--nlc-table-hover-bg`, `--nlc-table-selected-bg`    |                                                                                                                                                   |
| `--nlc-table-header-bg`, `--nlc-table-sticky-offset`, `--nlc-table-max-height` |                                                                                                                                                   |
| `--nlc-table-header-color`, `-transform`, `-tracking`, `-size`, `-weight`      | header text style (default inherited, no transform)                                                                                               |
| `--nlc-table-group-bg`, `--nlc-table-group-color`, `-transform`, `-tracking`   | group rows                                                                                                                                        |
| `--nlc-table-group-bg`, `--nlc-table-footer-bg`, `--nlc-table-numeric-font`    |                                                                                                                                                   |
| `--nlc-table-bar-bg`                                                           | Toolbar and footer background                                                                                                                     |
| `--nlc-table-font-step`                                                        | Text size of the cells without `size`: `0` the `sm` size (default), `1` the `xs` size (a theme's dense tables; the user's text sizes still apply) |
| `--nlc-table-text-scale`                                                       | Factor of all the table's text (default 1), see [Text size by category](../README.md#text-size-by-category-and-density)                           |
| `--nlc-density-scale`                                                          | Factor of the cell padding (default 1)                                                                                                            |

## Example

Adapted from `src/components/table/table.demo.html`, texts in English (run `npm run dev`, then `?only=table`):

```html
<nlc-text size="sm" c="dimmed"
  >Below 576px the second table becomes a list of cards
  (mobile="stack").</nlc-text
>
<nlc-table striped highlight-on-hover with-table-border>
  <table>
    <caption>
      Chemical elements
    </caption>
    <thead>
      <tr>
        <th>Position</th>
        <th>Name</th>
        <th>Symbol</th>
        <th>Mass</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>6</td>
        <td>Carbon</td>
        <td>C</td>
        <td>12.011</td>
      </tr>
      <tr data-selected>
        <td>7</td>
        <td>Nitrogen</td>
        <td>N</td>
        <td>14.007</td>
      </tr>
      <tr>
        <td>39</td>
        <td>Yttrium</td>
        <td>Y</td>
        <td>88.906</td>
      </tr>
      <tr>
        <td>56</td>
        <td>Barium</td>
        <td>Ba</td>
        <td>137.33</td>
      </tr>
    </tbody>
  </table>
</nlc-table>
<nlc-table
  id="table-data"
  mobile="stack"
  with-column-borders
  vertical-spacing="sm"
></nlc-table>
<script>
  document.getElementById("table-data").data = {
    head: ["Customer", "City", "Orders", "Total"],
    body: [
      ["Smith Ltd", "Milano", 12, "€ 4.320"],
      ["Doe Inc", "Torino", 3, "€ 980"],
      ["Green & Co.", "Bologna", 27, "€ 11.150"],
    ],
    foot: ["Total", "", 42, "€ 16.450"],
  };
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.

### Invoice list (toolbar, sorting, groups, totals)

```html
<nlc-table
  highlight-on-hover
  sticky-header
  sticky-footer
  actions-on-hover
  style="--nlc-table-max-height: 260px"
>
  <nlc-group slot="toolbar" gap="xs">
    <nlc-badge variant="light" color="neutral">128 invoices</nlc-badge>
    <nlc-badge variant="light">2 selected</nlc-badge>
  </nlc-group>
  <nlc-group slot="toolbar" gap="xs">
    <nlc-button size="xs" variant="subtle" color="neutral">Export</nlc-button>
    <nlc-button size="xs" variant="subtle" color="neutral">Print</nlc-button>
  </nlc-group>
  <table>
    <thead>
      <tr>
        <th data-sort="desc" data-key="number">Number</th>
        <th data-sort data-key="customer">Customer</th>
        <th data-sort data-key="amount" data-numeric>Amount</th>
        <th><span hidden>Actions</span></th>
      </tr>
    </thead>
    <tbody>
      <tr data-group aria-expanded="true">
        <td colspan="4">This week</td>
      </tr>
      <tr data-selected>
        <td>INV-2026-001</td>
        <td>Acme Ltd</td>
        <td data-numeric>12,450.00</td>
        <td data-actions>
          <nlc-button size="xs" variant="subtle">Open</nlc-button>
        </td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <th colspan="2">Total (selected)</th>
        <th data-numeric>12,450.00</th>
        <th></th>
      </tr>
    </tfoot>
  </table>
  <span slot="footer">1–4 of 128 results</span>
  <nlc-pagination slot="footer" size="xs" total="32" value="1"></nlc-pagination>
</nlc-table>
<script>
  // Sorting is up to the app: listen to nlc-sort (cancelable) and reorder the rows.
  document
    .querySelector("nlc-table")
    .addEventListener("nlc-sort", (e) =>
      console.info(e.detail.key, e.detail.direction),
    );
</script>
```
