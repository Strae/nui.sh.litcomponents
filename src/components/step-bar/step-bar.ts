import StepBarScss from "./step-bar.scss?inline";
import { html, unsafeCSS } from "lit";
import { nlcElement, define } from "../../core/nlc-element";

/** A step of `nlc-step-bar`. */
export interface NlcStepInfo {
  key: string;
  label: string;
  /** The step is complete: a check in a filled circle. */
  done?: boolean;
  /** The step cannot be activated (e.g. the sub-pages of an item that is not saved yet). */
  disabled?: boolean;
  /** A count shown after the label in a small badge (e.g. the number of fields of a sub-page). */
  count?: number | string;
}

/** Detail of `nlc-select` of the step bar. */
export interface NlcStepSelect {
  key: string;
  index: number;
}

/**
 * The horizontal stepper of the guided editors: numbered circles joined by lines, a check on the complete steps, an
 * outlined circle on the current one. It only **shows and navigates** (it holds no content, unlike `nlc-stepper`): the
 * page decides what a step is (a section to scroll to, a card of a carousel) and which are complete. Under 640px the
 * labels of the other steps are hidden.
 *
 * Properties: `steps` (`{ key, label, done?, disabled?, count? }[]`), `current` (key of the current step). `aria-label`
 * names the list. A step with `count` shows it in a badge after the label; a `disabled` step cannot be activated.
 *
 * @fires nlc-select - `detail: { key, index }` when a step is activated
 * @csspart step / circle / label / count / line
 * @cssprop --nlc-step-color (primary)
 */
export class nlcStepBar extends nlcElement {
  static override styles = [nlcElement.styles, unsafeCSS(StepBarScss)];
  static override properties = {
    steps: { attribute: false },
    current: {},
  };
  declare steps: NlcStepInfo[];
  declare current: string;

  constructor() {
    super();
    this.steps = [];
    this.current = "";
  }

  override render() {
    return html`<ol role="list">
      ${this.steps.map((s, i) => {
        const cls = `${s.done ? "done" : ""} ${s.key === this.current ? "current" : ""}`;
        return html`<li class=${cls}>
          <button
            type="button"
            part="step"
            ?disabled=${!!s.disabled}
            aria-current=${s.key === this.current ? "step" : "false"}
            @click=${() => this.emit<NlcStepSelect>("nlc-select", { key: s.key, index: i })}
          >
            <span part="circle">${s.done ? "✓" : i + 1}</span>
            <span part="label">${s.label}</span>
            ${
              s.count !== undefined && s.count !== ""
                ? html`<span part="count">${s.count}</span>`
                : ""
            }
          </button>
          ${i < this.steps.length - 1 ? html`<span part="line"></span>` : ""}
        </li>`;
      })}
    </ol>`;
  }
}

define("nlc-step-bar", nlcStepBar);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-step-bar": nlcStepBar;
  }
}
