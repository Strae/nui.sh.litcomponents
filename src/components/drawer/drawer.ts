import { unsafeCSS } from "lit";
import { base, define } from "../../core/nlc-element";
import type { TransitionName } from "../../core/transitions";
import { nlcModal } from "../modal/modal";
import modalStyles from "../modal/modal.scss?inline";
import styles from "./drawer.scss?inline";

/**
 * Side panel. Same API as `nlc-modal` (it extends it), sliding from an edge.
 *
 * Extra attributes: `position` (`left|right|top|bottom`, default `right`),
 * `size` (`xs..xl`, width for left/right, height for top/bottom; or `--nlc-drawer-size`).
 *
 * @slot - Body
 * @slot title / footer / icon / badge / meta / footer-start - As in `nlc-modal`
 * @csspart dialog / header / icon / heading / title / badge / meta / close / body / footer
 * @csspart footer-start / actions
 * @cssprop --nlc-drawer-size
 */
export class nlcDrawer extends nlcModal {
  static override styles = [base, unsafeCSS(modalStyles), unsafeCSS(styles)];
  static override properties = {
    ...nlcModal.properties,
    position: { reflect: true },
  };
  declare position: "left" | "right" | "top" | "bottom";

  constructor() {
    super();
    this.position = "right";
  }

  protected override willUpdate() {
    this.transition = `drawer-${this.position}` as TransitionName;
  }
}

define("nlc-drawer", nlcDrawer);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-drawer": nlcDrawer;
  }
}
