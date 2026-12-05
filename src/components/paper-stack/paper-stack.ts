import PaperStackScss from "./paper-stack.scss?inline";
import { LitElement, html, unsafeCSS } from "lit";
import { define } from "../../core/nlc-element";

/**
 * A **stack of paper sheets**: the content sits on a sheet with nearly square corners above two slightly rotated
 * sheets, the whole stack moves as one (the screens of `nlc-modal-configurator` slide with their paper). The sheet is
 * as tall as its content, at least `--nlc-paper-stack-min-height`. Colors are theme tokens.
 *
 * The content can read `--nlc-sheet-card-bg`, `--nlc-sheet-card-radius`, `--nlc-sheet-card-shadow` and
 * `--nlc-sheet-inner-bg` to look like wells on the paper.
 *
 * @slot - The content of the sheet
 * @csspart sheet - The top sheet
 * @cssprop --nlc-paper-stack-width - Maximum width of the stack (default `--nlc-configurator-sheet-width`, 1240px)
 * @cssprop --nlc-paper-stack-min-height - Minimum height of the sheet (default 0)
 * @cssprop --nlc-paper-stack-padding - Padding of the sheet (default `2rem 2.25rem 2.5rem`)
 * @cssprop --nlc-paper-stack-backs - `none` hides the two sheets under the top one (default `block`)
 * @cssprop --nlc-paper-stack-radius - Corners of the sheet (default 4px)
 * @cssprop --nlc-paper-stack-border - Border of the sheet (default 1px in the border color)
 * @cssprop --nlc-paper-stack-shadow - Shadow of the sheet
 * @cssprop --nlc-paper-stack-bg - Background of the sheet (default the card color)
 *
 * `--nlc-paper-stack-card-bg`, `--nlc-paper-stack-card-radius` and `--nlc-paper-stack-card-shadow` set the
 * `--nlc-sheet-card-*` the content reads. Inherited from an ancestor, these turn the paper into another surface (the `metro` look of
 * `nlc-modal-configurator`: a flat tile without the sheets under it).
 *
 * Attribute `single`: only the sheet, without the two sheets under it (the default body of `nlc-modal`).
 */
export class nlcPaperStack extends LitElement {
  static override styles = unsafeCSS(PaperStackScss);

  static override properties = { single: { type: Boolean, reflect: true } };
  declare single: boolean;

  constructor() {
    super();
    this.single = false;
  }

  override render() {
    return html`<i class="back b1" aria-hidden="true"></i
      ><i class="back b2" aria-hidden="true"></i>
      <div class="sheet" part="sheet"><slot></slot></div>`;
  }
}

define("nlc-paper-stack", nlcPaperStack);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-paper-stack": nlcPaperStack;
  }
}
