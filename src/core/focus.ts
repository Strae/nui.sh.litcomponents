import type { ReactiveController, ReactiveControllerHost } from "lit";

const TABBABLE =
  'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),' +
  "select:not([disabled]),textarea:not([disabled]),iframe,audio[controls],video[controls]," +
  '[contenteditable]:not([contenteditable="false"]),[tabindex]';

function isVisible(el: Element) {
  return (el as HTMLElement).checkVisibility?.() ?? true;
}

/** Tabbable elements in composed-tree order (traverses open shadow roots and slots). */
export function getTabbables(root: Element | ShadowRoot): HTMLElement[] {
  const out: HTMLElement[] = [];
  const walk = (node: Element | ShadowRoot) => {
    const children =
      node instanceof HTMLSlotElement
        ? node.assignedElements({ flatten: true })
        : Array.from(node.children);
    for (const child of children) {
      const el = child as HTMLElement;
      if (el.hasAttribute("inert") || !isVisible(el)) continue;
      if (
        el.matches(TABBABLE) &&
        el.tabIndex >= 0 &&
        !el.hasAttribute("disabled")
      )
        out.push(el);
      // Focusable custom elements delegate focus to their shadow content.
      if (el.shadowRoot) walk(el.shadowRoot);
      else walk(el);
    }
  };
  walk(root);
  return out;
}

/** Deepest focused element, through shadow roots. */
export function activeElement(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

/**
 * Keeps Tab / Shift+Tab focus within the host while `active`.
 * Prefer native `<dialog>.showModal()` (which makes the rest inert) when possible.
 */
export class FocusTrapController implements ReactiveController {
  #active = false;
  #restore: HTMLElement | null = null;

  constructor(
    private host: ReactiveControllerHost & HTMLElement,
    private root: () => Element | ShadowRoot = () => host,
  ) {
    host.addController(this);
  }

  get active() {
    return this.#active;
  }

  /**
   * Starts trapping Tab and remembers the focused element for `deactivate()`. With
   * `initialFocus`, focuses the host's `[data-autofocus]` child, else the first tabbable,
   * on the next frame (after the content is rendered and visible).
   */
  activate(initialFocus = true) {
    if (this.#active) return;
    this.#active = true;
    this.#restore = activeElement() as HTMLElement | null;
    document.addEventListener("keydown", this.#onKey, true);
    if (initialFocus)
      requestAnimationFrame(() => {
        const auto = this.host.querySelector<HTMLElement>("[data-autofocus]");
        (auto ?? getTabbables(this.root())[0])?.focus();
      });
  }

  /** Stops trapping; optionally returns focus to the element focused before `activate()`. */
  deactivate(restoreFocus = true) {
    if (!this.#active) return;
    this.#active = false;
    document.removeEventListener("keydown", this.#onKey, true);
    if (restoreFocus) this.#restore?.focus?.();
    this.#restore = null;
  }

  /**
   * Wraps Tab at the ends of the tabbable list (recomputed on every press, so dynamic
   * content is handled). Focus outside the list is pulled back in; with no tabbable
   * element, Tab is swallowed.
   */
  #onKey = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const list = getTabbables(this.root());
    if (!list.length) return e.preventDefault();
    const current = activeElement();
    const first = list[0]!;
    const last = list[list.length - 1]!;
    const idx = list.indexOf(current as HTMLElement);
    if (e.shiftKey && (idx <= 0 || current === first)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (idx === -1 || current === last)) {
      e.preventDefault();
      first.focus();
    }
  };

  hostDisconnected() {
    this.deactivate(false);
  }
}
