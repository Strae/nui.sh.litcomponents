# `nlc-schema-form`

Last updated: 2026-12-05

A value described by a JSON Schema, edited as form fields instead of JSON
(GUIDED-01 G4). Settings uses it for the JSON properties of the page blocks
(the schemas of the PageBlocksManager catalog), the settings of fields and
field types, and anywhere a configuration has a known shape; the JSON stays one
click away.

```js
import "nui.sh.litcomponents/schema-form";
import { fieldKind } from "nui.sh.litcomponents/schema-form";
```

| Property   | Default     | Description                                                                                                         |
| ---------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| `schema`   | `undefined` | The JSON Schema of the value.                                                                                       |
| `value`    | `undefined` | The value; a change never mutates it.                                                                               |
| `trees`    | `{}`        | `Record<name, NlcTokenNode[]>`: the trees a string with `x-tree: "<name>"` is picked from (as in `nlc-json-input`). |
| `label`    | `""`        | Heading of the form.                                                                                                |
| `disabled` | `false`     | Read only.                                                                                                          |

Event: `nlc-schema-change` with `detail: { value }` (`undefined` when nothing
is left).

## What each schema becomes

`fieldKind(schema)` (pure, exported) decides the control:

| Schema                                                                                                    | Kind                                      | Control                                                                                                                |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| object with `properties`                                                                                  | `object`                                  | One field per property, `required` marked and listed when missing; keys the schema does not know are kept as they are. |
| object with `additionalProperties` of a simple kind                                                       | `map`                                     | Key → value rows (add, rename, remove).                                                                                |
| array of strings (`enum`, `x-tree` or free)                                                               | `tags`                                    | A multi-select of the choices, `nlc-token-field` (list) for a tree, free tags otherwise.                               |
| array of objects                                                                                          | `rows`                                    | A card per item with its fields, titled by its first text; add, move up/down, remove.                                  |
| string with `enum`                                                                                        | `enum`                                    | A select.                                                                                                              |
| string with `x-tree`                                                                                      | `tree`                                    | `nlc-token-field` (path, strict) on that tree.                                                                         |
| string / number / integer / boolean                                                                       | `text` / `number` / `integer` / `boolean` | Text, number input, switch.                                                                                            |
| no shape, `anyOf` / `oneOf` / `allOf` / `$ref` / `if`, an object without properties, deeper than 4 levels | `json`                                    | `nlc-json-input` with the schema.                                                                                      |

Labels come from `title` (else the key); helpers from `description` and
`examples` (the first example is also the placeholder).

The pure helpers of `model.ts` (`propertiesOf`, `withKey`, `withItem`,
`moveItem`, `renameKey`, `newItem`, `missingKeys`, `itemTitle`) are covered by
`test/unit/schema-form-model.test.ts`.

## Texts

`schemaExample`, `schemaMissing`, `schemaKey`, `schemaValue`, `schemaRemove`,
`schemaAdd`, `schemaUp`, `schemaDown`, `schemaTagsHelp` in `strings.ts`
(English) and `strings-it.ts`; overridable as every `nlc` text.

## Demo

`src/components/schema-form/schema-form.demo.html` (playground
`?only=schema-form`): the KPI items and the summary of a customer card, with
the trees of fields and entity types.
