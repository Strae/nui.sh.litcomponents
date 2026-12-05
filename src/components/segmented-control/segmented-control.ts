import { html, unsafeCSS, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { base, define, nextId } from "../../core/nlc-element";
import { nlcFormControl } from "../../core/form-control";
import styles from "./segmented-control.scss?inline";

export type SegmentItem =
  string | { value: string; label?: string; disabled?: boolean };

/**
 * Segmented control (toggle group): one choice among a few, with an animated indicator.
 * Built on native radio inputs (keyboard arrows, form submission).
 *
 * Attributes: `data` (JSON array of strings or `{ value, label, disabled }`), `value`,
 * `name`, `color` (colored indicator), `size`, `radius`, `full-width`,
 * `orientation` (`horizontal|vertical`), `disabled`, `readonly`.
 *
 * @csspart track / indicator / label
 * @cssprop --nlc-segmented-control-bg / --nlc-segmented-control-indicator / --nlc-segmented-control-radius
 * @fires change / input
 */
export class nlcSegmentedControl extends nlcFormControl {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    ...nlcFormControl.properties,
    data: { type: Array },
    orientation: { reflect: true },
  };
  declare data: SegmentItem[];
  declare orientation: "horizontal" | "vertical";

  #group = nextId("nlc-seg");
  #ro = new ResizeObserver(() => this.#moveIndicator());

  constructor() {
    super();
    this.data = [];
    this.orientation = "horizontal";
    this.internals.role = "radiogroup";
    // First paint without animating the indicator from 0.
    this.setAttribute("data-no-transition", "");
  }

  get #items() {
    return this.data.map((d) =>
      typeof d === "string" ? { value: d, label: d, disabled: false } : d,
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this.value && this.data.length) this.value = this.#items[0]!.value;
    this.#ro.observe(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#ro.disconnect();
  }

  /** Moves the sliding indicator under the checked option's label (hidden when none is checked). */
  #moveIndicator() {
    const label = this.renderRoot.querySelector<HTMLElement>(
      "input:checked + label",
    );
    const track = this.renderRoot.querySelector<HTMLElement>(".track");
    if (!track) return;
    if (!label) return track.style.setProperty("--_w", "0");
    track.style.setProperty("--_x", `${label.offsetLeft}px`);
    track.style.setProperty("--_y", `${label.offsetTop}px`);
    track.style.setProperty("--_w", `${label.offsetWidth}px`);
    track.style.setProperty("--_ih", `${label.offsetHeight}px`);
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.#moveIndicator();
    if (this.hasAttribute("data-no-transition"))
      requestAnimationFrame(() => this.removeAttribute("data-no-transition"));
    this.internals.ariaLabel = this.label || null;
  }

  override render() {
    return html`<div class="track" part="track">
      <span class="indicator" part="indicator"></span>
      ${this.#items.map(
        (item, i) =>
          html`<div class="item">
            <input
              type="radio"
              id=${`${this.#group}-${i}`}
              name=${this.#group}
              .value=${item.value}
              .checked=${live(item.value === this.value)}
              ?disabled=${this.disabled || !!item.disabled}
              @change=${(e: Event) => {
                if (this.readonly) {
                  (e.target as HTMLInputElement).checked = false;
                  return this.requestUpdate();
                }
                this.commit(item.value, true);
              }}
            /><label part="label" for=${`${this.#group}-${i}`}
              >${item.label ?? item.value}</label
            >
          </div>`,
      )}
    </div>`;
  }
}

define("nlc-segmented-control", nlcSegmentedControl);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-segmented-control": nlcSegmentedControl;
  }
}
