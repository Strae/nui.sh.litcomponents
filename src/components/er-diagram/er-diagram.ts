import { nlcTypedDiagram } from "../diagram/diagram-base";
import { define } from "../../core/nlc-element";
import {
  erSource,
  type DiagramEntity,
  type DiagramRelation,
} from "../../core/diagram-source";

/**
 * An entity-relationship diagram (Pele `erDiagram`): one box per entity with its rows, one labelled line per relation
 * (cardinality markers at the ends, dashed for a weak link). Drawn by `nlc-diagram` (dark theme palette, compact, zoom
 * controls on the drawing). Typical use: the entity types and how they are linked, the areas of the configuration and
 * what uses what.
 *
 * Properties: `entities` (`DiagramEntity[]`), `relations` (`DiagramRelation[]`), and those of `nlc-diagram`
 * (`renderer`, `classColors`, `textClasses`, `interactive`, `fit`, `label`).
 */
export class nlcErDiagram extends nlcTypedDiagram {
  static override properties = {
    ...nlcTypedDiagram.properties,
    entities: { attribute: false },
    relations: { attribute: false },
  };
  declare entities: DiagramEntity[];
  declare relations: DiagramRelation[];

  constructor() {
    super();
    this.entities = [];
    this.relations = [];
  }

  protected override toSource() {
    return this.entities?.length
      ? erSource(this.entities, this.relations ?? [])
      : "";
  }
}

define("nlc-er-diagram", nlcErDiagram);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-er-diagram": nlcErDiagram;
  }
}
