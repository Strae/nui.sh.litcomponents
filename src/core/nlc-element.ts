import { LitElement, unsafeCSS, type CSSResultGroup } from "lit";
import { createTheme, hasAppliedTheme } from "../theme/create-theme";
import { fromTweakcn } from "../theme/from-tweakcn";
import { defaultCatalogTheme } from "../theme/default-theme";
import baseStyles from "../styles/base.scss?inline";

export const base = unsafeCSS(baseStyles);

/**
 * Base class for every nlc component.
 * - Theming is done through CSS custom properties, which cross shadow boundaries.
 * - If the app never called `createTheme().apply()`, the default theme is applied lazily.
 */
export class nlcElement extends LitElement {
  static override styles: CSSResultGroup = base;

  override connectedCallback() {
    if (!hasAppliedTheme())
      createTheme(fromTweakcn(defaultCatalogTheme.cssVars)).apply();
    super.connectedCallback();
  }

  /** Dispatches a composed, bubbling `CustomEvent`. */
  protected emit<T>(name: string, detail?: T, cancelable = false) {
    return this.dispatchEvent(
      new CustomEvent(name, {
        detail,
        bubbles: true,
        composed: true,
        cancelable,
      }),
    );
  }

  /** True if a light-DOM child is assigned to the given slot name. */
  protected hasSlot(name: string) {
    return !!this.querySelector(`:scope > [slot="${name}"]`);
  }
}

/** Registers a custom element once (safe with multiple bundles / HMR). */
export function define(tag: string, ctor: CustomElementConstructor) {
  if (!customElements.get(tag)) customElements.define(tag, ctor);
}

let uid = 0;
/** Unique ids for ARIA wiring inside shadow roots (a page-wide counter, never reused). */
export const nextId = (prefix = "nlc") => `${prefix}-${++uid}`;

// Default strings live with the base class, in the runtime chunk every component loads,
// instead of a separate chunk paid by each component that shows one.
/**
 * Default user-facing strings of the components (English, mostly accessible names).
 * Translate them once per app with `setStrings()` before the components are created
 * (e.g. `setStrings(itStrings)`), or per instance with the component's label attributes
 * and slots, which always win.
 */
const strings = {
  close: "Close",
  clear: "Clear",
  loading: "Loading",
  remove: "Remove",
  removeFile: "Remove file",
  copy: "Copy",
  copied: "Copied",
  nothingFound: "Nothing found",
  notifications: "Notifications",
  pagination: "Pagination",
  firstPage: "First page",
  previousPage: "Previous page",
  nextPage: "Next page",
  lastPage: "Last page",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previous: "Previous",
  next: "Next",
  calendar: "Calendar",
  increment: "Increment",
  decrement: "Decrement",
  resize: "Resize",
  sizeMode: "Window size: full screen or resizable",
  scrollBackward: "Scroll backward",
  scrollForward: "Scroll forward",
  showPassword: "Show password",
  hidePassword: "Hide password",
  showFullPath: "Show the full path",
  diagramZoomControls: "Diagram zoom",
  diagramZoomIn: "Zoom in",
  diagramZoomOut: "Zoom out",
  diagramResetZoom: "Reset zoom",
  diagramFit: "Fit to canvas",
  diagramFitExit: "Exit fit to canvas",
  showMore: "Show more",
  showLess: "Show less",
  format: "Format",
  invalidJson: "Invalid JSON",
  expectedJsonObject: "A JSON object is required",
  expectedJsonArray: "A JSON array is required",
  plainJsonEditor: "Plain text",
  codeJsonEditor: "Code editor",
  jsonInsertValue: "Insert value",
  jsonInsertConfirm: "Insert",
  jsonInsertCancel: "Cancel",
  jsonInsertPath: "Value to insert",
  jsonInsertWhere:
    "Place the cursor on a value (after a colon or inside a string), then insert.",
  jsonIssues: "To check",
  jsonIssueUnknownKey: "{path}: the key «{detail}» is not expected here",
  jsonIssueType: "{path}: expected {detail}",
  jsonIssueRequired: "{path}: «{detail}» is required",
  jsonIssueEnum: "{path}: allowed values: {detail}",
  invalidColor: "Invalid color",
  saturationValue: "Saturation and brightness",
  pickScreenColor: "Pick a color from the screen",
  tourNext: "Next",
  tourPrev: "Back",
  tourDone: "Done",
  tourSkip: "Skip",
  tokenInsert: "Insert value",
  tokenManualText: "Manual text",
  tokenCreateHere: "+ New key here: {key}",
  tokenUse: "Use “{path}”",
  tokenUnknown:
    "The shape of this value is not known: type the name and press Enter.",
  tokenNoMatch: "No value matches.",
  tokenNoOptions: "No options available: there is nothing to choose here yet.",
  tokenNoMoreOptions:
    "No other options available: everything here is already chosen.",
  tokenNoOptionsShort: "No options available",
  tokenNoOptionsFree: "No suggestions: type the value.",
  tokenNextLevel: "pick the next level",
  tokenCut: "Cut the path at {path}",
  tokenRemove: "Remove {path}",
  schemaExample: "Example",
  schemaMissing: "Required: {keys}",
  schemaKey: "Key",
  schemaValue: "Value",
  schemaRemove: "Remove",
  schemaAdd: "Add",
  schemaUp: "Move up",
  schemaDown: "Move down",
  schemaTagsHelp: "Type a value and press Enter.",
  tokenNotFound:
    "Data not found: {paths}. Check the name, or keep it if it is written while running.",
  tokenNotFoundOne: "This data is not in the tree",
  tokenEditRaw: "Edit the expression",
  tokenText: "Text",
  tokenPick: "Pick a value…",
  tokenFilter: "type to filter",
  tokenMenuOpen: "Suggestions are available",
  tokenTypeText: "text",
  tokenTypeNumber: "number",
  tokenTypeDate: "date",
  tokenTypeBool: "yes/no",
  tokenTypeChoice: "choice",
  tokenTypeList: "list",
  tokenTypeRecord: "record",
  tokenDeepMatches: "Further down",
  richTextLabel: "Text",
  richTextToolbar: "Formatting",
  richTextBlock: "Text style",
  richTextParagraph: "Paragraph",
  richTextHeading: "Heading",
  richTextBold: "Bold (Ctrl+B)",
  richTextItalic: "Italic (Ctrl+I)",
  richTextUnderline: "Underline (Ctrl+U)",
  richTextStrike: "Strikethrough",
  richTextBullets: "Bulleted list",
  richTextNumbers: "Numbered list",
  richTextAlignLeft: "Align left",
  richTextAlignCenter: "Center",
  richTextAlignRight: "Align right",
  richTextAlignJustify: "Justify",
  richTextLink: "Link",
  richTextLinkPrompt: "Link address (https: or mailto:), empty to remove it",
  richTextQuote: "Quote",
  richTextRule: "Horizontal line",
  richTextClear: "Clear formatting",
  richTextInsertVariable: "Insert a value ({{)",
  richTextVariable: "Value",
  richTextUndo: "Undo (Ctrl+Z)",
  richTextRedo: "Redo (Ctrl+Y)",
  richTextLoading: "Loading the editor…",
  richTextFallback: "if empty",
  richTextCommands: "Commands (/)",
  // nlc-data-table: {placeholders} are replaced by the component.
  dtSearch: "Search",
  dtAdvanced: "Advanced search",
  dtClearFilters: "Clear filters",
  dtColumns: "Columns",
  dtGroupBy: "Group by",
  dtReload: "Reload data",
  dtRefresh: "Refresh",
  dtNoGrouping: "No grouping",
  dtGranularity: "Interval",
  dtThenBy: "Then by",
  dtGroupTotal: "Total {group}",
  dtDensity: "Density",
  dtCompact: "Compact",
  dtNormal: "Normal",
  dtComfortable: "Comfortable",
  dtRowsPerPage: "Rows per page",
  dtRange: "{from}–{to} of {total}",
  dtAll: "All",
  dtSelected: "{count} selected",
  dtClearSelection: "Clear selection",
  dtSelectAll: "Select all rows on the page",
  dtSelectRow: "Select row",
  dtRowActions: "Row actions",
  dtEmpty: "No results",
  dtError: "The data could not be loaded",
  dtRetry: "Retry",
  dtPageTotal: "Page total",
  dtTotal: "Total",
  dtVisible: "Visible",
  dtPin: "Pin",
  dtPinStart: "Start",
  dtPinEnd: "End",
  dtMoveUp: "Move up",
  dtMoveDown: "Move down",
  dtOptions: "Options",
  dtResults: "{total} results",
  dtSearchPlaceholder: "Search…",
  dtColumnParts: "Values of {column}",
  entityItemsAdd: "Add item",
  entityItemsEdit: "Edit",
  entityItemsDelete: "Delete",
  entityItemsMoveUp: "Move up",
  entityItemsMoveDown: "Move down",
  entityItemsMoveTo: "Move to group: {group}",
  entityItemsDrag: "Drag to move",
  entityItemsInclude: "Include",
  entityItemsAddToGroup: "Add item",
  entityItemsOptions: "Options",
  entityItemsEditGroup: "Edit group",
  entityItemsSummary: "Summary by group",
  entityItemsTaxable: "Taxable amount",
  entityItemsTax: "VAT",
  entityItemsTotal: "Total",
  entityItemsNoGroup: "No group",
  entityItemsAddGroup: "Add group",
  entityItemsGroupOne: "{n} group",
  entityItemsGroupMany: "{n} groups",
  entityItemsItemOne: "{n} item",
  entityItemsItemMany: "{n} items",
  entityItemsSubtotal: "Subtotal {group}",
  entityItemsSetAll: "Set {column} on every row",
  entityItemsAllRows: "All",
  entityItemsGroup: "Group",
  tabsScrollStart: "Show previous tabs",
  tabsScrollEnd: "Show more tabs",
  dtSummary: "Summary",
  dtReset: "Reset",
  dtAny: "Any",
  dtYes: "Yes",
  dtNo: "No",
  dtFrom: "From",
  dtTo: "To",
  dtMin: "Min",
  dtMax: "Max",
  dtEmptyGroup: "(empty)",
  dtExpandGroup: "Open group",
  dtCollapseGroup: "Close group",
  dtExpandRow: "Show details",
  dtCollapseRow: "Hide details",
  dtWeekLabel: "W{week} {year}",
  dtQuarterLabel: "Q{quarter} {year}",
  dtSum: "Sum",
  dtAvg: "Average",
  dtMinimum: "Minimum",
  dtMaximum: "Maximum",
  dtCount: "Count",
  dtDistinct: "Distinct values",
  dtNone: "None",
  dtDay: "Day",
  dtWeek: "Week",
  dtMonth: "Month",
  dtQuarter: "Quarter",
  dtYear: "Year",
  dtRangeMode: "Range",
  // nlc-condition-builder, nlc-carousel, nlc-confirm-bar
  condAddRow: "Add condition",
  condRemoveRow: "Remove",
  condVariable: "Data to check",
  condOperator: "Operator",
  condValue: "Value",
  condValues: "Values (one or more)",
  condJoin: "When",
  condJoinAnd: "all conditions are true",
  condJoinOr: "at least one condition is true",
  condAsText: "Write as text",
  condAsBuilder: "Use the builder",
  condUnknown:
    "This condition was written by hand and the builder does not know it: it stays as text. You can start again with the builder (the current condition is lost).",
  condRestart: "Start again with the builder",
  condPreview: "Generated condition",
  condEmpty: "No condition yet: add one.",
  condOpEq: "equals",
  condOpNe: "is not equal to",
  condOpGt: "is greater than",
  condOpGte: "is greater than or equal to",
  condOpLt: "is less than",
  condOpLte: "is less than or equal to",
  condOpIn: "is one of",
  condOpNotIn: "is none of",
  condOpContains: "contains the text",
  condOpExists: "is present",
  condOpEmpty: "is empty or missing",
  condErrPath:
    "Pick a value from the list or write a valid path (e.g. context.quote.total).",
  condErrValue: "Enter the value.",
  condErrValues: "Enter at least one value.",
  condErrNumber: "This operator compares numbers: enter a number.",
  condPathPlaceholder: "Pick a value…",
  condValuePlaceholder: "Type the value",
  condKindNumber: "number",
  condKindText: "text",
  condKindBool: "true/false",
  condAddGroup: "Add group",
  condRemoveGroup: "Remove group",
  condGroup: "Group",
  condFn: "Function",
  condFnNone: "none",
  condFnCount: "how many",
  condFnLength: "length of",
  condFnSum: "sum of",
  condFnMax: "highest of",
  condFnMin: "lowest of",
  condFnNumber: "as a number",
  condFnString: "as text",
  condFnLowercase: "lower case",
  condFnUppercase: "upper case",
  condFnTrim: "without spaces",
  condUseRef: "Compare with other data",
  condUseValue: "Compare with a value",
  condRef: "Other data",
  condErrRef: "Pick the data to compare with.",
  condErrFn: "A function works only with comparisons (equals, greater than…).",
  carouselPrevious: "Previous items",
  carouselNext: "Next items",
  confirmMissing: "To confirm you still need to:",
  confirmConfirm: "Confirm",
  confirmCancel: "Cancel",
  confirmClose: "Close",
  // nlc-legend
  legendTitle: "Legend",
  legendEntity: "Entity type",
  legendField: "Field",
  legendValue: "Value / type",
  legendRule: "Rule / operator",
  legendSystem: "System / page",
  // nlc-nav-link
  navToggle: "Show or hide the items under {label}",
  // nlc-modal-configurator
  expand: "Expand to full screen",
  shrink: "Restore the size",
  steps: "Steps",
  crumbs: "Where you are in the section",
  formTabsReload: "Reload {label}",
  spreadsheetFullscreen: "Full screen",
  spreadsheetExitFullscreen: "Exit full screen",
  spreadsheetError: "The spreadsheet could not be opened.",
  filePreviewUnsupported: "Preview is not available for this file type.",
  filePreviewTooLarge: "This file is too large to preview.",
  filePreviewDownload: "Download file",
  filePreviewUnavailable: "This file is not available yet.",
  fileStatusPendingScan: "Security check pending.",
  fileStatusRejected: "This file was rejected.",
  fileStatusInfected: "This file is blocked.",
  fileStatusScanFailed: "Security check failed.",
  filePreviewLabel: "File preview",
  filePreviewScanSkipped: "Antivirus scanning was skipped for this file.",
};

export type NlcStrings = typeof strings;

/** The English defaults, e.g. to switch back after `setStrings(itStrings)`. */
export const enStrings: Readonly<NlcStrings> = Object.freeze({ ...strings });

/** Overrides some or all default strings, for every component created afterwards. */
export function setStrings(overrides: Partial<NlcStrings>) {
  Object.assign(strings, overrides);
}

/** Current value of a default string. */
export const str = (key: keyof NlcStrings): string => strings[key];
