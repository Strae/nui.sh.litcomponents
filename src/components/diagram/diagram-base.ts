import { html, type PropertyValues } from "lit";
import { nlcElement } from "../../core/nlc-element";
import type { NlcDiagramRenderer } from "./diagram";
import "./diagram";

/**
 * Base of the typed diagrams: they write a source from their data (`toSource()`) and draw it in an `nlc-diagram`, so
 * colors, compact layout and zoom controls are the same for every type. Properties passed through: `renderer`,
 * `classColors`, `textClasses`, `interactive`, `fit`, `label`.
 */
export abstract class nlcTypedDiagram extends nlcElement {
  static override properties = {
    renderer: { attribute: false },
    classColors: { attribute: false },
    textClasses: { attribute: false },
    interactive: { type: Boolean, reflect: true },
    fit: { type: Boolean, reflect: true },
    label: {},
  };
  declare renderer: NlcDiagramRenderer | undefined;
  declare classColors: Record<string, string>;
  declare textClasses: Record<string, string>;
  declare interactive: boolean;
  declare fit: boolean;
  declare label: string;

  #source = "";

  constructor() {
    super();
    this.classColors = {};
    this.textClasses = {};
    this.interactive = false;
    this.fit = false;
    this.label = "";
  }

  /** The diagram source of the current data. */
  protected abstract toSource(): string;

  /** The source drawn now (for tests and for the host). */
  get source(): string {
    return this.#source;
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate?.(changed);
    this.#source = this.toSource();
  }

  override render() {
    return html`<nlc-diagram
      part="diagram"
      exportparts="frame"
      .source=${this.#source}
      .renderer=${this.renderer}
      .classColors=${this.classColors}
      .textClasses=${this.textClasses}
      ?interactive=${this.interactive}
      ?fit=${this.fit}
      label=${this.label}
    ></nlc-diagram>`;
  }
}
