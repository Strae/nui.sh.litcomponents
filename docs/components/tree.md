# `<nlc-tree>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/tree";
```

Hierarchical list (WAI-ARIA tree): ↑/↓ move, → expand / go to first child,
← collapse / go to parent, Home/End, Enter/Space select (or check), `*` expands siblings,
typing jumps to a node.

Attributes: `data` (JSON `[{ value, label, disabled, children }]`), `expanded` (JSON
array of values), `selectable` (`single|multiple|none`, default `single`), `value`
(selected value; JSON array when multiple), `with-checkboxes` + `checked` (JSON array
of leaf values; parents show checked/indeterminate), `expand-on-click` (default true),
`color`, `label` (aria-label).
Property `renderNode: (node, state) => TemplateResult` replaces a node's label content.

## Properties

| Property         | Attribute         | Type                                                                      | Default    | Description |
| ---------------- | ----------------- | ------------------------------------------------------------------------- | ---------- | ----------- |
| `data`           | `data`            | `TreeNode[]`                                                              | `[]`       |             |
| `expanded`       | `expanded`        | `string[]`                                                                | `[]`       |             |
| `selectable`     | `selectable`      | `"single" \| "multiple" \| "none"`                                        | `"single"` |             |
| `value`          | `value`           | `string[]`                                                                | `[]`       |             |
| `withCheckboxes` | `with-checkboxes` | `boolean`                                                                 | `false`    |             |
| `checked`        | `checked`         | `string[]`                                                                | `[]`       |             |
| `expandOnClick`  | `expand-on-click` | `boolean`                                                                 | `true`     |             |
| `label`          | `label`           | `string`                                                                  | `""`       |             |
| `renderNode`     | —                 | `((node: TreeNode, state: TreeNodeState) => TemplateResult) \| undefined` |            |             |

## Methods

| Method                  | Description                                                  |
| ----------------------- | ------------------------------------------------------------ |
| `expand(value)`         |                                                              |
| `collapse(value)`       |                                                              |
| `toggleExpanded(value)` |                                                              |
| `expandAll()`           |                                                              |
| `collapseAll()`         |                                                              |
| `focus()`               | Moves keyboard focus into the tree (selected or first node). |

## Events

| Name         | Description                                    |
| ------------ | ---------------------------------------------- |
| `change`     | Selection changed, `detail: { value }`         |
| `nlc-check`  | Checked leaves changed, `detail: { checked }`  |
| `nlc-expand` | Expanded nodes changed, `detail: { expanded }` |

## CSS parts

| Name                                                                         | Description |
| ---------------------------------------------------------------------------- | ----------- |
| `node`, `chevron`, `checkbox`, `label (each node row; also `node-selected`)` |             |

## CSS custom properties

| Name                                       | Description |
| ------------------------------------------ | ----------- |
| `--nlc-tree-indent (20px)`, `--nlc-accent` |             |

## Example

Adapted from `src/components/tree/tree.demo.html`, texts in English (run `npm run dev`, then `?only=tree`):

```html
<nlc-grid cols="1" cols-md="2">
  <nlc-paper with-border p="xs">
    <nlc-tree
      id="tree-files"
      label="Project files"
      expanded='["src","components"]'
      value='["button.ts"]'
    ></nlc-tree>
  </nlc-paper>
  <nlc-paper with-border p="xs">
    <nlc-tree
      id="tree-check"
      label="Permissions"
      with-checkboxes
      expanded='["admin"]'
      checked='["users.read"]'
      color="success"
    ></nlc-tree>
  </nlc-paper>
</nlc-grid>
<script>
  document.getElementById("tree-files").data = [
    {
      value: "src",
      label: "src",
      children: [
        {
          value: "components",
          label: "components",
          children: [
            { value: "button.ts", label: "button.ts" },
            { value: "modal.ts", label: "modal.ts" },
          ],
        },
        {
          value: "core",
          label: "core",
          children: [{ value: "theme.ts", label: "theme.ts" }],
        },
        { value: "index.ts", label: "index.ts" },
      ],
    },
    { value: "package.json", label: "package.json" },
    { value: "readme", label: "README.md", disabled: true },
  ];
  document.getElementById("tree-check").data = [
    {
      value: "admin",
      label: "Administration",
      children: [
        {
          value: "users",
          label: "Users",
          children: [
            { value: "users.read", label: "Read" },
            { value: "users.write", label: "Write" },
          ],
        },
        { value: "billing", label: "Billing" },
      ],
    },
    { value: "reports", label: "Report" },
  ];
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
