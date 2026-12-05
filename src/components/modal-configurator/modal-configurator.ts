import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { str } from "../../core/strings";
import "../modal/modal";
import {
  MODAL_LOOK_EVENT,
  storedModalLook,
  type nlcModal,
  type NlcModalLookChange,
} from "../modal/modal";
import "../paper-stack/paper-stack";
import "../slide-view/slide-view";
import type { NlcSlideDirection } from "../slide-view/slide-view";
import styles from "./modal-configurator.scss?inline";

/** One step of the stepper row of the header. */
export interface NlcConfiguratorStep {
  key: string;
  label: string;
  /** Shown after the label in brackets. */
  count?: number;
  disabled?: boolean;
}

/** One element of the breadcrumb on the right of the stepper row (the sub-pages of the section: list › detail). */
export interface NlcConfiguratorCrumb {
  label: string;
  /** With a key the crumb is a link (`nlc-crumb`); the last one is the current page. */
  key?: string;
}

/** Detail of `nlc-crumb`. */
export interface NlcConfiguratorCrumbSelect {
  key: string;
}

/** The look of the body: paper sheets (default) or flat metro tiles. */
export type NlcConfiguratorLook = "paper" | "metro";

/** Detail of `nlc-step`. */
export interface NlcConfiguratorStepSelect {
  key: string;
}

/**
 * **Modal configurator**: a large modal to configure something through a sequence of screens. Each change of screen
 * slides horizontally (`nlc-slide-view`): forward from the right, back from the left. Everything in the body slides:
 * only the header (with the stepper) and the footer stay, fixed, with the edge shadows of the workspace header and footer
 * (see `nlc-modal`). By default each screen sits on **paper** (`nlc-paper-stack`): the screen is on a sheet with nearly
 * square corners above two slightly rotated sheets, on a desk, and the stack moves with its screen. The sheet is as
 * tall as its screen (at least the desk) and the desk between header and footer scrolls it; a new screen starts at the
 * top. `plainView(view)` true: that
 * screen has no paper (an index of cards on the desk, or a screen that draws its own `nlc-paper-stack`, e.g. one per step of
 * its own slides). `flat`: no paper at all. Colors and fonts are theme tokens.
 *
 * **In a page** (`inline`): the configurator fills its container, without *Close* and the size switch; its sheets take
 * the whole width. In the `paper` look the page already lies on a sheet (the paper style of the workspace), so the
 * screens slide flat on it, without a desk or a second sheet; in `metro` they are tiles on the full-width workspace.
 *
 * The header has the icon, the title, badges and a line under it (slots), the host's own buttons (`header-actions`),
 * *Close* and the size switch of `nlc-modal`; with `steps` a second row is a stepper (one pill per step with its count, the
 * a dot with its number, the label and the count, a colored line joining the dots up to the current one, centered; it
 * scrolls horizontally when it does not fit) and on the right the `crumbs`, where the user is in the section (e.g.
 * *List › Detail*). The row shows when there are steps or crumbs. The modal is resizable on desktop (the size is saved per
 * `size-key`, see `nlc-modal`); full screen always wins, and on a phone (below 576px) the modal is always full screen
 * (`fullscreen="mobile"` of the inner `nlc-modal`), its commands wrapping under the title.
 *
 * The screens: `view` is the key of the current screen, `renderView(view)` its content, `direction` the slide of the
 * next change (`forward`, `back`, `none`). The screens of the sheet can read `--nlc-sheet-card-bg`,
 * `--nlc-sheet-card-radius`, `--nlc-sheet-card-shadow` and `--nlc-sheet-inner-bg` to look like wells on the paper.
 * Inside the body, `--nlc-configurator-gutter` is the side padding of the desk and `--nlc-paper-stack-min-height` the height
 * of the desk (a screen with its own paper slides can stretch to the edges with them).
 *
 * **Edge to edge in a page** (`inline` + `bleed`): the page gives the configurator its whole area (a workspace tab
 * without its own sheet, `bleed` of the workspace): the screens sit again on their paper on a desk (the workspace
 * body color, `--nlc-shell-workspace-bg`) as wide as the workspace's sheet (`--nlc-configurator-bleed-sheet-width`); the
 * stepper row is the band right under the page header, on its color (`--nlc-shell-header-bg`) and with the header's
 * shadow (with no header row and no stepper the desk itself starts under that shadow); the footer is the footer of
 * the page, as wide as it, and keeps its buttons above a floating command bar (`--nlc-configurator-bleed-footer-inset`).
 *
 * **Two looks** (`look`, reflected): `paper` (default, above) and `metro`, a flat Material / Metro style: square
 * corners, a colored band on top of the header, the screens on flat tiles
 * (no sheets under them, a light elevation) on a plain body, the steps as square tiles with the current one filled.
 * Screens that draw their own `nlc-paper-stack` follow (the stack reads `--nlc-paper-stack-*`). The look follows the
 * user's global page style, like every `nlc-modal` (`MODAL_LOOK_EVENT`).
 *
 * **Stand-alone use** (a wizard): `steps` (any number), `step` and `view` follow each other (the host moves both on
 * `nlc-step` and on its own Back / Next buttons in the `footer`), `stepper="false"` hides the stepper row, `paper="false"`
 * puts each screen on a single sheet instead of a stack; `renderView(view)` draws any content for that view.
 *
 * Attributes: `opened`, `flat`, `inline` (in the page, filling its container), `bleed` (with `inline`: the page's
 * whole area, own paper and chrome), `no-header` (no header row), `look`
 * (`paper` | `metro`), `paper` (default true), `stepper` (default true), `size-key` (default `configurator`),
 * `close-label`, `expand-label`, `shrink-label`, `steps-label`, `crumbs-label`. Properties: `view`, `renderView`, `plainView`, `direction`, `steps`, `step`,
 * `crumbs`, `expanded`, `mode` (read-only, reflected: `full` or `light`, see `nlc-modal`; a host can style its slotted
 * header and footer content with `nlc-modal-configurator[mode="light"]`).
 *
 * @slot icon - Icon of the header
 * @slot title - Title
 * @slot badge - Pills after the title
 * @slot meta - Line under the title
 * @slot header-actions - Buttons before *Close* and the size switch (e.g. a menu, icon and label)
 * @slot footer-start - Start of the footer (counters, notes)
 * @slot footer - Actions of the footer
 * @csspart steps / step / crumbs
 * @cssprop --nlc-configurator-sheet-width - Maximum width of the sheet (default 1240px; `100%` when `inline`)
 * @cssprop --nlc-configurator-desk-bg - Background of the body under the sheets
 * @fires nlc-crumb - A crumb with a key was clicked (`{ key }`)
 * @fires nlc-step - A step of the stepper was clicked (`{ key }`); the host changes `view`
 * @fires nlc-request-close - Close button, Esc, a click on the dark backdrop (cancelable: call `preventDefault()` to keep it open, e.g. unsaved
 *   changes)
 * @fires nlc-close - The modal closed
 */
export class nlcModalConfigurator extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    opened: { type: Boolean, reflect: true },
    flat: { type: Boolean, reflect: true },
    inline: { type: Boolean, reflect: true },
    bleed: { type: Boolean, reflect: true },
    noHeader: { type: Boolean, reflect: true, attribute: "no-header" },
    look: { reflect: true },
    paper: { converter: (v: string | null) => v !== "false" },
    stepper: { converter: (v: string | null) => v !== "false" },
    sizeKey: { attribute: "size-key" },
    closeLabel: { attribute: "close-label" },
    expandLabel: { attribute: "expand-label" },
    shrinkLabel: { attribute: "shrink-label" },
    stepsLabel: { attribute: "steps-label" },
    crumbsLabel: { attribute: "crumbs-label" },
    view: {},
    renderView: { attribute: false },
    plainView: { attribute: false },
    direction: {},
    steps: { attribute: false },
    step: {},
    crumbs: { attribute: false },
    expanded: { type: Boolean },
    mode: { reflect: true },
  };
  declare opened: boolean;
  declare flat: boolean;
  /**
   * In the page instead of over it (`nlc-modal` `inline`): the same header, steps, sliding screens and footer fill the
   * container, without the close command and the size switch (e.g. a workspace tab).
   */
  declare inline: boolean;
  /**
   * With `inline`: the configurator has the page's whole area (no sheet around it): its screens on their own paper, the
   * stepper row as the band under the page header, the footer as the page footer.
   */
  declare bleed: boolean;
  /**
   * Without the header row (icon, title, badges, actions): for a screen whose title is shown by the page around it
   * (`inline`, e.g. a workspace tab). The steps row, when there is one, stays.
   */
  declare noHeader: boolean;
  /** `paper` (default, or the user's page style): sheets of paper on a desk; `metro`: flat tiles. */
  declare look: NlcConfiguratorLook;
  /** The screens sit on a stack of paper (default); `false`: on a single sheet. */
  declare paper: boolean;
  /** The stepper row of the header (default true); `false`: the steps are not shown (the breadcrumb still is). */
  declare stepper: boolean;
  declare sizeKey: string;
  declare closeLabel: string;
  declare expandLabel: string;
  declare shrinkLabel: string;
  declare stepsLabel: string;
  declare crumbsLabel: string;
  declare view: string;
  declare renderView: (view: string) => unknown;
  /** True: that view has no paper (it sits on the desk, or draws its own `nlc-paper-stack`). */
  declare plainView: (view: string) => boolean;
  declare direction: NlcSlideDirection;
  declare steps: NlcConfiguratorStep[] | undefined;
  declare step: string | undefined;
  declare crumbs: NlcConfiguratorCrumb[] | undefined;
  /** Full screen. */
  declare expanded: boolean;
  /** `full` or `light` (read-only, reflected): the mode of the inner `nlc-modal` (narrow dialog: `light`). */
  declare mode: "full" | "light";

  constructor() {
    super();
    this.opened =
      this.flat =
      this.expanded =
      this.inline =
      this.bleed =
      this.noHeader =
        false;
    this.paper = this.stepper = true;
    this.mode = "full";
    this.look = storedModalLook() === "metro" ? "metro" : "paper";
    this.sizeKey = "configurator";
    this.closeLabel = str("close");
    this.expandLabel = str("expand");
    this.shrinkLabel = str("shrink");
    this.stepsLabel = str("steps");
    this.crumbsLabel = str("crumbs");
    this.view = "";
    this.renderView = () => nothing;
    this.plainView = () => false;
    this.direction = "forward";
  }

  get #modal() {
    return this.renderRoot.querySelector<nlcModal>("nlc-modal");
  }

  /** Opens the modal. */
  show() {
    this.opened = true;
  }

  /** Closes the modal (no `nlc-request-close`: the host already decided). */
  close() {
    this.#modal?.close();
  }

  /** Asks to close, like the close button: `nlc-request-close` first. */
  requestClose() {
    if (this.emit("nlc-request-close", { reason: "button" }, true))
      this.close();
  }

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener(MODAL_LOOK_EVENT, this.#onLook);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener(MODAL_LOOK_EVENT, this.#onLook);
  }

  /** The user's page style changed: follow it, like every modal. */
  #onLook = (e: Event) => {
    this.look =
      (e as CustomEvent<NlcModalLookChange>).detail.look === "metro"
        ? "metro"
        : "paper";
  };

  protected override updated(changed: PropertyValues) {
    this.toggleAttribute("data-flat", this.#flat);
    // the current step in view when the stepper scrolls
    if (changed.has("step"))
      this.renderRoot
        .querySelector<HTMLElement>('.step[aria-current="step"]')
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  #stepper() {
    const steps = this.stepper ? (this.steps ?? []) : [];
    const crumbs = this.crumbs ?? [];
    if (!steps.length && !crumbs.length) return nothing;
    const current = steps.findIndex((s) => s.key === this.step);
    return html`<div class="steps" part="steps">
      <nav class="track" aria-label=${this.stepsLabel}>
        <ol>
          ${steps.map(
            (s, i) =>
              html`${i ? html`<li class="line ${i <= current ? "done" : ""}" aria-hidden="true"></li>` : nothing}
                <li>
                  <button
                    type="button"
                    class="step ${i < current ? "done" : ""}"
                    part="step"
                    data-step=${s.key}
                    aria-current=${i === current ? "step" : "false"}
                    aria-disabled=${s.disabled ? "true" : "false"}
                    @click=${() => {
                      if (!s.disabled)
                        this.emit<NlcConfiguratorStepSelect>("nlc-step", {
                          key: s.key,
                        });
                    }}
                  >
                    <span class="n">${i + 1}</span>
                    <span class="label">${s.label}</span>
                    ${s.count !== undefined ? html`<span class="cnt">(${s.count})</span>` : nothing}
                  </button>
                </li>`,
          )}
        </ol>
      </nav>
      <div class="end">
        ${
          crumbs.length
            ? html`<nav
                class="crumbs"
                part="crumbs"
                aria-label=${this.crumbsLabel}
              >
                <ol>
                  ${crumbs.map((c, i) => {
                    const last = i === crumbs.length - 1;
                    return html`<li>
                      ${i ? html`<span class="sep" aria-hidden="true">›</span>` : nothing}
                      ${
                        c.key && !last
                          ? html`<button
                              type="button"
                              class="crumb"
                              data-crumb=${c.key}
                              @click=${() => this.emit<NlcConfiguratorCrumbSelect>("nlc-crumb", { key: c.key! })}
                            >
                              ${c.label}
                            </button>`
                          : html`<span
                              class="crumb ${last ? "here" : ""}"
                              aria-current=${last ? "page" : "false"}
                              >${c.label}</span
                            >`
                      }
                    </li>`;
                  })}
                </ol>
              </nav>`
            : nothing
        }
      </div>
    </div>`;
  }

  /** In a page in the `paper` look the page is already on a sheet: the screens slide flat on it (not `bleed`). */
  get #flat() {
    return this.flat || (this.inline && !this.bleed && this.look === "paper");
  }

  /** A screen: on its paper, or plain on the desk. */
  #renderScreen = (view: string) =>
    this.#flat || this.plainView(view)
      ? this.renderView(view)
      : html`<nlc-paper-stack ?single=${!this.paper}
          >${this.renderView(view)}</nlc-paper-stack
        >`;

  override render() {
    return html`<nlc-modal
      ?opened=${this.opened}
      ?inline=${this.inline}
      with-close-button=${this.inline ? "false" : "true"}
      .expanded=${this.expanded}
      ?data-steps=${!!((this.stepper && this.steps?.length) || this.crumbs?.length)}
      size=${this.sizeKey}
      look=${this.look === "metro" ? "metro" : "sheet"}
      sheet="false"
      fullscreen="mobile"
      hotkeys="false"
      close-label=${this.closeLabel}
      expand-label=${this.expandLabel}
      shrink-label=${this.shrinkLabel}
      @nlc-mode-change=${(e: CustomEvent<{ mode: "full" | "light" }>) => {
        this.mode = e.detail.mode;
      }}
      @nlc-expand=${(e: CustomEvent<{ expanded: boolean }>) => {
        e.stopPropagation();
        this.expanded = e.detail.expanded;
      }}
      @nlc-request-close=${(e: Event) => {
        // Esc: the host may keep it open (unsaved changes)
        if (e.target !== e.currentTarget) return;
        e.stopPropagation();
        if (!this.emit("nlc-request-close", (e as CustomEvent).detail, true))
          e.preventDefault();
      }}
      @nlc-close=${(e: Event) => {
        if (e.target !== e.currentTarget) return;
        e.stopPropagation();
        this.opened = false;
        this.expanded = false;
        this.emit("nlc-close");
      }}
      @nlc-open=${(e: Event) => e.stopPropagation()}
    >
      <slot name="icon" slot="icon"></slot>
      <slot name="title" slot="title"></slot>
      <slot name="badge" slot="badge"></slot>
      <slot name="meta" slot="meta"></slot>
      <div slot="header-actions" class="hactions">
        <slot name="header-actions"></slot>
      </div>
      ${(this.stepper && this.steps?.length) || this.crumbs?.length ? html`<div slot="subheader" class="sub">${this.#stepper()}</div>` : nothing}
      <nlc-slide-view
        .view=${this.view}
        .direction=${this.direction}
        .renderView=${(view: string) => this.#renderScreen(view)}
      ></nlc-slide-view>
      <slot name="footer-start" slot="footer-start"></slot>
      <slot name="footer" slot="footer"></slot>
    </nlc-modal>`;
  }
}

define("nlc-modal-configurator", nlcModalConfigurator);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-modal-configurator": nlcModalConfigurator;
  }
}
