import { html, nothing, svg, unsafeCSS, type PropertyValues } from "lit";
import { nlcElement, base, define, nextId } from "../../core/nlc-element";
import { iconClose, iconResize } from "../../core/icons";
import "../paper-stack/paper-stack";
import { lockScroll, unlockScroll } from "../../core/scroll-lock";
import {
  prefersReducedMotion,
  runTransition,
  themeDuration,
  type TransitionName,
} from "../../core/transitions";
import styles from "./modal.scss?inline";
import { str } from "../../core/strings";
import { ModalHotkeys } from "../../core/hotkeys";

/** The look of a modal: `sheet` (paper sheets, default) or `metro` (flat Material tiles). */
export type NlcModalLook = "sheet" | "metro";

/** Detail of the window event `MODAL_LOOK_EVENT`. */
export interface NlcModalLookChange {
  look: NlcModalLook;
}

/** `localStorage` key of the look of every modal (`paper` or `metro`): the user's page style. */
export const MODAL_LOOK_PREF = "nlc-modal-look";
/** Window event that carries a change of the look to every open modal and configurator (`{ look }`). */
export const MODAL_LOOK_EVENT = "nlc-modal-look";

/** The saved look (`sheet` or `metro`), if any. */
export function storedModalLook(): NlcModalLook | undefined {
  try {
    const v = localStorage.getItem(MODAL_LOOK_PREF);
    return v === "metro" ? "metro" : v === "paper" ? "sheet" : undefined;
  } catch {
    return undefined;
  }
}

/** Saves the look and tells every modal on the page. */
export function setModalLook(look: NlcModalLook) {
  try {
    localStorage.setItem(MODAL_LOOK_PREF, look === "metro" ? "metro" : "paper");
  } catch {
    /* storage blocked: the choice lasts for this page */
  }
  window.dispatchEvent(
    new CustomEvent<NlcModalLookChange>(MODAL_LOOK_EVENT, { detail: { look } }),
  );
}

/**
 * Modal dialog built on the native `<dialog>` (top layer, inert background, focus
 * management, Esc). Locks page scroll while open.
 *
 * Alt hotkeys: while open, every button of the modal (also those of the components it hosts) gets an Alt + letter, written in
 * the button, that clicks it; `hotkeys="false"` turns them off.
 *
 * Attributes: `opened`, `heading`, `subheading` (after the title, separated by "·", muted), `hotkeys`, `size` (`wide` (default), `xl`, `lg`, `md`, `sm`, `xs`,
 * `auto`, or `--nlc-modal-size`; `wide` is the viewport minus 200px on every side from 992px up,
 * `--nlc-modal-wide-margin`, and the whole width minus the gutter below it), `centered`, `fullscreen` (`""` always, `"mobile"` only below 576px),
 * `with-close-button` (default true), `close-label`, `close-on-escape` (true),
 * `close-on-click-outside` (true), `lock-scroll` (true), `transition` (default `pop`),
 * `resizable` (true: an icon next to the close button, held pressed and dragged on desktop, resizes the dialog live,
 * which stays centered; the size is saved in `localStorage` (`nlc-modal-sizes`), one per `size`, and applied to every
 * modal of that size; double click on the icon restores the default; arrow keys on the focused icon resize too; hidden
 * in full screen, for `size="auto"`, on narrow and touch screens),
 * `inline` (in the page: the dialog fills its container, without top layer, backdrop, scroll lock or size switch),
 * `look` (`sheet` | `metro`), `paper`, `sheet`, `expandable`.
 *
 Header and footer are fixed rows on the theme's card color, with the edge shadows of the workspace header and footer
 * (`--nlc-modal-header-shadow`, `--nlc-modal-footer-shadow`); only the body between them scrolls.
 *
 * **Look** `sheet` (the default, the Paper page style): the body is a desk (the workspace body color,
 * `--nlc-shell-workspace-bg`, else darker than the paper) with a sheet on it (`nlc-paper-stack`, padding 32/36/40px)
 * and two slightly rotated sheets under it, as a stack of paper. `paper` is kept for compatibility (the stack is
 * always shown in this look). `sheet="false"`: the body has no sheet (a host that draws its own, e.g. one per screen).
 *
 * **Look** `metro` (the Material page style): square corners and a band in the primary color on top; the sheet fills
 * the whole body (100% of its width and height, no border, no sheets under it, padding 22/26/30px,
 * `--nlc-modal-material-padding`). Without the modal's sheet the body is plain grey (darker than the tiles in the dark
 * scheme) and content that draws its own `nlc-paper-stack` is a flat tile through the inherited
 * `--nlc-paper-stack-*` variables.
 *
 * `setModalLook` stores the page-wide look in `localStorage` under `nlc-modal-look` and dispatches `MODAL_LOOK_EVENT`.
 * Every modal and configurator responds, including open ones. A `look` attribute only sets the look until the next change of that choice.
 * `expanded` (property, reflected): full screen from the size switch (`nlc-expand` `{ expanded }`).
 *
 * **Header commands**: the host's `header-actions` (e.g. a menu, icon and label), *Close* (icon
 * and label), a vertical line, then the **size switch**: *Full screen* on the left, *Resize* on the right (pressed when
 * not full screen; held and dragged it resizes the dialog). **Modes** (`mode`, reflected): `full`, and `light` for a
 * narrow dialog (under 460px): no `subheader` row, icon-only commands, a slightly smaller header and footer font.
 * `nlc-mode-change` (`{ mode }`) tells the host, so its own header buttons can drop their labels too.
 *
 * Closing: the close button, Esc (`close-on-escape`) and a click on the backdrop (`close-on-click-outside`) ask for it
 * (`nlc-request-close`); the backdrop closes only when the press **started** on the backdrop too, so selecting text or
 * dragging a handle and releasing outside the dialog never closes it. Nothing else closes it: the `nlc-open`,
 * `nlc-close` and `nlc-request-close` of the content (popovers, menus, alerts, nested modals) stop at the modal, so a
 * host listening on the modal sees only the modal's own. Esc is read on `keydown`, so a listener that
 * prevents the close is asked again at every Esc (the browser's own close request would not let it, the second time).
 *
 * Document layout: `icon` + title + `badge` + `meta` in the header, a scrollable body,
 * and a footer with `footer-start` (totals, notes) and the actions.
 *
 * @slot - Body (scrolls)
 * @slot title - Title content (overrides `heading`)
 * @slot icon - Icon before the title
 * @slot badge - Badge after the title (e.g. a status)
 * @slot meta - Line under the title (number, date, customer…)
 * @slot footer - Actions
 * @slot footer-start - Start of the footer (totals, notes), before the actions
 * @slot header-actions - Buttons at the end of the header, before the resize and close buttons (they take the free
 *   space, like the resize icon)
 * @slot subheader - A second row of the header (a stepper, the document the dialog acts on, a deadline): it stays
 *   while the body scrolls
 * @csspart dialog / header / icon / heading / title / subheading / badge / meta / resize / close / expand / body / footer
 * @csspart footer-start / actions / header-actions / subheader / sheet / size-switch
 * @cssprop --nlc-modal-desk-bg - Background of the desk under the sheet (default: `--nlc-shell-workspace-bg`, else darker
 *   than the paper in light and dark)
 * @cssprop --nlc-modal-header-shadow - Edge shadow of the header and second row (default `0 6px 14px -8px rgb(0 0 0 / 0.35)`)
 * @cssprop --nlc-modal-footer-shadow - Edge shadow of the footer (default `0 -6px 14px -8px rgb(0 0 0 / 0.35)`)
 * @cssprop --nlc-modal-icon-align - Alignment of the header icon (default `flex-start`)
 * @cssprop --nlc-modal-section-divider-style - Divider style for sections inside the body (`dashed` on Paper, `solid` on Material)
 * @cssprop --nlc-modal-material-padding - Padding of the sheet in the `metro` look (default `22px 26px 30px`)
 * @cssprop --nlc-modal-gutter - Side padding of the desk, header and footer
 * @cssprop --nlc-modal-chrome-font-scale - Scale of the font tokens in the header, second row and footer (0.92)
 * @cssprop --nlc-modal-text-scale - Factor of all the modal's text (default 1), the chrome scale applies on top
 * @fires nlc-expand - The size switch changed full screen (`{ expanded }`)
 * @fires nlc-mode-change - The dialog went from `full` to `light` or back (`{ mode }`)
 * @cssprop --nlc-modal-size / --nlc-modal-radius / --nlc-modal-bg / --nlc-modal-footer-bg
 * @cssprop --nlc-modal-overlay / --nlc-modal-overlay-blur / --nlc-modal-y-offset / --nlc-modal-wide-margin
 * @fires nlc-request-close - Before closing from Esc/outside click/close button (cancelable)
 * @fires nlc-open / nlc-close
 */
export class nlcModal extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    opened: { type: Boolean, reflect: true },
    heading: {},
    subheading: {},
    hotkeys: { converter: (v: string | null) => v !== "false" },
    withCloseButton: {
      attribute: "with-close-button",
      converter: (v: string | null) => v !== "false",
    },
    closeLabel: { attribute: "close-label" },
    closeOnEscape: {
      attribute: "close-on-escape",
      converter: (v: string | null) => v !== "false",
    },
    closeOnClickOutside: {
      attribute: "close-on-click-outside",
      converter: (v: string | null) => v !== "false",
    },
    lockScroll: {
      attribute: "lock-scroll",
      converter: (v: string | null) => v !== "false",
    },
    resizable: { converter: (v: string | null) => v !== "false" },
    transition: {},
    look: { reflect: true },
    paper: { type: Boolean, reflect: true },
    sheet: { converter: (v: string | null) => v !== "false" },
    expandable: { converter: (v: string | null) => v !== "false" },
    inline: { type: Boolean, reflect: true },
    mode: { reflect: true },
    expanded: { type: Boolean, reflect: true },
    expandLabel: { attribute: "expand-label" },
    shrinkLabel: { attribute: "shrink-label" },
  };
  declare opened: boolean;
  declare hotkeys: boolean;
  #hotkeys = new ModalHotkeys(this);
  declare heading: string;
  /** Subtitle after the title, separated by "·" (e.g. the document the dialog acts on). */
  declare subheading: string;
  declare withCloseButton: boolean;
  declare closeLabel: string;
  declare closeOnEscape: boolean;
  declare closeOnClickOutside: boolean;
  declare lockScroll: boolean;
  declare resizable: boolean;
  declare transition: TransitionName;
  /** `sheet` (default, or the saved choice): paper sheets; `metro`: flat tiles. */
  declare look: NlcModalLook;
  /** Two rotated sheets under the sheet of the body: always in the `sheet` look (kept for compatibility). */
  declare paper: boolean;
  /** The body is a sheet (`false`: the host draws its own). */
  declare sheet: boolean;
  /** The *Full screen* segment of the size switch of the header. */
  declare expandable: boolean;
  /**
   * In the page instead of over it: the dialog fills its container (no top layer, no backdrop, no scroll lock, no
   * size switch), e.g. a workspace tab that shows what a modal would show.
   */
  declare inline: boolean;
  /**
   * `full` or `light` (read-only, reflected): `light` when the dialog is narrower than `nlcModal.lightWidth` (460px; the
   * `xs`, `sm` and `md` sizes, or a dialog resized small): the second row of the header (`subheader`: a stepper, commands) is
   * hidden, the commands show their icons only and the header and footer use a slightly smaller font.
   */
  declare mode: "full" | "light";
  /** Below this width (px) of the dialog the modal is in `light` mode. */
  static lightWidth = 460;
  /** Full screen, from the size switch. */
  declare expanded: boolean;
  declare expandLabel: string;
  declare shrinkLabel: string;
  #observer?: ResizeObserver;

  protected readonly titleId = nextId("nlc-modal-title");
  #locked = false;

  constructor() {
    super();
    this.opened = false;
    this.hotkeys = true;
    this.heading = "";
    this.subheading = "";
    this.withCloseButton =
      this.closeOnEscape =
      this.closeOnClickOutside =
      this.lockScroll =
      this.resizable =
        true;
    this.closeLabel = str("close");
    this.transition = "pop";
    this.look = storedModalLook() ?? "sheet";
    this.paper = this.expanded = this.inline = false;
    this.sheet = this.expandable = true;
    this.mode = "full";
    this.expandLabel = str("expand");
    this.shrinkLabel = str("shrink");
    // Open/close events of the content (a popover, menu, alert or nested modal inside a form) bubble and are composed:
    // stopped here, so a host listening `@nlc-close` on this modal never closes it for an inner element. Registered in
    // the constructor, before any listener of the host template.
    for (const name of nlcModal.ownEvents) {
      this.addEventListener(name, (e) => {
        if (e.composedPath()[0] !== this) e.stopImmediatePropagation();
      });
    }
  }

  /** The events only the modal itself may fire through its host (see the constructor). */
  static readonly ownEvents = [
    "nlc-open",
    "nlc-close",
    "nlc-request-close",
  ] as const;

  /** The optional slots (subheader, footer, icon…) show when their content arrives after the first render too. */
  #children = new MutationObserver(() => this.requestUpdate());

  override connectedCallback() {
    super.connectedCallback();
    this.#children.observe(this, { childList: true });
    window.addEventListener(MODAL_LOOK_EVENT, this.#onLook);
  }

  /** The user's page style changed: every modal follows it. */
  #onLook = (e: Event) => {
    this.look =
      (e as CustomEvent<NlcModalLookChange>).detail.look === "metro"
        ? "metro"
        : "sheet";
  };

  /**
   * `--_desk` on the dialog is the height of the body (a host can make its sheet at least that tall), `--_foot` the
   * height of the footer.
   */
  #observe() {
    if (this.#observer || typeof ResizeObserver === "undefined") return;
    const dialog = this.dialog;
    const body = this.renderRoot.querySelector<HTMLElement>('[part="body"]');
    if (!dialog || !body) return;
    this.#observer = new ResizeObserver(() => {
      const width = dialog.offsetWidth;
      const mode = width > 0 && width < nlcModal.lightWidth ? "light" : "full";
      if (width > 0 && mode !== this.mode) {
        this.mode = mode;
        this.emit("nlc-mode-change", { mode });
      }
      const footer =
        this.renderRoot.querySelector<HTMLElement>('[part="footer"]');
      dialog.style.setProperty("--_foot", `${footer?.offsetHeight ?? 0}px`);
      dialog.style.setProperty("--_desk", `${body.clientHeight}px`);
    });
    this.#observer.observe(body);
    this.#observer.observe(dialog);
    this.#watchFooter();
  }

  #footerSeen?: Element;
  #watchFooter() {
    const footer =
      this.renderRoot.querySelector<HTMLElement>('[part="footer"]');
    if (!footer || footer === this.#footerSeen || !this.#observer) return;
    this.#footerSeen = footer;
    this.#observer.observe(footer);
  }

  /** The inner native `<dialog>` (null before the first render). */
  get dialog() {
    return this.renderRoot?.querySelector("dialog") ?? null;
  }

  /** Opens the modal (same as setting `opened`). */
  open() {
    this.opened = true;
  }

  /** Closes the modal unconditionally (no `nlc-request-close`). */
  close() {
    this.opened = false;
  }

  /** Closes unless a `nlc-request-close` listener prevents it. */
  protected requestClose(reason: "escape" | "outside" | "button") {
    if (this.emit("nlc-request-close", { reason }, true)) this.close();
  }

  /**
   * Esc on the dialog: handled on `keydown` (its default prevented) so the browser never raises its own close request.
   * Chrome makes a second `cancel` without user activation in between not cancelable, so a modal that asked "stay or
   * discard?" on the first Esc would close on the second one. An Esc already used inside (a menu, a nested modal:
   * `defaultPrevented`) is left alone.
   */
  #onKeydown(e: KeyboardEvent) {
    if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
    e.preventDefault();
    if (this.closeOnEscape) this.requestClose("escape");
  }

  #onCancel(e: Event) {
    // Other close requests of the platform (e.g. the Android back gesture): we decide whether to close (and animate it).
    e.preventDefault();
    if (this.closeOnEscape) this.requestClose("escape");
  }

  /** Whether a pointer event is on the backdrop: on the `<dialog>` element itself, outside the box. */
  #onBackdrop(e: MouseEvent) {
    if (e.target !== this.dialog) return false;
    const r = this.dialog!.getBoundingClientRect();
    return !(
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    );
  }

  /** Where the last press started: a close needs press and release on the backdrop. */
  #pressedOnBackdrop = false;

  #onPointerDown(e: PointerEvent) {
    this.#pressedOnBackdrop = this.#onBackdrop(e);
  }

  /** Backdrop clicks request a close with reason `outside` when `close-on-click-outside`. */
  #onClick(e: MouseEvent) {
    // A click on the <dialog> itself (not its content) is a click on the backdrop; when the press started inside the
    // box (selecting text, dragging) and ended outside, the browser still fires `click` on the dialog: ignored.
    const pressed = this.#pressedOnBackdrop;
    this.#pressedOnBackdrop = false;
    if (pressed && this.closeOnClickOutside && this.#onBackdrop(e))
      this.requestClose("outside");
  }

  // ── Live resize (hold and drag the header icon) ───────────────────────────

  /** `localStorage` key: an object `{ [size]: { width, height } }`, one custom size for each `size` of modal. */
  static readonly sizesKey = "nlc-modal-sizes";
  static readonly #gutter = 16;

  /** The `size` this modal shares its saved dimensions with (`wide` by default). */
  #sizeKey() {
    return this.getAttribute("size") || "wide";
  }

  /** Resizing makes sense on a desktop pointer and a modal that is not full screen or `auto` sized. */
  #canResize() {
    if (this.inline || !this.resizable || this.#sizeKey() === "auto")
      return false;
    const full = this.getAttribute("fullscreen");
    if (full !== null && full !== "mobile") return false;
    return !window.matchMedia("(max-width: 575.98px), (pointer: coarse)")
      .matches;
  }

  #readSizes(): Record<string, { width: number; height: number }> {
    try {
      const all = JSON.parse(localStorage.getItem(nlcModal.sizesKey) ?? "{}");
      return all && typeof all === "object" ? all : {};
    } catch {
      return {};
    }
  }

  /** Saves (or, with `undefined`, forgets) the custom size of this modal's `size`. */
  #saveSize(size: { width: number; height: number } | undefined) {
    const all = this.#readSizes();
    if (size) all[this.#sizeKey()] = size;
    else delete all[this.#sizeKey()];
    try {
      localStorage.setItem(nlcModal.sizesKey, JSON.stringify(all));
    } catch {
      /* private mode, quota: the size just lasts while the modal is open */
    }
  }

  /** Sets the size inline (clamped to the viewport) and centers the dialog in both directions. */
  #applySize(width: number, height: number) {
    const dialog = this.dialog;
    if (!dialog) return;
    const gutter = nlcModal.#gutter;
    const w = Math.min(
      Math.max(width, Math.min(320, window.innerWidth - 2 * gutter)),
      window.innerWidth - 2 * gutter,
    );
    const h = Math.min(Math.max(height, 160), window.innerHeight - 2 * gutter);
    dialog.style.width = `${Math.round(w)}px`;
    dialog.style.height = `${Math.round(h)}px`;
    dialog.style.maxHeight = `calc(100dvh - ${2 * gutter}px)`;
    dialog.style.margin = "auto";
  }

  /** Back to the size the CSS gives (`size`, `centered`…). */
  #clearSize() {
    const style = this.dialog?.style;
    if (style)
      for (const p of ["width", "height", "maxHeight", "margin"] as const)
        style[p] = "";
  }

  /** Applies the size saved for this modal's `size`, if any, when the modal opens. */
  #applySaved() {
    this.#clearSize();
    if (!this.#canResize()) return;
    const saved = this.#readSizes()[this.#sizeKey()];
    if (saved && Number.isFinite(saved.width) && Number.isFinite(saved.height))
      this.#applySize(saved.width, saved.height);
  }

  /**
   * Hold and drag: the dialog stays centered, so the corner under the pointer moves both edges (width = start +
   * 2 x dx, height = start - 2 x dy, the icon being at the top right). Pointer capture keeps the drag going outside
   * the dialog; the result is saved on release.
   */
  #onResizeStart(e: PointerEvent) {
    const dialog = this.dialog;
    if (!dialog || e.button !== 0 || this.expanded || !this.#canResize())
      return;
    e.preventDefault();
    window.getSelection()?.removeAllRanges();
    const handle = e.currentTarget as HTMLElement;
    handle.setPointerCapture(e.pointerId);
    const sign = getComputedStyle(this).direction === "rtl" ? -1 : 1;
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = dialog.offsetWidth;
    const startH = dialog.offsetHeight;
    let moved = false;
    const move = (m: PointerEvent) => {
      moved = true;
      this.#applySize(
        startW + 2 * sign * (m.clientX - startX),
        startH - 2 * (m.clientY - startY),
      );
    };
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
      dialog.classList.remove("resizing");
      if (moved)
        this.#saveSize({
          width: dialog.offsetWidth,
          height: dialog.offsetHeight,
        });
    };
    dialog.classList.add("resizing");
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  }

  /** Arrow keys on the focused icon resize by 16px (Shift: 64px): right/up grow, left/down shrink. */
  #onResizeKey(e: KeyboardEvent) {
    const dialog = this.dialog;
    const step = (e.shiftKey ? 64 : 16) * 2;
    const delta: Record<string, [number, number]> = {
      ArrowRight: [step, 0],
      ArrowLeft: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const d = delta[e.key];
    if (!dialog || !d || !this.#canResize()) return;
    e.preventDefault();
    this.#applySize(dialog.offsetWidth + d[0], dialog.offsetHeight + d[1]);
    this.#saveSize({ width: dialog.offsetWidth, height: dialog.offsetHeight });
  }

  /** Double click on the icon: the size of this `size` of modal goes back to the default. */
  #resetSize() {
    this.#saveSize(undefined);
    this.#clearSize();
  }

  /**
   * Drives the native dialog from `opened`: `showModal()` (top layer, inert page, native
   * focus handling), scroll lock and enter transition; on close, waits for the exit
   * transition before `dialog.close()` and the unlock. Skips the initial closed state.
   * Fires `nlc-open` / `nlc-close`.
   */
  protected override async updated(changed: PropertyValues) {
    this.#observe();
    this.#watchFooter();
    if (!this.renderRoot.querySelector('[part="footer"]'))
      this.dialog?.style.setProperty("--_foot", "0px");
    this.toggleAttribute(
      "data-no-header",
      !this.heading && !this.hasSlot("title") && !this.withCloseButton,
    );
    if (
      !changed.has("opened") ||
      (changed.get("opened") === undefined && !this.opened)
    )
      return;
    const dialog = this.dialog!;
    if (this.opened) {
      if (!dialog.open) {
        this.#applySaved();
        if (this.inline) dialog.show();
        else dialog.showModal();
      }
      if (this.lockScroll && !this.inline && !this.#locked) {
        lockScroll();
        this.#locked = true;
      }
      this.emit("nlc-open");
      if (this.hotkeys && !this.inline) this.#hotkeys.start();
      const done = runTransition(dialog, this.transition, "in");
      this.#fadeBackdrop("in");
      await done;
    } else {
      this.#hotkeys.stop();
      const done = runTransition(dialog, this.transition, "out");
      this.#fadeBackdrop("out");
      await done;
      dialog.close();
      this.#clearSize();
      this.expanded = false;
      if (this.#locked) {
        unlockScroll();
        this.#locked = false;
      }
      this.emit("nlc-close");
    }
  }

  #backdropAnim: Animation | undefined;

  /** Fades `::backdrop`, which `runTransition` cannot target (instant with reduced motion). */
  #fadeBackdrop(direction: "in" | "out") {
    this.#backdropAnim?.cancel();
    if (prefersReducedMotion()) return;
    this.#backdropAnim = this.dialog?.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      {
        duration: themeDuration(this),
        direction: direction === "in" ? "normal" : "reverse",
        fill: "both",
        pseudoElement: "::backdrop",
      },
    );
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#observer = undefined;
    this.#children.disconnect();
    window.removeEventListener(MODAL_LOOK_EVENT, this.#onLook);
    this.#footerSeen = undefined;
    this.#hotkeys.stop();
    if (this.#locked) {
      unlockScroll();
      this.#locked = false;
    }
  }

  /** Wraps an optional slot in an element with the same part name, if it has content. */
  protected optionalSlot(name: string) {
    return this.hasSlot(name)
      ? html`<div part=${name}><slot name=${name}></slot></div>`
      : nothing;
  }

  /**
   * Title and close button; the richer layout (icon, badge, meta) is used only when one of
   * those slots has content. Nothing is rendered without title and close button.
   */
  protected renderHeader() {
    const hasTitle = this.heading || this.hasSlot("title");
    if (!hasTitle && !this.withCloseButton) return nothing;
    const title = hasTitle
      ? html`<h2 part="title" id=${this.titleId}>
          <slot name="title">${this.heading}</slot>
        </h2>`
      : nothing;
    const sub = this.subheading
      ? html`<span part="subheading"
          ><span aria-hidden="true">·</span> ${this.subheading}</span
        >`
      : nothing;
    const rich =
      !!this.subheading ||
      ["icon", "badge", "meta"].some((n) => this.hasSlot(n));
    return html`<header part="header">
      ${
        rich
          ? html`${this.optionalSlot("icon")}
              <div part="heading">
                <div class="title-row">
                  ${title}${sub}${this.optionalSlot("badge")}
                </div>
                ${this.optionalSlot("meta")}
              </div>`
          : title
      }
      ${this.optionalSlot("header-actions")} ${this.#commands()}
    </header>`;
  }

  /** *Close*, a vertical line and the size switch. */
  #commands() {
    const expand = this.#sizeSwitch();
    const close = this.withCloseButton
      ? html`<button
          part="close"
          type="button"
          data-action="close"
          aria-label=${this.closeLabel}
          @click=${() => this.requestClose("button")}
        >
          ${iconClose}<span class="close-label">${this.closeLabel}</span>
        </button>`
      : nothing;
    if (expand === nothing && close === nothing) return nothing;
    return html`<div class="commands">
      ${close}${expand !== nothing && close !== nothing ? html`<span class="vsep" aria-hidden="true"></span>` : nothing}${expand}
    </div>`;
  }

  /**
   * The size switch: *Full screen* on the left, *Resize* on the right (the current one
   * filled). *Resize* leaves full screen on a click and, held and dragged, resizes the dialog (double click: the default
   * size). Without a resize (`resizable="false"`, a phone, a touch screen) *Full screen* alone toggles.
   */
  #sizeSwitch() {
    const canExpand =
      this.expandable && !this.inline && this.getAttribute("size") !== "auto";
    const canResize =
      this.resizable && !this.inline && this.#sizeKey() !== "auto";
    if (!canExpand && !canResize) return nothing;
    const set = (expanded: boolean) => {
      if (this.expanded === expanded) return;
      this.expanded = expanded;
      this.emit("nlc-expand", { expanded });
    };
    return html`<div
      class="sizes"
      part="size-switch"
      role="group"
      aria-label=${str("sizeMode")}
    >
      ${
        canExpand
          ? html`<button
              part="expand"
              type="button"
              class="seg ${this.expanded ? "on" : ""}"
              data-action="fullscreen"
              title=${this.expanded ? this.shrinkLabel : this.expandLabel}
              aria-label=${this.expandLabel}
              aria-pressed=${this.expanded ? "true" : "false"}
              @click=${() => set(canResize ? true : !this.expanded)}
            >
              ${iconExpandScreen}
            </button>`
          : nothing
      }
      ${
        canResize
          ? html`<button
              part="resize"
              type="button"
              class="seg ${this.expanded ? "" : "on"}"
              data-action="resize"
              title=${str("resize")}
              aria-label=${str("resize")}
              aria-pressed=${this.expanded ? "false" : "true"}
              @click=${() => set(false)}
              @pointerdown=${this.#onResizeStart}
              @mousedown=${(e: Event) => e.preventDefault()}
              @keydown=${this.#onResizeKey}
              @dblclick=${this.#resetSize}
            >
              ${iconResize}
            </button>`
          : nothing
      }
    </div>`;
  }

  #body() {
    if (!this.sheet) return html`<slot></slot>`;
    // Paper: the sheets of the stack under it; Material: the sheet alone, filling the body.
    return html`<nlc-paper-stack part="sheet" ?single=${this.look === "metro"}
      ><slot></slot
    ></nlc-paper-stack>`;
  }

  override render() {
    return html`<dialog
      part="dialog"
      aria-labelledby=${this.heading || this.hasSlot("title") ? this.titleId : nothing}
      @cancel=${this.#onCancel}
      @keydown=${this.#onKeydown}
      @pointerdown=${this.#onPointerDown}
      @click=${this.#onClick}
    >
      ${this.renderHeader()} ${this.optionalSlot("subheader")}
      <div part="body">${this.#body()}</div>
      ${
        this.hasSlot("footer") || this.hasSlot("footer-start")
          ? html`<footer part="footer">
              ${this.optionalSlot("footer-start")}
              <div part="actions"><slot name="footer"></slot></div>
            </footer>`
          : nothing
      }
    </dialog>`;
  }
}

const screenIcon = (d: string) =>
  html`<svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    ${svg`<path d=${d} />`}
  </svg>`;
const iconExpandScreen = screenIcon("M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");

define("nlc-modal", nlcModal);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-modal": nlcModal;
  }
}
