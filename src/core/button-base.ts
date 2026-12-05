import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { nlcElement } from "./nlc-element";

/** Button behavior (no styles): see `nlc-button` for the attributes. */
export class nlcButtonBase extends nlcElement {
  static formAssociated = true;
  static override shadowRootOptions = {
    ...nlcElement.shadowRootOptions,
    delegatesFocus: true,
  };
  static override properties = {
    variant: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    loading: { type: Boolean, reflect: true },
    type: {},
    href: {},
    target: {},
    name: {},
    value: {},
  };

  declare variant:
    | "filled"
    | "light"
    | "outline"
    | "subtle"
    | "default"
    | "transparent"
    | "white";
  declare disabled: boolean;
  declare loading: boolean;
  declare type: "button" | "submit" | "reset";
  declare href: string | undefined;
  declare target: string | undefined;
  declare name: string | undefined;
  declare value: string | undefined;

  protected readonly internals = this.attachInternals();

  constructor() {
    super();
    this.variant = "filled";
    this.disabled = this.loading = false;
    this.type = "button";
  }

  get form() {
    return this.internals.form;
  }

  /** Called by the browser when an ancestor `<fieldset disabled>` toggles. */
  formDisabledCallback(disabled: boolean) {
    this.disabled = disabled;
  }

  /**
   * Blocks clicks while disabled or loading; inside a form (and without `href`) performs the
   * native `submit` / `reset` behaviour, since the inner button lives in the shadow root.
   */
  protected onClick(e: MouseEvent) {
    if (this.disabled || this.loading) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    const form = this.internals.form;
    if (!form || this.href) return;
    if (this.type === "submit") {
      // Submit through a temporary native button so name/value are included.
      const proxy = document.createElement("button");
      proxy.type = "submit";
      proxy.hidden = true;
      if (this.name) proxy.name = this.name;
      if (this.value) proxy.value = this.value;
      form.append(proxy);
      form.requestSubmit(proxy);
      proxy.remove();
    } else if (this.type === "reset") form.reset();
  }

  /** Inner content: sections, label and loader. Overridden by `nlc-icon-button`. */
  protected renderContent() {
    return html`<slot name="left-section"></slot>
      <span class="label" part="label"><slot></slot></span>
      <slot name="right-section"></slot>
      ${
        this.loading
          ? html`<span class="loader" part="loader" aria-hidden="true"></span>`
          : nothing
      }`;
  }

  override render() {
    const inactive = this.disabled || this.loading;
    if (this.href)
      return html`<a
        class="btn"
        part="button"
        href=${ifDefined(inactive ? undefined : this.href)}
        target=${ifDefined(this.target)}
        rel=${ifDefined(this.target === "_blank" ? "noopener noreferrer" : undefined)}
        role=${ifDefined(inactive ? "link" : undefined)}
        aria-disabled=${inactive ? "true" : "false"}
        @click=${this.onClick}
        >${this.renderContent()}</a
      >`;
    return html`<button
      class="btn"
      part="button"
      type="button"
      aria-disabled=${inactive ? "true" : "false"}
      aria-busy=${this.loading ? "true" : "false"}
      @click=${this.onClick}
    >
      ${this.renderContent()}
    </button>`;
  }
}
