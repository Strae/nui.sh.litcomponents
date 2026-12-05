import { nlcTypedDiagram } from "../diagram/diagram-base";
import { define } from "../../core/nlc-element";
import { treeSource, type DiagramTreeNode } from "../../core/diagram-source";

/**
 * A tree view (Pele `treeView-beta`): one row per node, indented under its parent, with an optional note. Drawn by
 * `nlc-diagram` (dark theme palette, compact, zoom controls on the drawing). Typical use: a menu, a folder structure.
 *
 * Properties: `nodes` (`DiagramTreeNode[]`), and those of `nlc-diagram` (`renderer`, `classColors`, `textClasses`,
 * `interactive`, `fit`, `label`).
 */
export class nlcTreeDiagram extends nlcTypedDiagram {
  static override properties = {
    ...nlcTypedDiagram.properties,
    nodes: { attribute: false },
  };
  declare nodes: DiagramTreeNode[];

  constructor() {
    super();
    this.nodes = [];
  }

  protected override toSource() {
    return this.nodes?.length ? treeSource(this.nodes) : "";
  }
}

define("nlc-tree-diagram", nlcTreeDiagram);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-tree-diagram": nlcTreeDiagram;
  }
}
