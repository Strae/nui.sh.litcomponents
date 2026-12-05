import { css, html, type PropertyValues } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { prefersReducedMotion, themeDuration } from "../../core/transitions";

/**
 * Animates its content's height open/closed. Pure CSS (`grid-template-rows` 0fr → 1fr),
 * so content of any height animates without measuring.
 *
 * Attributes: `opened`, `duration` (ms, default theme `motion.duration`),
 * `keep-mounted` (closed content stays in the accessibility tree as hidden).
 *
 * @slot - Collapsible content
 * @csspart content
 * @fires nlc-transition-end - `detail: { opened }`
 */
export class nlcCollapse extends nlcElement {
  static override styles = css`
    :host {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows var(--_d, 200ms) var(--nlc-motion-easing);
    }
    :host([opened]) {
      grid-template-rows: 1fr;
    }
    [part="content"] {
      min-height: 0;
      overflow: hidden;
    }
    :host(:not([opened]):not([data-animating])) [part="content"] {
      visibility: hidden;
    }
  `;
  static override properties = {
    opened: { type: Boolean, reflect: true },
    duration: { type: Number },
  };
  declare opened: boolean;
  declare duration: number | undefined;

  constructor() {
    super();
    this.opened = false;
  }

  /** Toggles `opened`. */
  toggle() {
    this.opened = !this.opened;
  }

  /**
   * On a real toggle (not the first render) sets the CSS transition duration and fires
   * `nlc-transition-end` after it (immediately with reduced motion).
   */
  protected override willUpdate(changed: PropertyValues) {
    if (!changed.has("opened") || changed.get("opened") === undefined) return;
    const d = prefersReducedMotion()
      ? 0
      : (this.duration ?? themeDuration(this));
    this.style.setProperty("--_d", `${d}ms`);
    this.setAttribute("data-animating", "");
    setTimeout(() => {
      this.removeAttribute("data-animating");
      this.emit("nlc-transition-end", { opened: this.opened });
    }, d);
  }

  override render() {
    return html`<div part="content"><slot></slot></div>`;
  }
}

define("nlc-collapse", nlcCollapse);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-collapse": nlcCollapse;
  }
}
