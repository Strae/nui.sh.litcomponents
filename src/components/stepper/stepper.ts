import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { iconCheck } from "../../core/icons";
import styles from "./stepper.scss?inline";
import stepStyles from "./step.scss?inline";

/**
 * A step of `nlc-stepper`. Its children are the content shown while it is active.
 *
 * Attributes: `label`, `description`, `loading`, `error`, `disabled`
 * (state/index are managed by the stepper).
 *
 * @slot - Step content (shown in the stepper when active)
 * @slot icon - Custom icon (default: step number)
 * @slot completed-icon - Icon when completed (default: check)
 * @csspart icon / label / description
 */
export class nlcStep extends nlcElement {
  static override styles = [base, unsafeCSS(stepStyles)];
  static override properties = {
    label: {},
    description: {},
    loading: { type: Boolean, reflect: true },
    error: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    index: { type: Number, attribute: false },
    state: { attribute: false },
  };
  declare label: string;
  declare description: string;
  declare loading: boolean;
  declare error: boolean;
  declare disabled: boolean;
  declare index: number;
  declare state: "inactive" | "progress" | "completed";

  constructor() {
    super();
    this.label = this.description = "";
    this.loading = this.error = this.disabled = false;
    this.index = 0;
    this.state = "inactive";
  }

  override willUpdate() {
    this.setAttribute("data-state", this.state);
    this.toggleAttribute("data-error", this.error);
    if (this.state === "progress") this.setAttribute("aria-current", "step");
    else this.removeAttribute("aria-current");
  }

  override render() {
    const icon = this.loading
      ? html`<span class="spinner"></span>`
      : this.state === "completed"
        ? html`<slot name="completed-icon">${iconCheck}</slot>`
        : html`<slot name="icon">${this.index + 1}</slot>`;
    return html`<span part="icon">${icon}</span>
      <span class="body">
        ${this.label ? html`<span part="label">${this.label}</span>` : nothing}
        ${
          this.description
            ? html`<span part="description">${this.description}</span>`
            : nothing
        }
      </span>`;
  }
}

/**
 * Multi-step progress. Mobile first: steps are stacked vertically on small screens and
 * laid out horizontally from 576px (unless `orientation="vertical"`).
 * The active step's children are shown below the steps; children with
 * `slot="completed"` are shown when every step is done (`active` = number of steps).
 *
 * Attributes: `active` (0-based), `orientation`, `color`, `allow-step-click`
 * (go back by clicking completed steps; default true), `free-navigation` (every step that is not
 * `disabled` can be clicked, also the ones after the active step: for data that already exists).
 *
 * @slot - `nlc-step` elements
 * @slot completed - Content after the last step
 * @csspart steps / separator / content
 * @cssprop --nlc-stepper-icon-size / --nlc-accent
 * @fires change - `detail: { active }` when a step is clicked
 */
export class nlcStepper extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    active: { type: Number, reflect: true },
    orientation: { reflect: true },
    allowStepClick: {
      attribute: "allow-step-click",
      converter: (v: string | null) => v !== "false",
    },
    freeNavigation: { type: Boolean, attribute: "free-navigation" },
  };
  declare active: number;
  declare orientation: "horizontal" | "vertical";
  declare allowStepClick: boolean;
  declare freeNavigation: boolean;

  constructor() {
    super();
    this.active = 0;
    this.orientation = "horizontal";
    this.allowStepClick = true;
    this.freeNavigation = false;
    this.addEventListener("click", (e) => this.#activate(e));
    this.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") this.#activate(e);
    });
  }

  /** The direct `nlc-step` children. */
  get steps() {
    return Array.from(this.querySelectorAll<nlcStep>(":scope > nlc-step"));
  }

  /** Next step; past the last one `active === steps.length` shows the `completed` slot. */
  next() {
    this.active = Math.min(this.active + 1, this.steps.length);
  }

  /** Previous step (stops at the first). */
  prev() {
    this.active = Math.max(this.active - 1, 0);
  }

  /** Click / Enter on a clickable (completed) step makes it active and fires `change`. */
  #activate(e: Event) {
    const step = (e.target as Element).closest?.("nlc-step") as nlcStep | null;
    if (!step || !step.hasAttribute("data-clickable")) return;
    e.preventDefault();
    this.active = step.index;
    this.emit("change", { active: this.active });
  }

  /**
   * Derives each step's index and state (completed / progress / inactive) from `active`;
   * with `allow-step-click`, completed steps (every other step with `free-navigation`) become focusable buttons.
   */
  protected override updated(_: PropertyValues) {
    const color = this.getAttribute("color");
    this.steps.forEach((step, i) => {
      step.index = i;
      step.state =
        i < this.active
          ? "completed"
          : i === this.active
            ? "progress"
            : "inactive";
      if (color && !step.hasAttribute("color"))
        step.setAttribute("color", color);
      const clickable =
        this.allowStepClick &&
        !step.disabled &&
        i !== this.active &&
        (this.freeNavigation || i < this.active);
      step.toggleAttribute("data-clickable", clickable);
      step.tabIndex = clickable ? 0 : -1;
      step.setAttribute("role", clickable ? "button" : "listitem");
    });
  }

  override render() {
    const steps = this.steps;
    const done = this.active >= steps.length;
    const activeStep = steps[this.active];
    return html`<div part="steps" role="list">
        ${steps.map(
          (_, i) =>
            html`${
                i > 0
                  ? html`<span
                      class="separator"
                      part="separator"
                      ?data-done=${i <= this.active}
                    ></span>`
                  : nothing
              }<slot name=${`step-${i}`}></slot>`,
        )}
      </div>
      <div part="content">
        ${
          done
            ? html`<slot name="completed"></slot>`
            : activeStep
              ? html`<slot name="active-content"></slot>`
              : nothing
        }
      </div>
      <slot hidden @slotchange=${() => this.#assign()}></slot>`;
  }

  // Steps go into positional slots so separators can be interleaved.
  #assign() {
    this.steps.forEach((s, i) => (s.slot = `step-${i}`));
    this.requestUpdate();
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#assign();
  }

  // The active step's content (its unslotted children) is moved into the stepper's
  // `active-content` slot, and returned to its step when another step becomes active.
  #moved = new Map<Element, nlcStep>();
  #movedFor = -1;

  protected override willUpdate() {
    if (this.#movedFor === this.active) return;
    this.#movedFor = this.active;
    for (const [el, owner] of this.#moved) {
      el.removeAttribute("slot");
      owner.append(el);
    }
    this.#moved.clear();
    const step = this.steps[this.active];
    if (!step) return;
    for (const child of Array.from(step.children)) {
      if (child.slot) continue;
      this.#moved.set(child, step);
      child.slot = "active-content";
      this.append(child);
    }
  }
}
define("nlc-stepper", nlcStepper);
define("nlc-step", nlcStep);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-stepper": nlcStepper;
    "nlc-step": nlcStep;
  }
}
