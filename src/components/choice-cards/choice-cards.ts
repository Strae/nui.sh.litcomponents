import { css, html } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { segmentStyles } from "../../core/segment-styles";

/** A card of `nlc-choice-cards`. */
export interface NlcChoice {
  value: string;
  label: string;
  description?: string;
  /** Outline color: `entity|field|value|rule|system` (same colors as the path segments). */
  tone?: string;
  disabled?: boolean;
}

/**
 * A choice among a few options shown as **colored cards** (a title and a line of description each), the selected one
 * with a thick outline: the type picker of the field editor. A radio group: arrows move and select, Tab leaves it.
 * Prefer it over a select when the options are fewer than about a dozen and their descriptions help to choose.
 *
 * Properties: `items` (`NlcChoice[]`), `value`, `label` (accessible name), `disabled`.
 *
 * @fires change - `detail: { value }` when the selection changes
 * @csspart card / title / description
 */
export class nlcChoiceCards extends nlcElement {
  static override styles = [
    nlcElement.styles,
    segmentStyles,
    css`
      :host {
        display: block;
      }
      [role="radiogroup"] {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
        gap: var(--nlc-space-sm, 0.6rem);
      }
      button {
        all: unset;
        box-sizing: border-box;
        display: grid;
        gap: 0.15rem;
        padding: 0.6rem 0.8rem;
        border: 1.5px solid var(--_t, var(--nlc-color-border, #ccc));
        border-radius: var(--nlc-radius-md, 8px);
        background: var(--nlc-color-card, #fff);
        cursor: pointer;
      }
      button:hover {
        background: color-mix(
          in srgb,
          var(--_t, #888) 8%,
          var(--nlc-color-card, #fff)
        );
      }
      button[aria-checked="true"] {
        border-width: 3px;
        padding: calc(0.6rem - 1.5px) calc(0.8rem - 1.5px);
        border-color: var(--_sel, var(--_t, currentColor));
      }
      button:focus-visible {
        outline: 2px solid var(--nlc-color-focus, currentColor);
        outline-offset: 2px;
      }
      button[disabled] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      [part="title"] {
        font-weight: 700;
      }
      [part="description"] {
        color: var(--nlc-color-text-muted, #666);
        font-size: var(--nlc-font-size-sm, 0.85rem);
      }
      .entity {
        --_t: var(--_seg-entity);
      }
      .field {
        --_t: var(--_seg-field);
      }
      .value {
        --_t: var(--_seg-value);
      }
      .rule {
        --_t: var(--_seg-root);
      }
      .system {
        --_t: var(--_seg-system);
      }
      :host {
        --_sel: var(--nlc-choice-selected, var(--_seg-field));
      }
    `,
  ];
  static override properties = {
    items: { attribute: false },
    value: {},
    label: {},
    disabled: { type: Boolean },
  };
  declare items: NlcChoice[];
  declare value: string;
  declare label: string;
  declare disabled: boolean;

  constructor() {
    super();
    this.items = [];
    this.value = this.label = "";
    this.disabled = false;
  }

  #pick(value: string) {
    if (this.disabled || value === this.value) return;
    this.value = value;
    this.emit("change", { value });
  }

  #key(event: KeyboardEvent, index: number) {
    const enabled = this.items
      .map((c, i) => ({ c, i }))
      .filter((x) => !x.c.disabled);
    const pos = enabled.findIndex((x) => x.i === index);
    const delta =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (!delta || !enabled.length) return;
    event.preventDefault();
    const next = enabled[(pos + delta + enabled.length) % enabled.length]!;
    this.#pick(next.c.value);
    this.updateComplete.then(() =>
      (
        this.renderRoot.querySelectorAll("button")[next.i] as
          HTMLElement | undefined
      )?.focus(),
    );
  }

  override render() {
    return html`<div role="radiogroup" aria-label=${this.label}>
      ${this.items.map(
        (c, i) =>
          html`<button
            type="button"
            part="card"
            class=${c.tone ?? ""}
            role="radio"
            aria-checked=${c.value === this.value ? "true" : "false"}
            tabindex=${c.value === this.value || (!this.value && i === 0) ? "0" : "-1"}
            ?disabled=${this.disabled || c.disabled}
            @click=${() => this.#pick(c.value)}
            @keydown=${(e: KeyboardEvent) => this.#key(e, i)}
          >
            <span part="title">${c.label}</span>
            ${c.description ? html`<span part="description">${c.description}</span>` : ""}
          </button>`,
      )}
    </div>`;
  }
}

define("nlc-choice-cards", nlcChoiceCards);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-choice-cards": nlcChoiceCards;
  }
}
