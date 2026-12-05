import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { FocusTrapController } from "../../core/focus";
import { computePosition, type Placement } from "../../core/position";
import { runTransition } from "../../core/transitions";
import styles from "./tour.scss?inline";
import { str } from "../../core/strings";

export interface TourStep {
  /** CSS selector of the element to highlight (omit for a centered step). */
  target?: string;
  title?: string;
  content: string;
  placement?: Placement;
}

/**
 * Product walkthrough: highlights one element at a time (spotlight) with an explanation
 * card. Keyboard: ←/→ previous/next, Esc closes; focus stays in the card.
 *
 * Attributes: `opened`, `active` (step index), `padding` (px around the target, 6),
 * `labels` (JSON `{ next, prev, done, skip }`). Property `steps: TourStep[]`.
 * Methods: `start()`, `next()`, `prev()`, `close()`.
 *
 * @csspart spotlight / card / title / content / footer / progress
 * @cssprop --nlc-tour-overlay / --nlc-tour-width (320px) / --nlc-tour-spotlight-radius
 * @fires change - Step changed, `detail: { active }`
 * @fires nlc-close - `detail: { completed }`
 */
export class nlcTour extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    opened: { type: Boolean, reflect: true },
    active: { type: Number },
    padding: { type: Number },
    labels: { type: Object },
    steps: { attribute: false },
  };
  declare opened: boolean;
  declare active: number;
  declare padding: number;
  declare labels: { next: string; prev: string; done: string; skip: string };
  declare steps: TourStep[];

  #trap: FocusTrapController = new FocusTrapController(
    this,
    (): Element => this.renderRoot.querySelector(".dropdown") ?? this,
  );

  constructor() {
    super();
    this.opened = false;
    this.active = 0;
    this.padding = 6;
    this.labels = {
      next: str("tourNext"),
      prev: str("tourPrev"),
      done: str("tourDone"),
      skip: str("tourSkip"),
    };
    this.steps = [];
  }

  /** Opens the tour at step `index`. */
  start(index = 0) {
    this.active = index;
    this.opened = true;
  }

  /** Goes to the next step (fires `change`); on the last step, closes as completed. */
  next() {
    if (this.active < this.steps.length - 1) this.#go(this.active + 1);
    else this.close(true);
  }

  /** Goes to the previous step (fires `change`). */
  prev() {
    if (this.active > 0) this.#go(this.active - 1);
  }

  /** Closes the tour and fires `nlc-close` with `{ completed }`. */
  close(completed = false) {
    this.opened = false;
    this.emit("nlc-close", { completed });
  }

  #go(i: number) {
    this.active = i;
    this.emit("change", { active: i });
  }

  #onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") this.close();
    else if (e.key === "ArrowRight") this.next();
    else if (e.key === "ArrowLeft") this.prev();
  };

  /**
   * Places the spotlight over the step's target (plus `padding`) and the card next to it
   * with flip/shift; without a target (or if it is missing) the card is centred.
   */
  #place = () => {
    const step = this.steps[this.active];
    const spot = this.renderRoot.querySelector<HTMLElement>(".spotlight");
    const card = this.renderRoot.querySelector<HTMLElement>(".dropdown");
    if (!step || !spot || !card) return;
    const target = step.target ? document.querySelector(step.target) : null;
    if (!target) {
      Object.assign(spot.style, {
        top: "50%",
        left: "50%",
        width: "0px",
        height: "0px",
      });
      Object.assign(card.style, {
        left: `${(innerWidth - card.offsetWidth) / 2}px`,
        top: `${(innerHeight - card.offsetHeight) / 2}px`,
      });
      return;
    }
    const r = target.getBoundingClientRect();
    const p = this.padding;
    Object.assign(spot.style, {
      top: `${r.top - p}px`,
      left: `${r.left - p}px`,
      width: `${r.width + p * 2}px`,
      height: `${r.height + p * 2}px`,
    });
    const pos = computePosition(spot, card, {
      placement: step.placement ?? "bottom",
      offset: 12,
    });
    Object.assign(card.style, { left: `${pos.x}px`, top: `${pos.y}px` });
  };

  /**
   * Opening shows the top-layer layer, traps focus and follows resize/scroll; closing fades
   * out and restores focus. On every step change the target is scrolled into view, then the
   * card is placed, animated in and its primary button focused.
   */
  protected override async updated(changed: PropertyValues) {
    const layer = this.renderRoot.querySelector<HTMLElement>(".layer");
    if (!layer) return;
    if (
      changed.has("opened") &&
      !(changed.get("opened") === undefined && !this.opened)
    ) {
      if (this.opened) {
        layer.showPopover();
        document.addEventListener("keydown", this.#onKey);
        addEventListener("resize", this.#place);
        addEventListener("scroll", this.#place, true);
        this.#trap.activate();
      } else {
        document.removeEventListener("keydown", this.#onKey);
        removeEventListener("resize", this.#place);
        removeEventListener("scroll", this.#place, true);
        this.#trap.deactivate();
        await runTransition(layer, "fade", "out");
        layer.hidePopover();
        return;
      }
    }
    if (this.opened && (changed.has("active") || changed.has("opened"))) {
      const target = this.steps[this.active]?.target;
      const el = target ? document.querySelector(target) : null;
      el?.scrollIntoView({
        block: "center",
        behavior: "instant" as ScrollBehavior,
      });
      requestAnimationFrame(() => {
        this.#place();
        const card = this.renderRoot.querySelector(".dropdown");
        if (card) void runTransition(card, "pop", "in");
        this.renderRoot.querySelector<HTMLElement>(".primary")?.focus();
      });
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("keydown", this.#onKey);
    removeEventListener("resize", this.#place);
    removeEventListener("scroll", this.#place, true);
  }

  override render() {
    const step = this.steps[this.active];
    const last = this.active >= this.steps.length - 1;
    return html`<div class="layer" popover="manual">
      <div class="spotlight" part="spotlight"></div>
      <div
        class="dropdown"
        part="card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
      >
        ${
          step
            ? html`${step.title ? html`<h2 part="title" id="tour-title">${step.title}</h2>` : nothing}
                <div part="content">${step.content}</div>
                <div part="footer">
                  <span part="progress"
                    >${this.active + 1} / ${this.steps.length}</span
                  >
                  ${!last ? html`<button class="secondary" type="button" @click=${() => this.close()}>${this.labels.skip}</button>` : nothing}
                  ${
                    this.active > 0
                      ? html`<button
                          class="secondary"
                          type="button"
                          @click=${this.prev}
                        >
                          ${this.labels.prev}
                        </button>`
                      : nothing
                  }
                  <button class="primary" type="button" @click=${this.next}>
                    ${last ? this.labels.done : this.labels.next}
                  </button>
                </div>`
            : nothing
        }
      </div>
    </div>`;
  }
}

define("nlc-tour", nlcTour);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-tour": nlcTour;
  }
}
