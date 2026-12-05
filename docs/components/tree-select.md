# `<nlc-tree-select>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/tree-select";
```

Select whose options are a tree. Single: pick any node (or only leaves with
`leaves-only`). `multiple`: checkboxes with cascade, `value` = checked leaves.

Attributes: all field attributes plus `data` (tree nodes), `value` (string, or JSON
array with `multiple`), `multiple`, `leaves-only`, `expanded` (JSON array),
`clearable`, `placeholder`, `max-dropdown-height`, `variant`, `radius`.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property            | Attribute                     | Type                  | Default     | Description |
| ------------------- | ----------------------------- | --------------------- | ----------- | ----------- |
| `data`              | `data`                        | `TreeNode[]`          | `[]`        |             |
| `multiple`          | `multiple` (reflected)        | `boolean`             |             |             |
| `leavesOnly`        | `leaves-only`                 | `boolean`             |             |             |
| `expanded`          | `expanded`                    | `string[]`            | `[]`        |             |
| `clearable`         | `clearable`                   | `boolean`             |             |             |
| `placeholder`       | `placeholder`                 | `string`              | `""`        |             |
| `maxDropdownHeight` | `max-dropdown-height`         | `number`              | `300`       |             |
| `variant`           | `variant` (reflected)         | `string`              | `"default"` |             |
| `radius`            | `radius` (reflected)          | `string \| undefined` |             |             |
| `dropdownOpened`    | `dropdown-opened` (reflected) | `boolean`             |             |             |
| `values`            | —                             | `string[]`            |             |             |
| `value`             | `value`                       | `string`              | `""`        |             |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `change`, `input` |             |

## Slots

| Name                                       | Description |
| ------------------------------------------ | ----------- |
| `label`, `helper`, `error`, `left-section` |             |

## CSS parts

| Name                                                                                | Description |
| ----------------------------------------------------------------------------------- | ----------- |
| `root`, `label`, `wrapper`, `input`, `helper`, `error`, `dropdown`, `pill`, `clear` |             |

## Example

Adapted from `src/components/tree-select/tree-select.demo.html`, texts in English (run `npm run dev`, then `?only=tree-select`):

```html
<nlc-grid cols="1" cols-md="2">
  <nlc-tree-select
    class="ts-demo"
    label="Category"
    placeholder="Choose a category"
    leaves-only
    clearable
  ></nlc-tree-select>
  <nlc-tree-select
    class="ts-demo"
    label="Categories (multiple)"
    placeholder="Choose"
    multiple
    value='["phones"]'
  ></nlc-tree-select>
</nlc-grid>
<script>
  const cats = [
    {
      value: "electronics",
      label: "Electronics",
      children: [
        { value: "phones", label: "Phones" },
        { value: "laptops", label: "Laptops" },
        {
          value: "audio",
          label: "Audio",
          children: [
            { value: "headphones", label: "Headphones" },
            { value: "speakers", label: "Speakers" },
          ],
        },
      ],
    },
    {
      value: "home",
      label: "Home",
      children: [
        { value: "kitchen", label: "Kitchen" },
        { value: "garden", label: "Garden" },
      ],
    },
  ];
  document.querySelectorAll(".ts-demo").forEach((el) => (el.data = cats));
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
