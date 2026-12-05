import { css, html } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { iconCheck, iconCopy } from "../../core/icons";
import { str } from "../../core/strings";

/** Copies text to the clipboard (with a fallback for non-secure contexts). */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/**
 * Copies `value` to the clipboard when its content is clicked, and reflects `copied`
 * for `timeout` ms (style with `[copied]` or use the `copied` slot).
 * Without slotted content it renders a small icon button.
 *
 * Attributes: `value`, `timeout` (ms, default 1500), `label` / `copied-label`
 * (accessible names / visible texts).
 *
 * @slot - Trigger (e.g. a `nlc-button`); shown while not copied
 * @slot copied - Trigger content while copied (falls back to the default slot)
 * @csspart button
 * @fires nlc-copy - `detail: { value, ok }`
 */
export class nlcCopyButton extends nlcElement {
  static override styles = css`
    :host {
      display: inline-block;
    }
    [part="button"] {
      all: unset;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-width: 30px;
      height: 30px;
      padding: 0 6px;
      border-radius: var(--nlc-radius-sm);
      color: var(--nlc-color-text-muted);
      font-size: var(--nlc-font-size-xs);
      cursor: pointer;
    }
    [part="button"]:hover {
      background: var(--nlc-color-surface);
      color: var(--nlc-color-text);
    }
    [part="button"]:focus-visible {
      outline: 2px solid var(--nlc-color-focus-ring);
    }
    :host([copied]) [part="button"] {
      color: var(--nlc-color-success);
    }
    svg {
      width: 16px;
      height: 16px;
    }
  `;
  static override properties = {
    value: {},
    timeout: { type: Number },
    label: {},
    copiedLabel: { attribute: "copied-label" },
    copied: { type: Boolean, reflect: true },
  };
  declare value: string;
  declare timeout: number;
  declare label: string;
  declare copiedLabel: string;
  declare copied: boolean;

  #timer = 0;

  constructor() {
    super();
    this.value = "";
    this.timeout = 1500;
    this.label = str("copy");
    this.copiedLabel = str("copied");
    this.copied = false;
  }

  /** Copies `value` now. */
  async copy() {
    const ok = await copyText(this.value);
    this.copied = ok;
    clearTimeout(this.#timer);
    this.#timer = window.setTimeout(() => (this.copied = false), this.timeout);
    this.emit("nlc-copy", { value: this.value, ok });
  }

  override render() {
    if (this.hasSlot("") || this.childElementCount > 0)
      return html`<span @click=${this.copy}
        >${
          this.copied && this.hasSlot("copied")
            ? html`<slot name="copied"></slot>`
            : html`<slot></slot>`
        }</span
      >`;
    return html`<button
      part="button"
      type="button"
      aria-label=${this.copied ? this.copiedLabel : this.label}
      title=${this.copied ? this.copiedLabel : this.label}
      @click=${this.copy}
    >
      ${this.copied ? iconCheck : iconCopy}
    </button>`;
  }
}

define("nlc-copy-button", nlcCopyButton);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-copy-button": nlcCopyButton;
  }
}
