import { nlcTypedDiagram } from "../diagram/diagram-base";
import { define } from "../../core/nlc-element";
import {
  railroadSource,
  type RailNode,
  type RailRule,
} from "../../core/diagram-source";

/**
 * A railroad diagram (Pele `railroad-ebnf-beta`): a path from left to right through boxes, with alternative tracks
 * (`choice`), tracks that may be skipped (`optional`) and loops (`repeat`). Not clickable. Drawn by `nlc-diagram`
 * (dark theme palette, compact, zoom controls on the drawing). Typical use: the steps of a workflow, its choices and
 * loops; `textClasses` marks the boxes a run went through (`done`, `running`, `fail`, `skipped`) and the labels of the
 * choices (`choice`).
 *
 * Pele does not wrap a row: a long path reads better split into `rules`, each drawn on its own row below the first
 * and named by the `ref` boxes that point at it (the name is written above each row).
 *
 * Properties: `name` (an identifier for the first rule), `path` (`RailNode`), `rules` (`RailRule[]`), and those of
 * `nlc-diagram` (`renderer`, `classColors`, `textClasses`, `fit`, `label`).
 */
export class nlcRailroadDiagram extends nlcTypedDiagram {
  static override properties = {
    ...nlcTypedDiagram.properties,
    name: {},
    path: { attribute: false },
    rules: { attribute: false },
  };
  declare name: string;
  declare path: RailNode | undefined;
  /** More rules, one row each below the first (named by the `ref` boxes of the path). */
  declare rules: RailRule[];

  constructor() {
    super();
    this.name = "flow";
    this.path = undefined;
    this.rules = [];
  }

  protected override toSource() {
    return this.path ? railroadSource(this.name, this.path, this.rules) : "";
  }
}

define("nlc-railroad-diagram", nlcRailroadDiagram);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-railroad-diagram": nlcRailroadDiagram;
  }
}
