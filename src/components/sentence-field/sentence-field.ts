import { css, html, nothing } from "lit";
import { nlcElement, define } from "../../core/nlc-element";
import "../token-field/token-field";
import type { NlcTokenNode, nlcTokenField } from "../token-field/token-field";

/** One piece of an `nlc-sentence-field`: fixed text around a value picked from suggestions. */
export interface NlcSentenceSlot {
  /** Key of the value in `value`. */
  key: string;
  /** Accessible name of the piece (e.g. "Action"). */
  label: string;
  /** Fixed text before the piece ("Can", "on", "if"). */
  before?: string;
  /** Fixed text after the piece. */
  after?: string;
  /** The suggestions: tree nodes (colored by `kind`; a node with `children` lets the author go deeper). */
  options: NlcTokenNode[];
  /** The author may type a value that is not among the suggestions (default false: fixed values only). */
  allowCustom?: boolean;
  /** Several values (a list) instead of one. */
  multiple?: boolean;
  /** Placeholder of the empty piece. */
  placeholder?: string;
  /** The piece is not shown (and its value is left as is), e.g. a field that only some conditions need. */
  hidden?: boolean;
  disabled?: boolean;
}

/** Detail of `change` / `input` of `nlc-sentence-field`. */
export interface NlcSentenceChange {
  key: string;
  value: string;
  values: Record<string, string>;
}

/**
 * A sentence whose words are picked: fixed text between pieces, each piece a value chosen from its suggestions
 * ("Can **[action]** on **[entity type]** if **[condition]** **[field / values]**"). Every piece is an
 * `nlc-token-field` in the list mode (one value, or several with `multiple`), so the values are colored chips by kind,
 * the menu filters as the author types and, where the piece allows it (`allowCustom`), **Manual text** adds a value that
 * is not suggested. Built for the permission editor; usable for any rule written as a sentence (hooks, conditions).
 *
 * Properties: `slots` (`NlcSentenceSlot[]`), `value` (`Record<string, string>`: one entry per slot key; a multiple slot
 * holds its values joined by `,`). Attributes: `size` (`sm|md|lg|xl`, default `md`: `xl` is a large headline-like
 * sentence), `align` (`start|center`, default `start`), `disabled`, `readonly`.
 *
 * @fires input - `detail: NlcSentenceChange` while a piece is edited
 * @fires change - `detail: NlcSentenceChange` when a piece gets a new value
 * @csspart sentence / text / slot
 * @cssprop --nlc-sentence-gap - Gap between the words (default `0.4em`)
 */
export class nlcSentenceField extends nlcElement {
  static override styles = [
    nlcElement.styles,
    css`
      :host {
        display: block;
        --_fs: var(--nlc-font-size-md, 1rem);
      }
      :host([size="sm"]) {
        --_fs: var(--nlc-font-size-sm, 0.875rem);
      }
      :host([size="lg"]) {
        --_fs: var(--nlc-font-size-xl, 1.25rem);
      }
      :host([size="xl"]) {
        --_fs: calc(var(--nlc-font-size-xl, 1.25rem) * 1.5);
      }
      [part="sentence"] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--nlc-sentence-gap, 0.4em);
        font-size: var(--_fs);
        line-height: 1.4;
      }
      :host([align="center"]) [part="sentence"] {
        justify-content: center;
        text-align: center;
      }
      [part="text"] {
        color: var(--nlc-color-text-muted);
        white-space: nowrap;
      }
      nlc-token-field {
        flex: 0 1 auto;
        min-width: 8em;
        max-width: 100%;
        font-size: inherit;
        --nlc-font-size-sm: var(--_fs);
        --nlc-font-size-md: var(--_fs);
      }
      /* the name of a piece is for assistive technology only: the sentence is its visible label */
      nlc-token-field::part(label) {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* a piece reads as a word of the sentence: no "+" button, the typing room stays small next to the chip */
      nlc-token-field::part(add) {
        display: none;
      }
      nlc-token-field::part(input) {
        flex: 0 1 3ch;
        min-width: 2ch;
      }
      nlc-token-field::part(parts) {
        flex-wrap: nowrap;
        padding-block: 1px;
      }
      nlc-token-field[data-multiple]::part(parts) {
        flex-wrap: wrap;
      }
      nlc-token-field[data-multiple] {
        min-width: 12em;
      }
    `,
  ];
  static override properties = {
    slots: { attribute: false },
    value: { attribute: false },
    size: { reflect: true },
    align: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
  };
  declare slots: NlcSentenceSlot[];
  declare value: Record<string, string>;
  declare size: "sm" | "md" | "lg" | "xl";
  declare align: "start" | "center";
  declare disabled: boolean;
  declare readonly: boolean;

  constructor() {
    super();
    this.slots = [];
    this.value = {};
    this.size = "md";
    this.align = "start";
    this.disabled = this.readonly = false;
  }

  #emit(type: "input" | "change", key: string, value: string) {
    this.value = { ...this.value, [key]: value };
    this.dispatchEvent(
      new CustomEvent<NlcSentenceChange>(type, {
        detail: { key, value, values: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Focuses the first visible piece. */
  override focus() {
    this.renderRoot.querySelector<HTMLElement>("nlc-token-field")?.focus();
  }

  override render() {
    return html`<div part="sentence" role="group">
      ${this.slots
        .filter((s) => !s.hidden)
        .map(
          (s) =>
            html`${s.before ? html`<span part="text">${s.before}</span>` : nothing}<nlc-token-field
                part="slot"
                data-slot=${s.key}
                ?data-multiple=${!!s.multiple}
                mode="list"
                variant="underline"
                size=${this.size === "xl" || this.size === "lg" ? "lg" : this.size}
                max-items=${s.multiple ? 0 : 1}
                label=${s.label}
                placeholder=${s.placeholder ?? s.label}
                manual-text=${s.allowCustom ? "true" : "false"}
                .tree=${s.options}
                .value=${this.value[s.key] ?? ""}
                ?disabled=${this.disabled || !!s.disabled}
                ?readonly=${this.readonly}
                @input=${(e: Event) => {
                  e.stopPropagation();
                  this.#emit(
                    "input",
                    s.key,
                    (e.currentTarget as nlcTokenField).value ?? "",
                  );
                }}
                @change=${(e: Event) => {
                  e.stopPropagation();
                  this.#emit(
                    "change",
                    s.key,
                    (e.currentTarget as nlcTokenField).value ?? "",
                  );
                }}
              ></nlc-token-field
              >${s.after ? html`<span part="text">${s.after}</span>` : nothing}`,
        )}
    </div>`;
  }
}

define("nlc-sentence-field", nlcSentenceField);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-sentence-field": nlcSentenceField;
  }
}
