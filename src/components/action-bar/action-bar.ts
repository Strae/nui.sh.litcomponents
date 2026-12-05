import ActionBarScss from "./action-bar.scss?inline";
import { html, nothing, type PropertyValues, unsafeCSS } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { runTransition } from "../../core/transitions";

/**
 * Bar of actions, in three variants:
 * - `floating` (default): bulk actions at the bottom of the viewport (e.g. when table rows
 *   are selected), shown with `opened`. Mobile first: full width with safe-area padding on
 *   phones, a centered pill from 576px.
 * - `sticky`: page subheader sticking under the app header (title and meta in `label`,
 *   actions at the end), always visible.
 * - `footer`: actions at the end of a modal or form (totals or notes in `label`), always
 *   visible.
 *
 * Attributes: `variant` (`floating|sticky|footer`), `opened` (floating), `label` (e.g.
 * "3 selected"), `position` (`fixed|absolute`, floating), `segmented` (the actions are
 * joined into one segmented group, as in a toolbar).
 *
 * @slot - Actions (buttons)
 * @slot label - Label content (overrides `label`): title, meta, totals
 * @csspart bar / label / actions
 * @cssprop --nlc-action-bar-offset / --nlc-action-bar-bg / --nlc-action-bar-color
 * @cssprop --nlc-action-bar-sticky-top - Offset of the `sticky` variant (e.g. header height)
 */
export class nlcActionBar extends nlcElement {
  static override styles = unsafeCSS(ActionBarScss);
  static override properties = {
    opened: { type: Boolean, reflect: true },
    label: {},
    variant: { reflect: true },
  };
  declare opened: boolean;
  declare label: string;
  declare variant: "floating" | "sticky" | "footer";

  constructor() {
    super();
    this.opened = false;
    this.label = "";
    this.variant = "floating";
  }

  /** Floating variant only: slides the bar in / out when `opened` toggles (`data-closing` during the exit). */
  protected override async updated(changed: PropertyValues) {
    if (this.variant !== "floating") return;
    if (!changed.has("opened") || changed.get("opened") === undefined) return;
    const bar = this.renderRoot.querySelector("[part=bar]");
    if (!bar) return;
    if (this.opened) await runTransition(bar, "slide-up", "in");
    else {
      this.setAttribute("data-closing", "");
      await runTransition(bar, "slide-up", "out");
      this.removeAttribute("data-closing");
    }
  }

  override render() {
    return html`<div
      part="bar"
      role="toolbar"
      aria-label=${this.label || nothing}
    >
      <span part="label" aria-live="polite"
        ><slot name="label">${this.label}</slot></span
      >
      <div part="actions"><slot></slot></div>
    </div>`;
  }
}

define("nlc-action-bar", nlcActionBar);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-action-bar": nlcActionBar;
  }
}
