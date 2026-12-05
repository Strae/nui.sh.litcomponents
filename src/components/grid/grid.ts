import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./grid.scss?inline";
import colStyles from "./grid-col.scss?inline";

/**
 * CSS grid with a column count (default 12). Mobile first & responsive.
 *
 * - With `nlc-grid-col` children: 12-column layout using `span` / `offset`.
 * - With plain children: each child is a cell, e.g. `cols="1" cols-sm="2" cols-lg="4"`
 *   at each breakpoint.
 *
 * Attributes: `cols` (1–12, responsive `cols-sm..xl`), `gap` (responsive `gap-sm..xl`),
 * `align`, plus Box style props.
 *
 * @slot - Grid cells
 */
export class nlcGrid extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override render() {
    return html`<slot></slot>`;
  }
}

/**
 * Grid column. Attributes: `span` (1–12 | `full`) and `offset` (1–11),
 * each with responsive variants `span-sm..xl`, `offset-sm..xl`.
 *
 * @slot - Content
 */
export class nlcGridCol extends nlcElement {
  static override styles = [base, unsafeCSS(colStyles)];

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-grid", nlcGrid);
define("nlc-grid-col", nlcGridCol);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-grid": nlcGrid;
    "nlc-grid-col": nlcGridCol;
  }
}
