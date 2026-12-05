import { nlcTypedDiagram } from "../diagram/diagram-base";
import { define } from "../../core/nlc-element";
import { mindmapSource, type DiagramTreeNode } from "../../core/diagram-source";

/**
 * A mind map (Pele `mindmap`): `root` in a circle at the center, `branches` around it, each with its children. Drawn
 * by `nlc-diagram` (dark theme palette, compact, zoom controls on the drawing). Typical use: *where an element is
 * used* — the element at the center, one branch per kind of user, the users as leaves.
 *
 * Properties: `root`, `branches` (`DiagramTreeNode[]`), and those of `nlc-diagram` (`renderer`, `classColors`,
 * `textClasses`, `interactive`, `fit`, `label`).
 */
export class nlcMindmapDiagram extends nlcTypedDiagram {
  static override properties = {
    ...nlcTypedDiagram.properties,
    root: {},
    branches: { attribute: false },
  };
  declare root: string;
  declare branches: DiagramTreeNode[];

  constructor() {
    super();
    this.root = "";
    this.branches = [];
  }

  protected override toSource() {
    return this.root || this.branches.length
      ? mindmapSource(this.root, this.branches ?? [])
      : "";
  }
}

define("nlc-mindmap-diagram", nlcMindmapDiagram);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-mindmap-diagram": nlcMindmapDiagram;
  }
}
