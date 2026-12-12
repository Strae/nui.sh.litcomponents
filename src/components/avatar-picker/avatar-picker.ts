import { html, nothing, unsafeCSS } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { nlcElement, define } from "../../core/nlc-element";
import "../avatar/avatar";
import styles from "./avatar-picker.scss?inline";

/** An option in `nlc-avatar-picker`. */
export interface NlcAvatarChoice {
  /** Unique value within the group. */
  value: string;
  /** Text below the avatar. */
  label: string;
  /** Image URL, including data URLs. */
  src?: string;
  /** Name used to derive fallback initials; defaults to `label`. */
  name?: string;
  description?: string;
  disabled?: boolean;
}

/**
 * Selects one avatar from a grid of cards. The selected card has a thick
 * outline. Arrow keys move and select, Home and End select the first or last
 * enabled card, and Tab leaves the group.
 *
 * @tag nlc-avatar-picker
 * @property {NlcAvatarChoice[]} items - Choices; the attribute accepts a JSON array
 * @property {string} value - Selected value
 * @property {string} label - Accessible name of the radio group
 * @property {boolean} disabled - Disables the entire group
 * @property {"xs" | "sm" | "md" | "lg" | "xl"} size - Avatar size, defaults to `lg`
 * @property {boolean} loading - Marks the group busy and disables its cards
 * @fires change - Bubbles and is composed; `detail: { value }` when the user changes the selection
 * @csspart card - Radio button for a choice
 * @csspart avatar - Avatar within a card
 * @csspart label - Label below the avatar
 * @csspart description - Optional description below the label
 * @cssprop --nlc-avatar-picker-min - Minimum card width (default `7.5rem`)
 */
export class nlcAvatarPicker extends nlcElement {
  static override styles = [nlcElement.styles, unsafeCSS(styles)];
  static override properties = {
    items: { type: Array },
    value: {},
    label: {},
    disabled: { type: Boolean },
    size: {},
    loading: { type: Boolean },
  };
  declare items: NlcAvatarChoice[];
  declare value: string;
  declare label: string;
  declare disabled: boolean;
  declare size: "xs" | "sm" | "md" | "lg" | "xl";
  declare loading: boolean;

  constructor() {
    super();
    this.items = [];
    this.value = this.label = "";
    this.disabled = this.loading = false;
    this.size = "lg";
  }

  #pick(item: NlcAvatarChoice) {
    if (
      this.disabled ||
      this.loading ||
      item.disabled ||
      item.value === this.value
    )
      return;
    this.value = item.value;
    this.emit("change", { value: item.value });
  }

  #key(event: KeyboardEvent, items: NlcAvatarChoice[], index: number) {
    if (this.disabled || this.loading) return;
    const enabled = items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !item.disabled);
    const position = enabled.findIndex((entry) => entry.index === index);
    if (position === -1) return;

    let nextPosition: number;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextPosition = (position + 1) % enabled.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextPosition = (position + enabled.length - 1) % enabled.length;
        break;
      case "Home":
        nextPosition = 0;
        break;
      case "End":
        nextPosition = enabled.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const next = enabled[nextPosition]!;
    this.renderRoot.querySelectorAll("button")[next.index]?.focus();
    this.#pick(next.item);
  }

  override render() {
    const items = Array.isArray(this.items) ? this.items : [];
    const unavailable = this.disabled || this.loading;
    const selected = items.findIndex((item) => item.value === this.value);
    const tabStop =
      items[selected] && !items[selected].disabled
        ? selected
        : items.findIndex((item) => !item.disabled);
    return html`<div
      role="radiogroup"
      aria-label=${this.label}
      aria-busy=${this.loading ? "true" : "false"}
      aria-disabled=${unavailable ? "true" : "false"}
    >
      ${items.map(
        (item, index) =>
          html`<button
            type="button"
            part="card"
            role="radio"
            aria-label=${item.label}
            aria-describedby=${ifDefined(item.description ? `description-${index}` : undefined)}
            aria-checked=${index === selected ? "true" : "false"}
            tabindex=${!unavailable && index === tabStop ? 0 : -1}
            ?disabled=${unavailable || item.disabled}
            @click=${() => this.#pick(item)}
            @keydown=${(event: KeyboardEvent) => this.#key(event, items, index)}
          >
            <nlc-avatar
              part="avatar"
              aria-hidden="true"
              size=${this.size}
              src=${ifDefined(item.src)}
              .name=${item.name ?? item.label}
            ></nlc-avatar>
            <span part="label">${item.label}</span>
            ${
              item.description
                ? html`<span part="description" id="description-${index}"
                    >${item.description}</span
                  >`
                : nothing
            }
          </button>`,
      )}
    </div>`;
  }
}

define("nlc-avatar-picker", nlcAvatarPicker);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-avatar-picker": nlcAvatarPicker;
  }
}
