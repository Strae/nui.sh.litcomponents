import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { showFloating } from "../../core/floating";
import type { Placement } from "../../core/position";
import styles from "./tooltip.scss?inline";

/**
 * Tooltip for the wrapped element. Opens on hover (mouse), keyboard focus and long-press
 * (touch). The text is also exposed as `aria-description` on the target.
 *
 * Attributes: `label`, `placement` (default `top`), `offset` (6), `open-delay` (300),
 * `close-delay` (0), `with-arrow`, `multiline`, `color`, `disabled`, `opened` (controlled).
 *
 * @slot - The target element
 * @slot label - Rich tooltip content (overrides `label`)
 * @csspart dropdown / arrow
 * @cssprop --nlc-tooltip-bg / --nlc-tooltip-color / --nlc-tooltip-radius / --nlc-tooltip-max-width
 */
export class nlcTooltip extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    label: {},
    placement: {},
    offset: { type: Number },
    openDelay: { type: Number, attribute: "open-delay" },
    closeDelay: { type: Number, attribute: "close-delay" },
    withArrow: { type: Boolean, attribute: "with-arrow" },
    disabled: { type: Boolean, reflect: true },
    opened: { type: Boolean, reflect: true },
  };
  declare label: string;
  declare placement: Placement;
  declare offset: number;
  declare openDelay: number;
  declare closeDelay: number;
  declare withArrow: boolean;
  declare disabled: boolean;
  declare opened: boolean;

  #timer = 0;
  #hide: ((animate?: boolean) => Promise<void>) | null = null;

  constructor() {
    super();
    this.label = "";
    this.placement = "top";
    this.offset = 6;
    this.openDelay = 300;
    this.closeDelay = 0;
    this.withArrow = this.disabled = this.opened = false;
    this.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") this.#schedule(true, this.openDelay);
    });
    this.addEventListener("pointerleave", () =>
      this.#schedule(false, this.closeDelay),
    );
    this.addEventListener("focusin", (e) => {
      if ((e.target as Element).matches?.(":focus-visible"))
        this.#schedule(true, 0);
    });
    this.addEventListener("focusout", () => this.#schedule(false, 0));
    // Long-press on touch devices.
    this.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") this.#schedule(true, 500);
    });
    this.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "mouse") this.#schedule(false, 1500);
    });
  }

  /** First element assigned to the default slot (the described element). */
  get #target() {
    return this.renderRoot?.querySelector("slot:not([name])")
      ? (this.renderRoot
          .querySelector<HTMLSlotElement>("slot:not([name])")!
          .assignedElements()[0] ?? null)
      : null;
  }

  /** Opens or closes after `delay` ms; a newer call cancels the pending one. Never opens while disabled. */
  #schedule(open: boolean, delay: number) {
    clearTimeout(this.#timer);
    if (this.disabled && open) return;
    this.#timer = window.setTimeout(() => (this.opened = open), delay);
  }

  #onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") this.opened = false;
  };

  /**
   * Exposes `label` as the target's `aria-description`, and shows / hides the floating
   * bubble when `opened` changes (Escape closes it while shown).
   */
  protected override async updated(changed: PropertyValues) {
    const t = this.#target;
    if (t && this.label) t.setAttribute("aria-description", this.label);
    if (
      !changed.has("opened") ||
      (changed.get("opened") === undefined && !this.opened)
    )
      return;
    const dropdown = this.renderRoot.querySelector<HTMLElement>(".dropdown");
    if (!dropdown || !t) return;
    if (this.opened) {
      this.#hide = showFloating(t, dropdown, {
        placement: this.placement,
        offset: this.offset,
        transition: "fade",
        arrowSize: 6,
      });
      document.addEventListener("keydown", this.#onKey);
    } else {
      document.removeEventListener("keydown", this.#onKey);
      await this.#hide?.();
      this.#hide = null;
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.#timer);
    document.removeEventListener("keydown", this.#onKey);
    void this.#hide?.(false);
  }

  override render() {
    return html`<slot @slotchange=${() => this.requestUpdate()}></slot>
      <div class="dropdown" part="dropdown" popover="manual" role="tooltip">
        <slot name="label">${this.label}</slot>
        ${this.withArrow ? html`<span class="arrow" part="arrow"></span>` : nothing}
      </div>`;
  }
}

define("nlc-tooltip", nlcTooltip);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-tooltip": nlcTooltip;
  }
}
