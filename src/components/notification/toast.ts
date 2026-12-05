import { html, nothing, svg, unsafeCSS, type PropertyValues } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { nlcElement, base, define } from "../../core/nlc-element";
import { iconClose } from "../../core/icons";
import { str } from "../../core/strings";
import { SPRINGS, springAnimate } from "../../core/spring";
import styles from "./toast.scss?inline";

/** The drawn glyph of each status: a ring, then its mark (each path drawn in turn, `pathLength` 1). */
const RING = "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18";
const GLYPHS: Record<string, string[]> = {
  success: [RING, "M7.9 12.4l3 3 5.3-6"],
  danger: [RING, "M9.3 9.3l5.4 5.4", "M14.7 9.3l-5.4 5.4"],
  warning: [RING, "M12 7.6v5.2", "M12 16.3h.01"],
  info: [RING, "M12 11v5.2", "M12 7.8h.01"],
};
const GLYPH_OF: Record<string, string> = {
  success: "success",
  danger: "danger",
  error: "danger",
  red: "danger",
  warning: "warning",
  info: "info",
};

const reduced = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A toast in the "ding" look: it arrives as a round badge with the status glyph (drawn stroke by stroke, then a small
 * gesture: a pulse for success, a shake for an error, a drop for a warning), then opens into a pill with the title and
 * the message; a change of text or size morphs it in place, a repeat shows `×N` with a small kick. Its colors are the
 * contrast pair of the theme, like the floating command bar: the dock tokens (`--nlc-dock-bg`, `--nlc-dock-color`,
 * `--nlc-dock-border`), else a dark pill on every scheme. The status color is mixed towards the text so that it reads on that background.
 *
 * Used by the `notifications` API with `look: "ding"`; usable alone too (`enter()` / `leave()` play the motion).
 *
 * Attributes: `heading`, `color` (`success` | `danger` | `warning` | `info` or another theme color), `count`,
 * `loading`, `closable`, `close-label`, `duration` (ms of the time bar, 0: none), `position` (`top-*` / `bottom-*`:
 * where it comes from).
 *
 * @slot - Message
 * @slot icon - Icon for colors without a glyph of their own
 * @fires nlc-close - The close button was pressed
 * @csspart pill / icon / body / title / count / message / close / timer
 * @cssprop --nlc-toast-bg / --nlc-toast-color / --nlc-toast-border - Colors (default the dock tokens, else inverse)
 * @cssprop --nlc-toast-size - Height of the closed badge (default 44px)
 */
export class nlcToast extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    heading: {},
    color: { reflect: true },
    count: { type: Number },
    loading: { type: Boolean, reflect: true },
    closable: { type: Boolean, reflect: true },
    closeLabel: { attribute: "close-label" },
    duration: { type: Number },
    position: { reflect: true },
  };
  declare heading: string | undefined;
  declare color: string | undefined;
  declare count: number;
  declare loading: boolean;
  declare closable: boolean;
  declare closeLabel: string;
  declare duration: number;
  declare position: string;

  #entered = false;
  #leaving = false;
  #timerRun = 0;
  #size = { w: 0, h: 0 };
  #resize?: ResizeObserver;

  constructor() {
    super();
    this.count = 1;
    this.loading = false;
    this.closable = true;
    this.closeLabel = str("close");
    this.duration = 0;
    this.position = "bottom-right";
  }

  /** Restarts the time bar (a new message in the same toast). */
  restartTimer() {
    this.#timerRun++;
    this.requestUpdate();
  }

  override disconnectedCallback() {
    this.#resize?.disconnect();
    super.disconnectedCallback();
  }

  #pill() {
    return this.renderRoot.querySelector<HTMLElement>(".pill");
  }
  #body() {
    return this.renderRoot.querySelector<HTMLElement>(".body");
  }
  #badge() {
    return (
      parseFloat(getComputedStyle(this).getPropertyValue("--nlc-toast-size")) ||
      44
    );
  }
  /** The size of the open pill: the badge plus the body (which is laid out at its own width). */
  #full() {
    const body = this.#body();
    const size = this.#badge();
    if (!body) return { w: size, h: size };
    return {
      w: Math.ceil((size + body.offsetWidth) / 2) * 2,
      h: Math.max(size, body.offsetHeight),
    };
  }

  #setSize(pill: HTMLElement, w: number, h: number) {
    pill.style.width = `${w}px`;
    pill.style.height = `${h}px`;
    this.#size = { w, h };
  }

  /** Morphs the pill to `to` from its current size with a spring. */
  #morph(to: { w: number; h: number }) {
    const pill = this.#pill();
    if (!pill) return;
    const from = this.#size;
    if (Math.abs(from.w - to.w) < 1 && Math.abs(from.h - to.h) < 1) return;
    this.#setSize(pill, to.w, to.h);
    springAnimate(
      pill,
      [
        { width: `${from.w}px`, height: `${from.h}px` },
        { width: `${to.w}px`, height: `${to.h}px` },
      ],
      SPRINGS.morph,
    );
  }

  /** The arrival: the badge rises (or drops) into place, then opens into the pill. */
  async enter() {
    await this.updateComplete;
    const pill = this.#pill();
    const body = this.#body();
    if (!pill || !body) return;
    const size = this.#badge();
    const full = this.#full();
    this.#entered = true;
    if (reduced()) {
      this.#setSize(pill, full.w, full.h);
      pill.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 200,
        easing: "ease-out",
      });
      return;
    }
    const dir = this.position.startsWith("top") ? -1 : 1;
    this.#setSize(pill, size, size);
    springAnimate(
      pill,
      [
        { translate: `0 ${dir * (size + 40)}px`, scale: "0.5" },
        { translate: "0 0", scale: "1" },
      ],
      SPRINGS.enter,
    );
    pill.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 180,
      easing: "ease-out",
    });
    // The pill opens once the badge has (almost) arrived; the text fades into place.
    setTimeout(() => {
      if (this.#leaving) return;
      this.#morph(this.#full());
      body.animate(
        [
          { opacity: 0, transform: "translateX(-12px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 320,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "backwards",
        },
      );
    }, 260);
  }

  /** The exit: the pill closes back into the badge, which fades away. */
  async leave() {
    this.#leaving = true;
    const pill = this.#pill();
    if (!pill || reduced()) {
      await pill
        ?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150 })
        .finished.catch(() => undefined);
      return;
    }
    const size = this.#badge();
    const body = this.#body();
    body?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 160,
      fill: "forwards",
    });
    this.#morph({ w: size, h: size });
    await new Promise((resolve) => setTimeout(resolve, 200));
    const dir = this.position.startsWith("top") ? -1 : 1;
    await pill
      .animate(
        [
          {},
          {
            transform: `translateY(${dir * 12}px) scale(0.92)`,
            opacity: 0,
          },
        ],
        { duration: 160, easing: "ease-out", fill: "forwards" },
      )
      .finished.catch(() => undefined);
  }

  protected override firstUpdated() {
    // A new text (or a new size of the window) morphs the open pill to its new size.
    this.#resize = new ResizeObserver(() => {
      if (this.#entered && !this.#leaving) this.#morph(this.#full());
    });
    const body = this.#body();
    if (body) this.#resize.observe(body);
  }

  protected override updated(changed: PropertyValues) {
    if (!this.#entered || this.#leaving || reduced()) return;
    const pill = this.#pill();
    // A repeat: a small kick away from the edge and back.
    if (
      changed.has("count") &&
      (changed.get("count") as number | undefined) !== undefined &&
      this.count > (changed.get("count") as number)
    )
      if (pill) {
        const dir = this.position.startsWith("top") ? 1 : -1;
        springAnimate(
          pill,
          [{ translate: `0 ${dir * 6}px` }, { translate: "0 0" }],
          SPRINGS.pop,
          { composite: "add" },
        );
      }
    if (changed.has("heading") && changed.get("heading") !== undefined)
      this.renderRoot.querySelector(".copy")?.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
  }

  #glyph() {
    if (this.loading)
      return html`<span class="spinner" aria-hidden="true"></span>`;
    const kind = GLYPH_OF[this.color ?? ""];
    if (!kind && this.hasSlot("icon")) return html`<slot name="icon"></slot>`;
    const paths = GLYPHS[kind ?? "info"]!;
    // Keyed by status: a new status draws its glyph again.
    return keyed(
      kind ?? "info",
      html`<span class="badge" data-kind=${kind ?? "info"}
        ><svg class="svg" viewBox="0 0 24 24" aria-hidden="true">
          ${paths.map((d) => svg`<path d=${d} pathLength="1"></path>`)}
        </svg></span
      >`,
    );
  }

  override render() {
    const heading = this.heading?.trim();
    return html`<div class="pill" part="pill">
      <span class="icon" part="icon">${this.#glyph()}</span>
      <div class="body" part="body">
        <div class="copy" ?data-heading=${!!heading}>
          ${
            heading
              ? html`<div class="title" part="title">
                  ${heading}${this.count > 1 ? html`<span class="count" part="count">×${this.count}</span>` : nothing}
                </div>`
              : nothing
          }
          <div class="desc" part="message">
            <slot></slot
            >${!heading && this.count > 1 ? html`<span class="count" part="count">×${this.count}</span>` : nothing}
          </div>
        </div>
        ${
          this.closable
            ? html`<button
                class="close"
                part="close"
                type="button"
                aria-label=${this.closeLabel}
                @click=${() => this.emit("nlc-close")}
              >
                ${iconClose}
              </button>`
            : nothing
        }
      </div>
      ${
        this.duration > 0
          ? keyed(
              this.#timerRun,
              html`<span
                class="timer"
                part="timer"
                aria-hidden="true"
                style=${`--_life:${this.duration}ms`}
              ></span>`,
            )
          : nothing
      }
    </div>`;
  }
}

define("nlc-toast", nlcToast);

declare global {
  interface HTMLElementTagNameMap {
    "nlc-toast": nlcToast;
  }
}
