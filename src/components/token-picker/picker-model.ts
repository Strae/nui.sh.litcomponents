/**
 * The tree of `nlc-token-picker` (the one drill-down selector of values: used by `nlc-token-field`, the `{{` menu of
 * `nlc-rich-text` and the `${` completion of `nlc-json-input`) and the choices it shows. Pure: no DOM.
 */

/** What a node of the tree is, for its color. */
export type NlcTokenKind =
  | "root"
  | "container"
  | "entity"
  | "field"
  | "value"
  | "system"
  | (string & {});

/** One choice of the tree: `children` are the next level (evaluated when needed). */
export interface NlcTokenNode {
  key: string;
  kind?: NlcTokenKind;
  /** Readable name shown next to the key. */
  label?: string;
  /** Type of the value the node holds: `text`, `number`, `date`, `bool`, `choice`, `list` or `record`. */
  value?: string;
  /** Values of a `choice`. */
  options?: string[];
  /** The next level. Absent: the node is a value (or its shape is unknown, see `unknownShape`). */
  children?: () => NlcTokenNode[] | undefined;
  /** The shape under the node is not known: the author may type the next segment. */
  unknownShape?: boolean;
  /** The value of the node in a sample (a document being printed): shown next to the choice. */
  preview?: string;
  /**
   * A CSS color of the node and of what is below it (an entity type): the pills of `nlc-rich-text` take the tone of the
   * nearest node of their path that has one.
   */
  tone?: string;
}

/** A choice of the menu: the node and its path from the level being browsed (one segment, more for a deep match). */
export interface TokenChoice {
  node: NlcTokenNode;
  /** Segments from the current level to the node (`["buyer_company", "vatNumber"]` for a deep match). */
  rel: string[];
  /** The node was found below the current level by the search. */
  deep: boolean;
}

/** `children` of the node a path reaches: `[]` for a value, `undefined` where the shape is not known. */
export function childrenOf(
  tree: readonly NlcTokenNode[],
  segs: readonly string[],
): NlcTokenNode[] | undefined {
  if (!segs.length) return [...tree];
  let level: readonly NlcTokenNode[] | undefined = tree;
  let node: NlcTokenNode | undefined;
  for (const seg of segs) {
    node = level?.find((n) => n.key === seg);
    if (!node) return undefined;
    level = node.children?.();
  }
  if (!node) return undefined;
  if (node.children) return node.children() ?? [];
  return node.unknownShape ? undefined : [];
}

/** The node a path reaches. */
export function nodeOf(
  tree: readonly NlcTokenNode[],
  segs: readonly string[],
): NlcTokenNode | undefined {
  let level: readonly NlcTokenNode[] | undefined = tree;
  let node: NlcTokenNode | undefined;
  for (const seg of segs) {
    node = level?.find((n) => n.key === seg);
    if (!node) return undefined;
    level = node.children?.();
  }
  return node;
}

/**
 * Whether the tree knows a path: every segment is a child of the one before, until a part of the tree whose shape is
 * not known (`unknownShape`), where any name is accepted. A segment below a value is not known.
 */
export function knownPath(
  tree: readonly NlcTokenNode[],
  segs: readonly string[],
): boolean {
  let level: readonly NlcTokenNode[] | undefined = tree;
  for (const seg of segs) {
    if (level === undefined) return true;
    const node: NlcTokenNode | undefined = level.find((n) => n.key === seg);
    if (!node) return false;
    level = node.children
      ? (node.children() ?? [])
      : node.unknownShape
        ? undefined
        : [];
  }
  return true;
}

/** Whether a path ends on a value (nothing left to pick below it). */
export function isLeaf(
  tree: readonly NlcTokenNode[],
  segs: readonly string[],
): boolean {
  const below = childrenOf(tree, segs);
  return below !== undefined && below.length === 0;
}

const matches = (n: NlcTokenNode, q: string) =>
  n.key.toLowerCase().includes(q) || (n.label ?? "").toLowerCase().includes(q);

/**
 * Nodes below `level` whose key or label holds `q`, breadth first: at most `limit`, at most `depth` levels down, the
 * first level excluded (it is searched directly). Each relation is visited once per path (no cycles beyond `depth`).
 */
export function deepSearch(
  level: readonly NlcTokenNode[],
  q: string,
  depth = 4,
  limit = 30,
): TokenChoice[] {
  const out: TokenChoice[] = [];
  let frontier: Array<{ node: NlcTokenNode; rel: string[] }> = level.map(
    (node) => ({ node, rel: [node.key] }),
  );
  for (let d = 1; d < depth && frontier.length && out.length < limit; d++) {
    const next: typeof frontier = [];
    for (const { node, rel } of frontier) {
      let children: NlcTokenNode[] | undefined;
      try {
        children = node.children?.();
      } catch {
        children = undefined;
      }
      for (const child of children ?? []) {
        const path = [...rel, child.key];
        if (matches(child, q)) {
          out.push({ node: child, rel: path, deep: true });
          if (out.length >= limit) break;
        }
        next.push({ node: child, rel: path });
      }
      if (out.length >= limit) break;
    }
    frontier = next;
  }
  return out;
}

export interface PickerOptionsInput {
  tree: readonly NlcTokenNode[];
  segs: readonly string[];
  filter: string;
  /** Keys of the first level not offered (the items a list already holds). */
  exclude?: readonly string[];
  /** Search below the current level too (from 2 typed characters). */
  deep?: boolean;
}

/**
 * The choices at a level: `list` all the children (`undefined` where the shape is not known), `shown` those matching
 * the filter (keys that start with it first; else keys or labels that hold it; then the deep matches), `taken` how
 * many were excluded.
 */
export function pickerOptions(input: PickerOptionsInput): {
  list: NlcTokenNode[] | undefined;
  shown: TokenChoice[];
  taken: number;
} {
  let list = childrenOf(input.tree, input.segs);
  const before = list?.length ?? 0;
  if (input.exclude?.length && !input.segs.length && list) {
    const taken = new Set(input.exclude);
    list = list.filter((n) => !taken.has(n.key));
  }
  const q = input.filter.trim().toLowerCase();
  const all = list ?? [];
  const starts = all.filter((n) => !q || n.key.toLowerCase().startsWith(q));
  const direct =
    q && !starts.length ? all.filter((n) => matches(n, q)) : starts;
  const shown: TokenChoice[] = direct.map((node) => ({
    node,
    rel: [node.key],
    deep: false,
  }));
  if (input.deep && q.length >= 2) {
    const seen = new Set(shown.map((c) => c.rel.join(".")));
    for (const c of deepSearch(all, q))
      if (!seen.has(c.rel.join("."))) shown.push(c);
  }
  return { list, shown, taken: before - (list?.length ?? 0) };
}

/** The new segment the picker can offer at this level. Existing keys stay selectable. */
export function newTokenSegment(
  tree: readonly NlcTokenNode[],
  segs: readonly string[],
  filter: string,
): string | undefined {
  const segment = filter.trim();
  if (!/^[A-Za-z0-9_]+$/.test(segment)) return;
  if ([...segs, segment].join(".").length > 200) return;
  if (childrenOf(tree, segs)?.some((node) => node.key === segment)) return;
  return segment;
}
