import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import styles from "./app-bar.scss?inline";

const REGIONS = ["start", "breadcrumb", "tabs", "search", "actions", "avatar"];

/**
 * Top application bar / toolbar: a horizontal flex row with theme surface.
 * Use it in the `header` slot of `nlc-app-shell`, or standalone.
 *
 * Regions, in order: `start` (burger, logo), `breadcrumb` (title or breadcrumbs, takes
 * the free space), `tabs` (header tabs, full height), the default slot, then pushed to the
 * end `search`, `actions` (icon buttons cluster) and `avatar` (user menu). Empty regions
 * take no space; content in the default slot alone keeps working as a plain flex row.
 * Below `md` the `search` and `tabs` regions are hidden unless `mobile-regions` lists them
 * (e.g. `mobile-regions="search"`).
 *
 * Attributes: `position` (`static|sticky|fixed`), `variant` (`default|filled|
 * transparent|blur`), `color` (filled), `shadow` (`xs..xl`), `mobile-regions`.
 *
 * @slot - Toolbar content (logo, title, actions). Use a `flex: 1` spacer to push items.
 * @slot start / breadcrumb / tabs / search / actions / avatar - Toolbar regions
 * @csspart toolbar
 * @csspart start / breadcrumb / tabs / search / actions / avatar - Region wrappers
 * @cssprop --nlc-app-bar-height / --nlc-app-bar-min-height (56px) / --nlc-app-bar-bg
 * @cssprop --nlc-app-bar-padding / --nlc-app-bar-gap
 */
export class nlcAppBar extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "banner");
  }

  override willUpdate() {
    for (const name of REGIONS)
      this.toggleAttribute(`data-has-${name}`, this.hasSlot(name));
  }

  override render() {
    const changed = () => this.requestUpdate();
    const region = (name: string) =>
      html`<div part=${name}>
        <slot name=${name} @slotchange=${changed}></slot>
      </div>`;
    return html`<div part="toolbar">
      ${region("start")}${region("breadcrumb")}${region("tabs")}
      <slot></slot>
      ${region("search")}${region("actions")}${region("avatar")}
    </div>`;
  }
}

define("nlc-app-bar", nlcAppBar);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-app-bar": nlcAppBar;
  }
}
