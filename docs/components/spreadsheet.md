# nlc-spreadsheet

Last updated: 2026-12-05

Load the component through `nui.sh.litcomponents/spreadsheet`. Set
`src` to an authorized Blob or ArrayBuffer and `name` to a supported CSV,
TSV or XLSX filename. Give the editor the same-origin `assetsUrl` for an
OpenCalc distribution prepared by the host.

| Member                      | Description                                                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src`                       | File bytes. A new value opens a new workbook.                                                                     |
| `workbook`                  | Sheets to build with `writeXlsx` (below) and open as `<name>.xlsx`, when `src` is empty.                          |
| `workbookOptions`           | Options of `writeXlsx` for `workbook` (date patterns).                                                            |
| `hiddenCommands`            | Editor command ids to hide (OpenCalc `listCommands()`), e.g. sheet and row insertion on a generated form.         |
| `name`                      | Determines the workbook format.                                                                                   |
| `assetsUrl` or `assets-url` | Base directory for OpenCalc’s JS, WASM and fonts.                                                                 |
| `access`                    | `view` by default. Also accepts `preview` and `edit`.                                                             |
| `locale`                    | Locale passed to OpenCalc. An Italian locale (`it`, `it-IT`) also loads the Italian labels of the editor.         |
| `workbookBytes()`           | The workbook as the editor holds it now, as XLSX bytes (any access), for a host that stores it itself.            |
| `readWorkbook()`            | The values of every sheet (`readXlsx` of `workbookBytes()`).                                                      |
| `save()`                    | In edit mode, emits `nlc-spreadsheet-save` with bytes, XLSX filename and format. Persistence belongs to the host. |

The editor reopens only when `src` or `workbook` is another object, or when
`workbookOptions`, `name` or `assetsUrl` change by value. A host that
re-renders with a new but equal options object keeps what the user typed; pass
the same `workbook` array until the data really changes.

Edit mode emits `nlc-spreadsheet-change` for the user's cell changes (not
the component's own writes), with `{ sheet, row, col, range, value }`: the
first changed cell (0-based) and the new value (`spreadsheetChange` in
`spreadsheet-change.ts`). Set
`--nlc-spreadsheet-height` to size the grid (default `28rem`).
The view and edit modes offer full screen where the browser allows it.
The component takes no file URL. It loads the editor and its assets only
after bytes are provided. The [file preview component](file-preview.md) can use it in view mode.

**Theme.** The editor follows the page theme, not the operating system: every
OpenCalc colour token (background, text, muted text, icons, borders,
gridlines, surfaces, popovers, accent, success, danger, table header) is set to
the matching `--nlc-color-*` token, and its light/dark scheme is set to the
page's own (the `color-scheme` the theme declares where the component sits).
A change of `data-nlc-scheme`, of the root's inline tokens or class, or of the
system preference repaints the grid and its chrome at once.

**List cells (dropdowns).** A cell with a list validation (a `list` of
`writeXlsx`, or one read from the file) shows an arrow when active:

- mouse: a click on the arrow opens the options and a click on an option
  writes it. OpenCalc 0.0.1 opens the menu on `mousedown` and closes it on the
  `click` of the same press; the component stops that one click, so the menu
  stays open;
- keyboard: arrows move between cells; Space (or Alt+Down) on a list cell
  opens the options with the focus on the first; Up/Down, Home and End move;
  Enter or Space picks; Esc or Tab closes. After a pick or a close the focus
  returns to the grid. The menu has `listbox`/`option` roles.

To run the component demo with local assets, run `npm run spreadsheet:assets` before starting Storybook or the playground.

OpenCalc 0.0.1 runs a canvas grid. `locale` changes number and date formats
only: the editor's own labels stay English unless a catalogue is given.
`opencalc-messages-it.ts` holds the Italian labels and tooltips of every menu
and toolbar command (`OPENCALC_MESSAGES_IT`, keyed as the editor's English
catalogue); the component passes it when `locale` is Italian. A few status
texts of the editor (`Ready`, the name of the opened file) are not in the
catalogue and stay English.

OpenCalc 0.0.1 reads every `.csv` with a comma. A `.csv` or `.txt` separated
by `;` or `|`, or any delimited file that is not valid UTF-8 (Latin-1), is
therefore read by the component itself (`delimited.ts`: encoding, separator
from the first line, RFC 4180 quotes) and opened as an `.xlsx` of text cells,
so values stay exactly as written (`3,60`). Comma and tab files in UTF-8 go to
OpenCalc as they are.

## Building a workbook (`xlsx-writer.ts`)

`writeXlsx(sheets, options?)` builds a small `.xlsx` in memory, with no
dependency and no DOM, for workbooks generated by the host application. Each sheet has `rows` of plain values (`string`,
`number`, `boolean`, `Date`, `null`) or cell objects with `locked`, `bold`,
`format` (`general`, `date`, `datetime`, `text`) and `list` (a dropdown from
the given labels, or from a range of another sheet, with `listError` as the
refusal message). A sheet can be `protect`ed, `hidden` (a source of lists)
and keep its first rows frozen (`freezeRows`); `columnWidths` are in
characters. As in Excel, a cell is locked unless `locked: false`, so on a
protected sheet only those cells can be edited. `options.dateFormat` and
`dateTimeFormat` set the patterns of date cells (`dd/mm/yyyy`): the built-in
short date is shown US-style by OpenCalc.

Checked in OpenCalc 0.0.1 (2026-11-29): it enforces the sheet protection and
the list validations of such a workbook (locked cells and values outside the
list are refused with a message in the status bar) and reports the user's
edits through `cellsChanged`.

## Reading a workbook back (`xlsx-reader.ts`, `readWorkbook()`)

`readXlsx(bytes, { maxRows?, maxCols? })` (also exported by `nui.sh.litcomponents/spreadsheet`) returns the values of every sheet of
an `.xlsx` (hidden sheets included, in workbook order) as
`{ name, rows: (string | number | boolean | null)[][] }`: shared and inline
strings, numbers (dates come back as Excel serial numbers), booleans; error
cells are `null`, formulas give their cached value, styles are ignored. It
reads stored and deflated zip entries (`DecompressionStream("deflate-raw")`),
has no dependency and no DOM use, and ignores cells beyond 5000 rows or 200
columns by default; anything that is not an xlsx rejects with
`Not an xlsx file`. The element's `readWorkbook()` reads the editor's current
workbook with it (`save()` of OpenCalc): cells pasted into OpenCalc fire no
change event and bypass dropdown lists, so a host that turns the sheet into
data reads it whole and validates the values itself.
