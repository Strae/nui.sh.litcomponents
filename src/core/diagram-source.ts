/**
 * Diagram sources (Mermaid syntax, as Pele reads it) written from data, and compact layout settings.
 * Pure: no DOM, no renderer. `nlc-diagram` draws the text; the typed diagram components (`nlc-mindmap-diagram`,
 * `nlc-tree-diagram`, `nlc-railroad-diagram`, `nlc-er-diagram`) build it with these functions from their properties, so
 * the text of a label never breaks the syntax (quotes, brackets, line breaks and comment marks are neutralised).
 */

/** The diagram type named by the first line of a source (after an optional `---` frontmatter), lowercase. */
export function diagramKind(source: string): string {
  const body = stripFrontmatter(source);
  const first =
    body
      .split("\n")
      .find((line) => line.trim() && !line.trim().startsWith("%%")) ?? "";
  return first.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
}

const hasFrontmatter = (source: string) => /^\s*---\s*\n/.test(source);

function stripFrontmatter(source: string): string {
  if (!hasFrontmatter(source)) return source;
  const start = source.indexOf("---");
  const end = source.indexOf("\n---", start + 3);
  return end < 0 ? source : source.slice(source.indexOf("\n", end + 1) + 1);
}

/** Spacing (pixels) between nodes of a rank and between ranks: compact, lines and boxes never touch. */
export const DIAGRAM_SPACING = { node: 22, rank: 34, treeIndent: 18 } as const;

/** The config section of each diagram type that reads `nodeSpacing` / `rankSpacing`. */
const SPACING_SECTION: Record<string, string> = {
  flowchart: "flowchart",
  graph: "flowchart",
  classdiagram: "class",
  erdiagram: "er",
  statediagram: "state",
  "statediagram-v2": "state",
  "agentflow-beta": "agentflow",
};

/**
 * The source with the default compact layout (`DIAGRAM_SPACING`) when it sets no frontmatter of its own: node and rank
 * spacing for the graph types, the row indent of a tree view. Other types (mindmap, railroad, sankey…) are already
 * compact and stay as they are.
 */
export function compactSource(source: string): string {
  if (!source.trim() || hasFrontmatter(source)) return source;
  const kind = diagramKind(source);
  const section = SPACING_SECTION[kind];
  if (section)
    return `---\nconfig:\n  ${section}:\n    nodeSpacing: ${DIAGRAM_SPACING.node}\n    rankSpacing: ${DIAGRAM_SPACING.rank}\n---\n${source}`;
  if (kind === "treeview-beta")
    return `---\nconfig:\n  treeView:\n    rowIndent: ${DIAGRAM_SPACING.treeIndent}\n---\n${source}`;
  return source;
}

/**
 * A label safe inside a quoted diagram string: one line, no double quotes, brackets, backticks, `#`, `;` or `%`
 * (they open shapes, entities, comments or statements), at most `max` characters (an ellipsis marks the cut).
 */
export function diagramLabel(value: unknown, max = 60): string {
  const raw =
    typeof value === "string"
      ? value
      : value === null || value === undefined
        ? ""
        : String(value);
  const clean = raw
    .replace(/[\r\n\t]+/g, " ")
    .replace(/"/g, "’")
    .replace(/[`]/g, "'")
    .replace(/[[\]{}()<>]/g, " ")
    .replace(/[#;%|]/g, " ")
    .replace(/:::/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > max
    ? `${clean.slice(0, Math.max(1, max - 1)).trimEnd()}…`
    : clean;
}

/** An identifier safe in every diagram type (`[A-Za-z_][A-Za-z0-9_]*`). */
export const diagramId = (value: string, prefix = "n") => {
  const id = value.replace(/[^A-Za-z0-9_]/g, "_");
  return /^[A-Za-z_]/.test(id) ? id : `${prefix}_${id}`;
};

// ── mindmap ─────────────────────────────────────────────────────────────────

/** A node of a mind map or tree: a label, an optional note, children. */
export interface DiagramTreeNode {
  label: string;
  /** A short description next to the label (tree view) — ignored by the mind map. */
  note?: string;
  /** A class of the node (`classColors` of `nlc-diagram`), when the diagram type supports it. */
  className?: string;
  children?: DiagramTreeNode[];
}

/** A mind map: the root in a circle, every branch and leaf as a rounded box. */
export function mindmapSource(
  root: string,
  branches: readonly DiagramTreeNode[],
): string {
  const lines = ["mindmap", `  root(("${diagramLabel(root, 40) || "·"}"))`];
  let n = 0;
  const walk = (nodes: readonly DiagramTreeNode[], depth: number) => {
    for (const node of nodes) {
      const cls =
        node.className && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(node.className)
          ? `:::${node.className}`
          : "";
      lines.push(
        `${"  ".repeat(depth)}m${++n}("${diagramLabel(node.label, 48) || "·"}")${cls ? `\n${"  ".repeat(depth)}${cls}` : ""}`,
      );
      if (node.children?.length) walk(node.children, depth + 1);
    }
  };
  walk(branches, 2);
  return lines.join("\n");
}

// ── tree view ───────────────────────────────────────────────────────────────

/** A tree view (Pele `treeView-beta`): one row per node, indented under its parent, notes after `##`. */
export function treeSource(nodes: readonly DiagramTreeNode[]): string {
  const lines = ["treeView-beta"];
  const walk = (list: readonly DiagramTreeNode[], depth: number) => {
    for (const node of list) {
      const label = diagramLabel(node.label, 60) || "·";
      const note = node.note ? ` ## ${diagramLabel(node.note, 80)}` : "";
      lines.push(`${"    ".repeat(depth)}"${label}"${note}`);
      if (node.children?.length) walk(node.children, depth + 1);
    }
  };
  walk(nodes, 1);
  return lines.join("\n");
}

// ── railroad ────────────────────────────────────────────────────────────────

/**
 * A path of a railroad diagram: a box (`term`), a box that names another rule drawn on its own row (`ref`), boxes one
 * after another (`seq`), alternative tracks (`choice`), a track that may be skipped (`optional`) or travelled again
 * and again (`repeat`, zero or more times; `repeat1`, at least once).
 */
export type RailNode =
  | { t: "term"; text: string }
  | { t: "ref"; name: string }
  | { t: "seq"; items: RailNode[] }
  | { t: "choice"; items: RailNode[] }
  | { t: "optional"; item: RailNode }
  | { t: "repeat"; item: RailNode }
  | { t: "repeat1"; item: RailNode };

function railText(node: RailNode): string {
  switch (node.t) {
    case "term":
      return `"${diagramLabel(node.text, 60) || "·"}"`;
    case "ref":
      return diagramId(node.name || "rule", "r");
    case "seq": {
      const items = node.items.map(railText).filter(Boolean);
      return items.length > 1 ? `( ${items.join(" ")} )` : (items[0] ?? "");
    }
    case "choice": {
      const items = node.items.map(railText).filter(Boolean);
      return items.length > 1 ? `( ${items.join(" | ")} )` : (items[0] ?? "");
    }
    case "optional": {
      const inner = railText(node.item);
      return inner ? `[ ${inner} ]` : "";
    }
    case "repeat": {
      const inner = railText(node.item);
      return inner ? `{ ${inner} }` : "";
    }
    case "repeat1": {
      const inner = railText(node.item);
      return inner ? `( ${inner} )+` : "";
    }
  }
}

/** A rule of a railroad: its name (shown above its row, and on the `ref` boxes that point at it) and its path. */
export interface RailRule {
  name: string;
  path: RailNode;
}

/**
 * A railroad diagram (EBNF): the rule `name` (an identifier) runs through `path`; `rules` are drawn below it, one row
 * each, and named by the `ref` boxes. Pele does not wrap a row: a long path reads better split into rules.
 */
export function railroadSource(
  name: string,
  path: RailNode,
  rules: readonly RailRule[] = [],
): string {
  const line = (rule: RailRule) =>
    `${diagramId(rule.name || "flow", "r")} = ${railText(rule.path) || `"·"`} ;`;
  return ["railroad-ebnf-beta", line({ name, path }), ...rules.map(line)].join(
    "\n",
  );
}

// ── entity relationship ─────────────────────────────────────────────────────

export interface DiagramEntity {
  id: string;
  label: string;
  /** Rows of the box: a type and a name (both shown), an optional comment. */
  attributes?: { type: string; name: string; comment?: string }[];
  className?: string;
}

export interface DiagramRelation {
  from: string;
  to: string;
  label?: string;
  /** Cardinality markers (Mermaid ER), default `}o--||` (many to one). */
  cardinality?: string;
  /** A dashed line (a non-identifying relation). */
  dashed?: boolean;
}

const CARDINALITY =
  /^(\|\||\|o|o\||\}o|o\{|\}\||\|\{)(--|\.\.)(\|\||\|o|o\||\}o|o\{|\}\||\|\{)$/;
const word = (value: string) =>
  value.replace(/[^A-Za-z0-9_]/g, "_").replace(/^(?=\d)/, "_") || "_";

/** An entity-relationship diagram: one box per entity (with its rows), one line per relation, labelled. */
export function erSource(
  entities: readonly DiagramEntity[],
  relations: readonly DiagramRelation[],
): string {
  const ids = new Map(entities.map((e) => [e.id, diagramId(e.id, "e")]));
  const lines = ["erDiagram"];
  for (const e of entities) {
    const id = ids.get(e.id)!;
    const rows = (e.attributes ?? []).map(
      (a) =>
        `    ${word(a.type)} ${word(a.name)}${a.comment ? ` "${diagramLabel(a.comment, 40)}"` : ""}`,
    );
    const cls =
      e.className && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(e.className)
        ? `:::${e.className}`
        : "";
    lines.push(
      `  ${id}["${diagramLabel(e.label, 48) || id}"]${cls}${rows.length ? ` {\n${rows.join("\n")}\n  }` : ""}`,
    );
  }
  for (const r of relations) {
    const from = ids.get(r.from);
    const to = ids.get(r.to);
    if (!from || !to) continue;
    const card =
      r.cardinality && CARDINALITY.test(r.cardinality)
        ? r.cardinality
        : r.dashed
          ? "}o..||"
          : "}o--||";
    lines.push(
      `  ${from} ${card} ${to} : "${diagramLabel(r.label ?? "", 40) || " "}"`,
    );
  }
  return lines.join("\n");
}
