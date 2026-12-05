// Tree data helpers shared by tree, tree-select and cascader (no UI code).

export interface TreeNode {
  value: string;
  label?: string;
  disabled?: boolean;
  children?: TreeNode[];
}

export interface TreeNodeState {
  level: number;
  expanded: boolean;
  selected: boolean;
  checked: boolean;
  indeterminate: boolean;
  hasChildren: boolean;
}

/** All leaf values under a node (the node itself if it has no children). */
export function leafValues(node: TreeNode): string[] {
  return node.children?.length
    ? node.children.flatMap(leafValues)
    : [node.value];
}

/** Finds a node and its ancestors' path by value. */
export function findPath(
  nodes: TreeNode[],
  value: string,
  path: TreeNode[] = [],
): TreeNode[] | null {
  for (const n of nodes) {
    if (n.value === value) return [...path, n];
    const found = n.children ? findPath(n.children, value, [...path, n]) : null;
    if (found) return found;
  }
  return null;
}
