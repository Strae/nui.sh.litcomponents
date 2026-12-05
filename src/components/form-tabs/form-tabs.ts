import { html, nothing, svg, unsafeCSS } from "lit";
import { nlcElement, base, define, str } from "../../core/nlc-element";
import "../tabs/tabs";
import "../badge/badge";
import styles from "./form-tabs.scss?inline";

export interface NlcFormTab {
  value: string;
  label: string;
  disabled?: boolean;
  badge?: string | number;
  /** Icon before the label: `person`, `payments`, `note`, `cloud`, `attach`, `shipping`, `wallet`, `list`, `tasks`, `timeline`. */
  icon?: string;
  /** Optional label used by a containing page-edits coordinator. */
  groupLabel?: string;
  /** A reload icon inside the tab (only on the selected tab): a click fires `reload` and does not select the tab. */
  reloadable?: boolean;
}

const ICONS: Record<string, ReturnType<typeof svg>> = {
  person: svg`<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>`,
  payments: svg`<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>`,
  note: svg`<path d="M5 3h11l3 3v15H5z"/><path d="M8 10h8M8 14h8M8 18h5"/>`,
  cloud: svg`<path d="M7 18a4 4 0 0 1-.6-7.9A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9z"/><path d="M12 11v6m0 0-2-2m2 2 2-2"/>`,
  attach: svg`<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/>`,
  shipping: svg`<path d="M2 6h12v10H2zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>`,
  wallet: svg`<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1"/>`,
  list: svg`<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>`,
  tasks: svg`<path d="M9 5h11M9 12h11M9 19h11"/><path d="m3 5 1.5 1.5L7 4M3 12l1.5 1.5L7 11M3 19l1.5 1.5L7 18"/>`,
  timeline: svg`<path d="M3 4v16h18"/><path d="M7 8h6M10 12h8M8 16h5"/>`,
};

const RELOAD = svg`<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 4v5h-5"/>`;

/**
 * Accessible tabs for independently composed forms, widgets or data tables.
 * Properties: `tabs` (`NlcFormTab[]`, property only), `value`, `variant`, `activation`.
 * Each panel uses the corresponding `panel-<index>` slot.
 * @fires change - `{ value, groupLabel }` after selecting a tab
 * @fires reload - `{ value }`: the reload icon of a `reloadable` tab was pressed (the selection does not change)
 * @csspart reload - The reload icon of a tab
 * @csspart tabs
 */
export class nlcFormTabs extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    tabs: { attribute: false },
    value: { reflect: true },
    variant: { reflect: true },
    activation: {},
  };

  declare tabs: NlcFormTab[];
  declare value: string;
  declare variant: "default" | "outline" | "pills";
  declare activation: "auto" | "manual";

  constructor() {
    super();
    this.tabs = [];
    this.value = "";
    this.variant = "default";
    this.activation = "auto";
  }

  /**
   * The reload icon of the selected tab: its own button inside the tab, so a click or Enter/Space reloads and never
   * reaches the tab list (no selection change, no focus move to another tab).
   */
  #reload(tab: NlcFormTab) {
    const fire = (event: Event) => {
      event.stopPropagation();
      event.preventDefault();
      this.emit("reload", { value: tab.value });
    };
    const label = str("formTabsReload").replace("{label}", tab.label);
    return html`<span
      part="reload"
      class="reload"
      slot="right-section"
      role="button"
      tabindex="0"
      aria-label=${label}
      title=${label}
      @click=${fire}
      @pointerdown=${(e: Event) => e.stopPropagation()}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") fire(e);
        else e.stopPropagation();
      }}
      ><svg
        viewBox="0 0 24 24"
        width="13"
        height="13"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        ${RELOAD}
      </svg></span
    >`;
  }

  #slotName(index: number) {
    return `panel-${index}`;
  }

  override render() {
    const tabs = this.tabs.filter((tab) => tab.value);
    const value = tabs.some((tab) => tab.value === this.value)
      ? this.value
      : (tabs.find((tab) => !tab.disabled)?.value ?? "");
    return html`<nlc-tabs
      part="tabs"
      .value=${value}
      .variant=${this.variant}
      .activation=${this.activation}
      @change=${(event: CustomEvent<{ value: string }>) => {
        // A field inside a panel also fires `change`, and it bubbles up here: only the tabs' own event counts.
        if (event.target !== event.currentTarget || !event.detail) return;
        this.value = event.detail.value;
        const tab = tabs.find((item) => item.value === this.value);
        this.emit("change", {
          value: this.value,
          groupLabel: tab?.groupLabel,
        });
      }}
    >
      ${tabs.map(
        (tab) =>
          html`<nlc-tab
            slot="list"
            .value=${tab.value}
            ?disabled=${tab.disabled}
          >
            ${
              tab.icon && ICONS[tab.icon]
                ? html`<svg
                    slot="left-section"
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    ${ICONS[tab.icon]}
                  </svg>`
                : nothing
            }
            ${tab.label}
            ${tab.reloadable && tab.value === value ? this.#reload(tab) : nothing}
            ${
              tab.badge !== undefined && tab.badge !== ""
                ? html`<nlc-badge slot="right-section" size="xs"
                    >${tab.badge}</nlc-badge
                  >`
                : nothing
            }
          </nlc-tab>`,
      )}
      ${tabs.map(
        (tab, index) =>
          html`<nlc-tab-panel .value=${tab.value}>
            <slot name=${this.#slotName(index)}></slot>
          </nlc-tab-panel>`,
      )}
    </nlc-tabs>`;
  }
}

define("nlc-form-tabs", nlcFormTabs);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-form-tabs": nlcFormTabs;
  }
}
