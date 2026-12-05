import { css, html } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import {
  runTransition,
  themeDuration,
  type TransitionName,
} from "../../core/transitions";

/**
 * Animates its content in/out when `mounted` changes (Web Animations API).
 * Respects `prefers-reduced-motion`.
 *
 * @slot - Content to animate
 * @fires nlc-transition-end - After an enter/exit transition completes, `detail: { mounted }`
 * @cssprop --nlc-motion-duration - Default duration (overridden by `duration`)
 */
export class nlcTransition extends nlcElement {
  static override styles = css`
    :host {
      display: block;
    }
    :host(:not([mounted])) {
      display: none;
    }
    :host([exiting]) {
      display: block;
    }
  `;

  static override properties = {
    mounted: { type: Boolean, reflect: true },
    transition: {},
    duration: { type: Number },
    keepMounted: { type: Boolean, attribute: "keep-mounted" },
  };

  declare mounted: boolean;
  /** One of: fade, scale, pop, slide-up, slide-down, slide-left, slide-right, drawer-*. */
  declare transition: TransitionName;
  /** Duration in ms (default: theme `motion.duration`). */
  declare duration: number | undefined;
  declare keepMounted: boolean;

  constructor() {
    super();
    this.mounted = false;
    this.transition = "fade";
    this.keepMounted = false;
  }

  override render() {
    return html`<slot></slot>`;
  }

  /** Plays the enter / exit transition when `mounted` toggles (not on first render), then fires `nlc-transition-end`. */
  override async updated(changed: Map<string, unknown>) {
    if (!changed.has("mounted") || changed.get("mounted") === undefined) return;
    const d = this.duration ?? themeDuration(this);
    if (this.mounted) {
      await runTransition(this, this.transition, "in", d);
    } else {
      this.setAttribute("exiting", "");
      await runTransition(this, this.transition, "out", d);
      this.removeAttribute("exiting");
    }
    this.emit("nlc-transition-end", { mounted: this.mounted });
  }
}

define("nlc-transition", nlcTransition);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-transition": nlcTransition;
  }
}
