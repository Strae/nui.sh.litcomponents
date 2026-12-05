# `<nlc-cascader>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/cascader";
```

Hierarchical select with one menu column per level (e.g. country → region → city).
Keyboard: ↑/↓ in a column, → or Enter opens the next level, ← goes back,
Enter on a leaf selects it, Esc closes.

Attributes: all field attributes plus `data` (tree nodes), `value` (selected node
value), `change-on-select` (allow picking non-leaf nodes), `expand-trigger`
(`click|hover`), `separator` (label separator, default `/`), `clearable`,
`placeholder`, `max-dropdown-height`, `variant`, `radius`.
Property `path` gives the selected nodes from the root.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property            | Attribute                     | Type                  | Default     | Description                      |
| ------------------- | ----------------------------- | --------------------- | ----------- | -------------------------------- |
| `data`              | `data`                        | `TreeNode[]`          | `[]`        |                                  |
| `changeOnSelect`    | `change-on-select`            | `boolean`             |             |                                  |
| `expandTrigger`     | `expand-trigger`              | `"click" \| "hover"`  | `"click"`   |                                  |
| `separator`         | `separator`                   | `string`              | `" / "`     |                                  |
| `clearable`         | `clearable`                   | `boolean`             |             |                                  |
| `placeholder`       | `placeholder`                 | `string`              | `""`        |                                  |
| `maxDropdownHeight` | `max-dropdown-height`         | `number`              | `280`       |                                  |
| `variant`           | `variant` (reflected)         | `string`              | `"default"` |                                  |
| `radius`            | `radius` (reflected)          | `string \| undefined` |             |                                  |
| `dropdownOpened`    | `dropdown-opened` (reflected) | `boolean`             |             |                                  |
| `path`              | —                             | `TreeNode[]`          |             | Selected node and its ancestors. |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `change`, `input` |             |

## Slots

| Name                                       | Description |
| ------------------------------------------ | ----------- |
| `label`, `helper`, `error`, `left-section` |             |

## CSS parts

| Name                                                                                            | Description |
| ----------------------------------------------------------------------------------------------- | ----------- |
| `root`, `label`, `wrapper`, `input`, `helper`, `error`, `dropdown`, `column`, `option`, `clear` |             |

## CSS custom properties

| Name                                  | Description |
| ------------------------------------- | ----------- |
| `--nlc-cascader-column-width (160px)` |             |

## Example

Adapted from `src/components/cascader/cascader.demo.html`, texts in English (run `npm run dev`, then `?only=cascader`):

```html
<nlc-grid cols="1" cols-md="2">
  <nlc-cascader
    class="cascader-demo"
    label="Location"
    placeholder="Region / province / town"
    clearable
    value="bergamo"
  ></nlc-cascader>
  <nlc-cascader
    class="cascader-demo"
    label="Hover + intermediate selection"
    placeholder="Choose"
    expand-trigger="hover"
    change-on-select
  ></nlc-cascader>
</nlc-grid>
<script>
  const places = [
    {
      value: "lombardia",
      label: "Lombardia",
      children: [
        {
          value: "mi",
          label: "Milano",
          children: [
            { value: "milano", label: "Milano" },
            { value: "monza", label: "Monza" },
          ],
        },
        {
          value: "bg",
          label: "Bergamo",
          children: [
            { value: "bergamo", label: "Bergamo" },
            { value: "treviglio", label: "Treviglio" },
          ],
        },
      ],
    },
    {
      value: "lazio",
      label: "Lazio",
      children: [
        {
          value: "rm",
          label: "Roma",
          children: [
            { value: "roma", label: "Roma" },
            { value: "tivoli", label: "Tivoli" },
          ],
        },
      ],
    },
    { value: "molise", label: "Molise", disabled: true },
  ];
  document
    .querySelectorAll(".cascader-demo")
    .forEach((el) => (el.data = places));
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
