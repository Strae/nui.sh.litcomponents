import { html, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import "../autocomplete/autocomplete";
import styles from "./lookup-input.scss?inline";

/** A suggestion: `value` is stored, `label` is shown. */
export interface LookupOption {
  value: string;
  label: string;
}

/** Loads the suggestions for the typed text; abort the request when `signal` aborts. */
export type LookupLoader = (
  search: string,
  signal: AbortSignal,
) => Promise<LookupOption[]>;

/** Detail of `nlc-lookup-change`. */
export interface LookupChange {
  value: string;
}

/**
 * Free-text input with suggestions loaded asynchronously (debounced, the previous request is
 * aborted). Suggestions only help: any value can be typed, including one that is not in the
 * list. Picking a suggestion stores its `value`, not its label.
 *
 * Attributes: `value`, `label`, `helper`, `error`, `placeholder`, `disabled`, `limit`
 * (default 20), `delay` (ms, default 200).
 * Property: `loadOptions` (`(search, signal) => Promise<{ value, label }[]>`). A failed load
 * leaves free text only.
 *
 * @csspart input - The inner `nlc-autocomplete`
 * @fires nlc-lookup-change - `detail: { value }` on every edit and pick
 */
export class nlcLookupInput extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    value: {},
    label: {},
    helper: {},
    error: {},
    placeholder: {},
    disabled: { type: Boolean, reflect: true },
    limit: { type: Number },
    delay: { type: Number },
    loadOptions: { attribute: false },
    _options: { state: true },
  };

  declare value: string;
  declare label: string;
  declare helper: string;
  declare error: string;
  declare placeholder: string;
  declare disabled: boolean;
  declare limit: number;
  declare delay: number;
  declare loadOptions: LookupLoader | undefined;
  declare _options: LookupOption[];

  #timer?: ReturnType<typeof setTimeout>;
  #request?: AbortController;

  constructor() {
    super();
    this.value = this.label = this.helper = this.error = this.placeholder = "";
    this.disabled = false;
    this.limit = 20;
    this.delay = 200;
    this._options = [];
  }

  override disconnectedCallback() {
    clearTimeout(this.#timer);
    this.#request?.abort();
    super.disconnectedCallback();
  }

  /**
   * Debounced (`delay` ms) call to `loadOptions`. Each request aborts the previous one, and
   * results of an aborted request are discarded, so late responses never overwrite newer
   * ones; a failed load empties the suggestions.
   */
  #suggest(search: string) {
    const load = this.loadOptions;
    if (!load) return;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(async () => {
      this.#request?.abort();
      const request = new AbortController();
      this.#request = request;
      try {
        const options = await load(search, request.signal);
        if (!request.signal.aborted) this._options = options;
      } catch {
        if (!request.signal.aborted) this._options = [];
      }
    }, this.delay);
  }

  /** Stores the value and fires `nlc-lookup-change`. */
  #set(value: string) {
    this.value = value;
    this.emit<LookupChange>("nlc-lookup-change", { value });
  }

  override render() {
    return html`<nlc-autocomplete
      part="input"
      .label=${this.label}
      .helper=${this.helper}
      .error=${this.error}
      .placeholder=${this.placeholder}
      .value=${this.value}
      .data=${this._options}
      .filter=${() => true}
      .limit=${this.limit}
      ?disabled=${this.disabled}
      @focusin=${() => this.#suggest(this.value)}
      @input=${(event: Event) => {
        event.stopPropagation();
        const value = (event.target as HTMLInputElement).value;
        this.#set(value);
        this.#suggest(value);
      }}
      @change=${(event: Event) => event.stopPropagation()}
      @nlc-option-submit=${(event: CustomEvent<{ value: string }>) => {
        // The autocomplete shows the label; the stored value is the option's value.
        this.#set(String(event.detail.value));
      }}
    ></nlc-autocomplete>`;
  }
}

define("nlc-lookup-input", nlcLookupInput);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-lookup-input": nlcLookupInput;
  }
}
