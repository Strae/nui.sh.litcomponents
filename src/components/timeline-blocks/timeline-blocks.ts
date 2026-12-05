import TimelineBlocksScss from "./timeline-blocks.scss?inline";
import { css, html, nothing, unsafeCSS } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import { segmentStyles } from "../../core/segment-styles";

/** What a block is, for its color (the same colors as the path segments). */
export type NlcBlockTone =
  "entity" | "field" | "value" | "rule" | "system" | (string & {});

/**
 * One block of `nlc-timeline-blocks`: an outlined card colored by `tone`, with a numbered ball on the line of the
 * timeline at its left and a small tag with the `heading`.
 *
 * Sections collapse by clicking the heading (`collapsible="false"` disables, `collapsed` starts closed; event `nlc-toggle`).
 * Attributes: `tone` (`entity|field|value|rule|system`, default neutral), `number` (text of the ball; empty: the
 * position in the container), `heading` (text of the tag).
 *
 * @slot - Content of the block
 * @slot heading - Content of the tag (overrides `heading`)
 * @csspart block / ball / tag / content
 * @cssprop --nlc-block-color - Overrides the color of the tone
 */
export class nlcTimelineBlock extends nlcElement {
  static override styles = [
    nlcElement.styles,
    segmentStyles,
    unsafeCSS(TimelineBlocksScss),
  ];
  static override properties = {
    tone: { reflect: true },
    number: {},
    heading: {},
    collapsible: { type: Boolean },
    collapsed: { type: Boolean, reflect: true },
    position: { state: true },
  };
  /** Whether the heading toggles the content (default true; `collapsible="false"` keeps it always open). */
  declare collapsible: boolean;
  /** Whether the content is hidden. */
  declare collapsed: boolean;
  declare tone: NlcBlockTone;
  declare number: string;
  declare heading: string;
  /** Position in the container (1-based), set by `nlc-timeline-blocks`. */
  declare position: number;

  constructor() {
    super();
    this.tone = "";
    this.number = this.heading = "";
    this.position = 0;
    this.collapsible = true;
    this.collapsed = false;
  }

  override render() {
    const ball = this.number || (this.position ? String(this.position) : "");
    return html`<section part="block">
      ${
        ball
          ? html`<span part="ball" aria-hidden="true">${ball}</span>`
          : nothing
      }
      ${
        this.heading || this.hasSlot("heading")
          ? html`<h4 part="tag">
              ${
                this.collapsible
                  ? html`<button
                      type="button"
                      class="tag toggle"
                      aria-expanded=${this.collapsed ? "false" : "true"}
                      @click=${() => {
                        this.collapsed = !this.collapsed;
                        this.dispatchEvent(
                          new CustomEvent("nlc-toggle", {
                            bubbles: true,
                            composed: true,
                            detail: { collapsed: this.collapsed },
                          }),
                        );
                      }}
                    >
                      <slot name="heading">${this.heading}</slot>
                      <span class="chev" aria-hidden="true"></span>
                    </button>`
                  : html`<span class="tag"
                      ><slot name="heading">${this.heading}</slot></span
                    >`
              }
            </h4>`
          : nothing
      }
      <div part="content" ?hidden=${this.collapsed}><slot></slot></div>
    </section>`;
  }
}

/**
 * The blocks of a guided editor as a timeline: a dashed vertical line with a numbered ball per block, each block an
 * outlined card colored by what it is. Children are `nlc-timeline-block`; the balls are numbered in order unless a
 * block sets its own `number`. Use it where the order of the blocks matters (steps, a sequence of blocks); the
 * attribute `plain` drops the line and the balls and keeps the outlined colored blocks, for forms whose sections
 * are not a sequence. Under 640px wide it is always plain.
 *
 * Attributes: `plain`.
 *
 * @slot - `nlc-timeline-block` elements
 * @csspart list
 */
export class nlcTimelineBlocks extends nlcElement {
  static override properties = { plain: { type: Boolean, reflect: true } };
  declare plain: boolean;
  constructor() {
    super();
    this.plain = false;
  }
  static override styles = [
    nlcElement.styles,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      :host([plain]) {
        --_ball-display: none;
      }
      :host([plain]) [part="list"] {
        padding-inline-start: 0;
      }
      :host([plain]) [part="list"]::before {
        display: none;
      }
      /* On narrow screens the line and the balls cost more width than they tell: blocks stack plain. */
      @media (max-width: 640px) {
        :host {
          --_ball-display: none;
        }
        [part="list"] {
          padding-inline-start: 0;
        }
        [part="list"]::before {
          display: none;
        }
      }
      [part="list"] {
        position: relative;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: var(--nlc-space-lg, 1.25rem);
        padding-inline-start: 3rem;
      }
      [part="list"]::before {
        content: "";
        position: absolute;
        inset-inline-start: 1rem;
        top: 1rem;
        bottom: 1rem;
        width: 2px;
        background: repeating-linear-gradient(
          var(--nlc-color-border, #ccc) 0 6px,
          transparent 6px 12px
        );
      }
    `,
  ];

  #number = () => {
    let n = 0;
    for (const child of this.children)
      if (child instanceof nlcTimelineBlock) child.position = ++n;
  };

  override connectedCallback() {
    super.connectedCallback();
    this.setAttribute("role", this.getAttribute("role") ?? "list");
  }

  override render() {
    return html`<div part="list" @slotchange=${this.#number}>
      <slot></slot>
    </div>`;
  }
}

define("nlc-timeline-block", nlcTimelineBlock);
define("nlc-timeline-blocks", nlcTimelineBlocks);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-timeline-block": nlcTimelineBlock;
    "nlc-timeline-blocks": nlcTimelineBlocks;
  }
}
