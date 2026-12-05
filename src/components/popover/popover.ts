import { html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define, nextId } from "../../core/nlc-element";
import { ClickAwayController } from "../../core/click-away";
import { FocusTrapController, activeElement } from "../../core/focus";
import { showFloating } from "../../core/floating";
import type { Placement } from "../../core/position";
import type { TransitionName } from "../../core/transitions";
import styles from "./popover.scss?inline";

/**
 * Floating panel attached to a target element, rendered in the top layer (never clipped).
 * With `trigger="hover"` it works as a hover card.
 *
 * Attributes: `opened`, `placement` (`top|bottom|left|right` + `-start|-end`, default
 * `bottom`), `offset` (px, 8), `trigger` (`click|hover|manual`), `open-delay` /
 * `close-delay` (ms, hover), `with-arrow`, `width="target"` (match the target width),
 * `trap-focus`, `close-on-escape` (true), `close-on-click-outside` (true),
 * `transition` (default `pop`), `disabled`.
 *
 * @slot target - The element that opens the popover
 * @slot - Dropdown content
 * @csspart dropdown / arrow
 * @cssprop --nlc-popover-bg / --nlc-popover-border-color / --nlc-popover-radius
 * @cssprop --nlc-popover-padding / --nlc-popover-shadow
 * @fires nlc-open / nlc-close
 */
export class nlcPopover extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    opened: { type: Boolean, reflect: true },
    placement: {},
    offset: { type: Number },
    trigger: {},
    openDelay: { type: Number, attribute: "open-delay" },
    closeDelay: { type: Number, attribute: "close-delay" },
    withArrow: { type: Boolean, attribute: "with-arrow" },
    width: {},
    trapFocus: { type: Boolean, attribute: "trap-focus" },
    closeOnEscape: {
      attribute: "close-on-escape",
      converter: (v: string | null) => v !== "false",
    },
    closeOnClickOutside: {
      attribute: "close-on-click-outside",
      converter: (v: string | null) => v !== "false",
    },
    transition: {},
    disabled: { type: Boolean, reflect: true },
  };
  declare opened: boolean;
  declare placement: Placement;
  declare offset: number;
  declare trigger: "click" | "hover" | "manual";
  declare openDelay: number;
  declare closeDelay: number;
  declare withArrow: boolean;
  declare width: "target" | undefined;
  declare trapFocus: boolean;
  declare closeOnEscape: boolean;
  declare closeOnClickOutside: boolean;
  declare transition: TransitionName;
  declare disabled: boolean;

  /** ARIA role of the dropdown and value of the target's `aria-haspopup`. */
  protected dropdownRole = "dialog";
  protected readonly dropdownId = nextId("nlc-pop");
  #hide: ((animate?: boolean) => Promise<void>) | null = null;
  #timer = 0;
  #trap: FocusTrapController = new FocusTrapController(
    this,
    (): Element => this.dropdown ?? this,
  );

  constructor() {
    super();
    this.opened = false;
    this.placement = "bottom";
    this.offset = 8;
    this.trigger = "click";
    this.openDelay = 0;
    this.closeDelay = 150;
    this.withArrow = this.trapFocus = this.disabled = false;
    this.closeOnEscape = this.closeOnClickOutside = true;
    this.transition = "pop";
    new ClickAwayController(this, () => {
      if (this.opened && this.closeOnClickOutside) this.close();
    });
    this.addEventListener("pointerenter", (e) => {
      if (this.trigger === "hover" && e.pointerType === "mouse")
        this.#delayed(true, this.openDelay);
    });
    this.addEventListener("pointerleave", (e) => {
      if (this.trigger === "hover" && e.pointerType === "mouse")
        this.#delayed(false, this.closeDelay);
    });
  }

  /** The element in the `target` slot (the anchor and toggle). */
  get target() {
    return (
      this.renderRoot
        ?.querySelector<HTMLSlotElement>("slot[name=target]")
        ?.assignedElements()[0] ?? null
    );
  }

  /** The floating panel element. */
  get dropdown() {
    return this.renderRoot?.querySelector<HTMLElement>(".dropdown") ?? null;
  }

  /** Opens the dropdown (ignored while disabled). */
  open() {
    if (!this.disabled) this.opened = true;
  }

  /** Closes the dropdown. */
  close() {
    this.opened = false;
  }

  /** Opens or closes the dropdown. */
  toggle() {
    if (this.opened) this.close();
    else this.open();
  }

  #delayed(open: boolean, delay: number) {
    clearTimeout(this.#timer);
    this.#timer = window.setTimeout(
      () => (open ? this.open() : this.close()),
      delay,
    );
  }

  protected onTargetClick() {
    // Hover cards also open on tap (touch has no hover).
    if (this.trigger === "click" || this.trigger === "hover") this.toggle();
  }

  /** Document-level (capture) key handler while open: Escape closes and refocuses the target. */
  protected onKeydown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && this.opened && this.closeOnEscape) {
      e.stopPropagation();
      this.close();
      (this.target as HTMLElement | null)?.focus();
    }
  };

  /** Mirrors `aria-haspopup` / `aria-expanded` onto the slotted target. */
  protected syncTargetAria() {
    const t = this.target;
    if (!t) return;
    t.setAttribute("aria-haspopup", this.dropdownRole);
    t.setAttribute("aria-expanded", String(this.opened));
  }

  /** Called after the dropdown is shown (subclasses move focus here). */
  protected afterOpen() {
    if (this.trapFocus) this.#trap.activate();
  }

  /**
   * Shows the panel in the top layer next to the target and listens for Escape while open.
   * On close, waits for the exit transition and returns focus to the target if focus was
   * inside (not for hover cards). Fires `nlc-open` / `nlc-close`.
   */
  protected override async updated(changed: PropertyValues) {
    this.syncTargetAria();
    if (
      !changed.has("opened") ||
      (changed.get("opened") === undefined && !this.opened)
    )
      return;
    const dropdown = this.dropdown;
    const target = this.target;
    if (!dropdown || !target) return;
    if (this.opened) {
      this.#hide = showFloating(target, dropdown, {
        placement: this.placement,
        offset: this.offset,
        matchWidth: this.width === "target",
        transition: this.transition,
      });
      document.addEventListener("keydown", this.onKeydown, true);
      this.afterOpen();
      this.emit("nlc-open");
    } else {
      document.removeEventListener("keydown", this.onKeydown, true);
      const hadFocus =
        dropdown.contains(activeElement()) || this.contains(activeElement());
      this.#trap.deactivate(false);
      await this.#hide?.();
      this.#hide = null;
      if (hadFocus && this.trigger !== "hover")
        (target as HTMLElement).focus?.();
      this.emit("nlc-close");
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("keydown", this.onKeydown, true);
    void this.#hide?.(false);
    this.#hide = null;
  }

  protected renderDropdownContent(): unknown {
    return html`<slot></slot>`;
  }

  override render() {
    return html`<slot
        name="target"
        @click=${this.onTargetClick}
        @slotchange=${() => this.syncTargetAria()}
      ></slot>
      <div
        class="dropdown"
        part="dropdown"
        id=${this.dropdownId}
        popover="manual"
        role=${this.dropdownRole}
      >
        ${this.renderDropdownContent()}
        ${this.withArrow ? html`<span class="arrow" part="arrow"></span>` : nothing}
      </div>`;
  }
}

define("nlc-popover", nlcPopover);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-popover": nlcPopover;
  }
}
