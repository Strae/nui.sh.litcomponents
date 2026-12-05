# `<nlc-select>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/select";
```

Custom select built on the combobox primitive. It supports several selection modes:

- single (default): `value` is a string;
- `searchable`: type to filter;
- `multiple`: `value` is an array (JSON attribute), shown as removable pills;
- `creatable`: values not in the list can be added ("tags" with `multiple`);
  with `split-chars` (default `,`) typing a separator creates the tag.
  For a plain native picker (best on mobile) use `nlc-native-select`.

Attributes: all field attributes plus `data` or `<option>` children, `searchable`,
`multiple`, `creatable`, `clearable`, `allow-deselect` (single: click the selected
option to clear), `hide-picked` (multiple), `max-values`, `limit`, `nothing-found`,
`max-dropdown-height`, `placeholder`, `variant`, `radius`.

Extends `nlcComboboxBase`: it also has the [inherited properties](../Base-classes.md#combobox).

## Properties

| Property        | Attribute                | Type                   | Default                                     | Description                                                                                                                   |
| --------------- | ------------------------ | ---------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `searchable`    | `searchable` (reflected) | `boolean`              |                                             |                                                                                                                               |
| `multiple`      | `multiple` (reflected)   | `boolean`              |                                             |                                                                                                                               |
| `creatable`     | `creatable`              | `boolean`              |                                             |                                                                                                                               |
| `clearable`     | `clearable`              | `boolean \| undefined` | enabled for searchable or creatable selects | Shows the clear button when there is a selection. Set `clearable="false"` to hide it. Disabled and read-only selects hide it. |
| `allowDeselect` | `allow-deselect`         | `boolean`              |                                             |                                                                                                                               |
| `hidePicked`    | `hide-picked`            | `boolean`              |                                             |                                                                                                                               |
| `maxValues`     | `max-values`             | `number`               | `Infinity`                                  |                                                                                                                               |
| `splitChars`    | `split-chars`            | `string`               | `","`                                       |                                                                                                                               |
| `values`        | —                        | `string[]`             |                                             | Selected values as an array (works for single and multiple).                                                                  |
| `options`       | —                        |                        |                                             |                                                                                                                               |
| `value`         | `value`                  | `string`               | `""`                                        |                                                                                                                               |

## Events

| Name              | Description                                  |
| ----------------- | -------------------------------------------- |
| `change`, `input` |                                              |
| `nlc-create`      | A new value was created, `detail: { value }` |

## Slots

| Name                                       | Description                                                |
| ------------------------------------------ | ---------------------------------------------------------- |
| (default)                                  | `<option>` / `<optgroup>` elements (alternative to `data`) |
| `label`, `helper`, `error`, `left-section` |                                                            |

## CSS parts

| Name                                                                                                            | Description |
| --------------------------------------------------------------------------------------------------------------- | ----------- |
| `root`, `label`, `wrapper`, `input`, `helper`, `error`, `dropdown`, `option`, `group`, `empty`, `pill`, `clear` |             |

## Example

Adapted from `src/components/select/select.demo.html`, texts in English (run `npm run dev`, then `?only=select`):

```html
<nlc-grid cols="1" cols-md="2">
  <nlc-select
    label="Framework"
    placeholder="Choose…"
    data='["React", "Lit", "Vue", "Svelte", "Angular"]'
    clearable
  ></nlc-select>
  <nlc-select
    label="Searchable, with groups"
    searchable
    placeholder="Search a language"
    data='[{"group":"Frontend","items":["JavaScript","TypeScript","Elm"]},{"group":"Backend","items":["Go","Rust","Python",{"value":"cobol","label":"COBOL","disabled":true}]}]'
  ></nlc-select>
  <nlc-select
    label="Multiple"
    multiple
    searchable
    clearable
    value='["lit","vue"]'
    placeholder="Add"
  >
    <option value="react">React</option>
    <option value="lit">Lit</option>
    <option value="vue">Vue</option>
    <option value="svelte">Svelte</option>
    <option value="solid">Solid</option>
  </nlc-select>
  <nlc-select
    label="Tag (multiple + creatable)"
    multiple
    creatable
    searchable
    helper="Enter or comma to create a tag"
    value='["web"]'
    data='["web","css","a11y","performance"]'
    placeholder="Add tag"
  ></nlc-select>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
