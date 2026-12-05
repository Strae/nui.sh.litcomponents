import { css, html, nothing } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { segmentStyles } from "../../core/segment-styles";
import { str } from "../../core/strings";
import "../button/button";

/** Detail of `nlc-select` of a carousel item. */
export interface NlcCarouselSelect {
  /** The `value` of the item (its position when it has none). */
  value: string;
}

/**
 * A card of `nlc-carousel`: a button with a small caps line (`heading`, e.g. "2 · Create record"), a `label` and an
 * optional `description` (two lines at most), outlined in the color of its `tone`.
 *
 * Attributes: `tone` (`entity|field|value|rule|system`), `heading`, `label`, `description`, `value`, `current`
 * (the open card: a ring).
 *
 * @fires nlc-select - `detail: { value }` when the card is activated
 * @csspart card / heading / label / description
 */
export class nlcCarouselItem extends nlcElement {
  static override styles = [
    nlcElement.styles,
    segmentStyles,
    css`
      :host {
        flex: 0 0 var(--nlc-carousel-item-width, 11rem);
        min-width: 0;
        scroll-snap-align: start;
        display: grid;
        min-width: 0;
        --_tone: var(--nlc-color-text-muted, #666);
      }
      :host([tone="entity"]) {
        --_tone: var(--_seg-entity);
      }
      :host([tone="field"]) {
        --_tone: var(--_seg-field);
      }
      :host([tone="value"]) {
        --_tone: var(--_seg-value);
      }
      :host([tone="rule"]) {
        --_tone: var(--_seg-root);
      }
      :host([tone="system"]) {
        --_tone: var(--_seg-system);
      }
      [part="card"] {
        min-width: 0;
        display: grid;
        align-content: start;
        gap: 0.2rem;
        text-align: start;
        padding: 0.5rem 0.65rem;
        border: 1.5px solid var(--_tone);
        border-radius: var(--nlc-radius-md, 8px);
        background: var(--nlc-color-card, #fff);
        color: var(--_tone);
        cursor: pointer;
        font: inherit;
      }
      [part="card"]:hover {
        background: color-mix(
          in srgb,
          var(--_tone) 8%,
          var(--nlc-color-card, #fff)
        );
      }
      [part="card"]:focus-visible {
        outline: 2px solid var(--nlc-color-focus, currentColor);
        outline-offset: 2px;
      }
      :host([current]) [part="card"] {
        box-shadow: 0 0 0 2px var(--_tone);
      }
      [part="heading"] {
        font: 700 0.72rem var(--nlc-font-family-monospace, monospace);
        letter-spacing: 0.06em;
        text-transform: uppercase;
        overflow-wrap: anywhere;
      }
      [part="label"] {
        color: var(--nlc-color-text, inherit);
        font-weight: 600;
        overflow-wrap: anywhere;
      }
      [part="description"] {
        color: var(--nlc-color-text-muted, #666);
        font-size: 0.8rem;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
    `,
  ];
  static override properties = {
    tone: { reflect: true },
    heading: {},
    label: {},
    description: {},
    value: {},
    current: { type: Boolean, reflect: true },
  };
  declare tone: string;
  declare heading: string;
  declare label: string;
  declare description: string;
  declare value: string;
  declare current: boolean;

  #internals = this.attachInternals();

  constructor() {
    super();
    this.tone = this.heading = this.label = this.description = this.value = "";
    this.current = false;
    this.#internals.role = "listitem";
  }

  override render() {
    return html`<button
      part="card"
      type="button"
      aria-current=${this.current ? "true" : "false"}
      @click=${() =>
        this.emit<NlcCarouselSelect>("nlc-select", {
          value:
            this.value ||
            String([...(this.parentElement?.children ?? [])].indexOf(this)),
        })}
    >
      ${
        this.heading
          ? html`<span part="heading">${this.heading}</span>`
          : nothing
      }
      <span part="label"><slot>${this.label}</slot></span>
      ${
        this.description
          ? html`<span part="description">${this.description}</span>`
          : nothing
      }
    </button>`;
  }
}

/**
 * A row of cards that scrolls sideways (the sections of a guided editor, or the elements of the same type): arrows
 * on both sides scroll by about one card, the track also scrolls with the wheel and by touch, and snaps to the cards.
 *
 * Attributes: `previous-label`, `next-label` (names of the arrows; default `str()` keys `carouselPrevious` and
 * `carouselNext`).
 *
 * @slot - `nlc-carousel-item` elements
 * @csspart track / arrow
 * @cssprop --nlc-carousel-item-width (11rem)
 */
export class nlcCarousel extends nlcElement {
  static override styles = [
    nlcElement.styles,
    css`
      :host {
        display: flex;
        align-items: stretch;
        gap: var(--nlc-space-xs, 0.4rem);
        min-width: 0;
        max-width: 100%;
      }
      [part="track"] {
        flex: 1;
        min-width: 0;
        display: flex;
        gap: var(--nlc-space-sm, 0.6rem);
        overflow-x: auto;
        scroll-snap-type: x proximity;
        padding-block: 0.25rem;
        scrollbar-width: thin;
      }
      [part="arrow"] {
        align-self: center;
      }
    `,
  ];
  static override properties = {
    previousLabel: { attribute: "previous-label" },
    nextLabel: { attribute: "next-label" },
  };
  declare previousLabel: string;
  declare nextLabel: string;

  constructor() {
    super();
    this.previousLabel = this.nextLabel = "";
  }

  #scroll(direction: number) {
    const track = this.renderRoot.querySelector<HTMLElement>("[part=track]");
    const first = this.firstElementChild as HTMLElement | null;
    const step = (first?.offsetWidth ?? 192) + 12;
    track?.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  override render() {
    return html`<nlc-button
        part="arrow"
        size="xs"
        variant="subtle"
        aria-label=${this.previousLabel || str("carouselPrevious")}
        @click=${() => this.#scroll(-1)}
        >‹</nlc-button
      >
      <div part="track" role="list"><slot></slot></div>
      <nlc-button
        part="arrow"
        size="xs"
        variant="subtle"
        aria-label=${this.nextLabel || str("carouselNext")}
        @click=${() => this.#scroll(1)}
        >›</nlc-button
      >`;
  }
}

define("nlc-carousel-item", nlcCarouselItem);
define("nlc-carousel", nlcCarousel);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-carousel-item": nlcCarouselItem;
    "nlc-carousel": nlcCarousel;
  }
}
