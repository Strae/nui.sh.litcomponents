/**
 * Alt hotkeys for the buttons of a modal: every visible, enabled `nlc-button` inside the modal (also in the shadow
 * roots of the components it hosts, such as a form) gets an Alt + letter, hinted over its corner while Alt is held; the key is
 * the first letter of its label that is free, else a digit. While the modal is open the keys click the buttons (the
 * keys are by position: `event.code`, so they do not depend on the layout). Re-scans while open, because the buttons
 * of a form or of a workflow step change.
 */
const isMac = () =>
  typeof navigator !== "undefined" &&
  /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

const MARK = "data-nlc-hotkey";

/**
 * The hint of a hotkey on a button, the same everywhere: in square brackets, small capitals in the theme's mono font,
 * on a small chip of the card color (`[alt+s]`, `[1]`). `alt`: the key is pressed with Alt (⌥ on a Mac).
 */
export function hotkeyText(key: string, alt = false): string {
  return `[${alt ? (isMac() ? "⌥" : "alt+") : ""}${key}]`.toLowerCase();
}

/**
 * Inline style of a hotkey hint (it lands in any shadow root, so it carries its own style). A hint is an overlay: it
 * takes no room in the layout (absolute, in the top-right corner of its positioned ancestor, e.g. the button) and is
 * shown only while Alt is held (`trackHotkeyHints`), through `--nlc-hotkey-hint-display`, which crosses the shadow
 * roots; a component may set that variable itself to show its hints (e.g. while a bar is armed).
 */
export const HOTKEY_HINT_STYLE =
  "display:var(--nlc-hotkey-hint-display,none);position:absolute;inset-block-start:1px;inset-inline-end:1px;z-index:3;" +
  "pointer-events:none;padding:0 .3rem;border-radius:calc(var(--nlc-radius-lg,.5rem)/2);" +
  "background:var(--nlc-color-card,#fff);color:var(--nlc-color-text,#222);box-shadow:var(--nlc-shadow-sm,0 1px 2px #0002);" +
  "font-family:var(--nlc-font-family-mono,var(--nlc-font-family-monospace,ui-monospace,monospace));" +
  "font-variant-caps:all-small-caps;font-size:.75rem;font-weight:700;letter-spacing:.02em;line-height:1.3;white-space:nowrap";

let tracking = false;

/**
 * Shows the hotkey hints of the page while Alt (⌥) is held: sets `--nlc-hotkey-hint-display` on `<html>` on the Alt
 * keydown and removes it on its keyup, when the window loses focus or the page is hidden. Idempotent.
 */
export function trackHotkeyHints() {
  if (tracking || typeof window === "undefined") return;
  tracking = true;
  const root = document.documentElement;
  const show = (on: boolean) =>
    on
      ? root.style.setProperty("--nlc-hotkey-hint-display", "inline-block")
      : root.style.removeProperty("--nlc-hotkey-hint-display");
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Alt") show(true);
    },
    true,
  );
  window.addEventListener(
    "keyup",
    (event) => {
      if (event.key === "Alt" || !event.altKey) show(false);
    },
    true,
  );
  window.addEventListener("blur", () => show(false));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) show(false);
  });
}

/** Every element under `root`, through the shadow roots. */
function* deepElements(root: ParentNode): Generator<Element> {
  for (const element of root.querySelectorAll("*")) {
    yield element;
    if (element.shadowRoot) yield* deepElements(element.shadowRoot);
  }
}

const labelOf = (button: Element) =>
  [...button.childNodes]
    // Text and elements only: the markers Lit leaves are comments.
    .filter(
      (node) =>
        node.nodeType === Node.TEXT_NODE || node.nodeType === Node.ELEMENT_NODE,
    )
    .filter(
      (node) =>
        !(
          node instanceof Element &&
          (node.hasAttribute(MARK) ||
            node.getAttribute("slot") === "left-section")
        ),
    )
    .map((node) => node.textContent ?? "")
    .join("")
    .trim();

const visible = (element: Element) => element.getClientRects().length > 0;

export class ModalHotkeys {
  #host: HTMLElement;
  #assigned = new Map<Element, { key: string; label: string }>();
  #timer = 0;

  constructor(host: HTMLElement) {
    this.#host = host;
    trackHotkeyHints();
  }

  start() {
    window.addEventListener("keydown", this.#onKey, true);
    this.#scan();
    this.#timer = window.setInterval(() => this.#scan(), 300);
  }

  stop() {
    window.removeEventListener("keydown", this.#onKey, true);
    window.clearInterval(this.#timer);
    for (const button of this.#assigned.keys())
      button.querySelector(`[${MARK}]`)?.remove();
    this.#assigned.clear();
  }

  #buttons(): Element[] {
    const found: Element[] = [];
    for (const root of [this.#host, this.#host.shadowRoot].filter(
      Boolean,
    ) as ParentNode[])
      for (const element of deepElements(root))
        if (
          element.localName === "nlc-button" &&
          visible(element) &&
          !element.hasAttribute("disabled") &&
          labelOf(element)
        )
          found.push(element);
    return found;
  }

  #scan() {
    const buttons = this.#buttons();
    for (const [element, { label }] of [...this.#assigned]) {
      // A button that went, or whose label changed (a step of a workflow reuses it), gets its key again.
      if (!buttons.includes(element) || labelOf(element) !== label) {
        element.querySelector(`[${MARK}]`)?.remove();
        this.#assigned.delete(element);
      }
    }
    const used = new Set(
      [...this.#assigned.values()].map((entry) => entry.key),
    );
    for (const button of buttons) {
      if (this.#assigned.has(button)) continue;
      const label = labelOf(button);
      const letters = [...label.toUpperCase()].filter((char) =>
        /[A-Z]/.test(char),
      );
      const key = [...letters, ..."123456789"].find((char) => !used.has(char));
      if (!key) continue;
      used.add(key);
      this.#assigned.set(button, { key, label });
      const hint = document.createElement("span");
      hint.setAttribute(MARK, key);
      hint.setAttribute("slot", "right-section");
      hint.setAttribute("aria-hidden", "true");
      hint.textContent = hotkeyText(key, true);
      hint.style.cssText = HOTKEY_HINT_STYLE;
      button.append(hint);
      button.setAttribute("aria-keyshortcuts", `Alt+${key}`);
    }
  }

  #onKey = (event: KeyboardEvent) => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const key =
      /^Key([A-Z])$/.exec(event.code)?.[1] ??
      /^Digit([1-9])$/.exec(event.code)?.[1];
    if (!key) return;
    this.#scan();
    const button = [...this.#assigned].find(
      ([, assigned]) => assigned.key === key,
    )?.[0] as HTMLElement | undefined;
    if (!button) return;
    // The modal has the keys while it is open: nothing behind it (the page docks) sees them.
    event.preventDefault();
    event.stopImmediatePropagation();
    button.click();
  };
}
