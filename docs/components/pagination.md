# `<nlc-pagination>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/pagination";
```

Pagination control.

Attributes: `total` (pages), `value` (current page, 1-based), `siblings` (1),
`boundaries` (1), `with-edges` (first/last buttons), `text-controls` (prev/next show "Previous" / "Next" instead of
the chevrons), `with-controls` (prev/next,
default true), `size`, `radius`, `color`, `disabled`, `label` (nav aria-label).

## Properties

| Property       | Attribute              | Type      | Default        | Description                                                                  |
| -------------- | ---------------------- | --------- | -------------- | ---------------------------------------------------------------------------- |
| `total`        | `total`                | `number`  | `1`            |                                                                              |
| `value`        | `value` (reflected)    | `number`  | `1`            |                                                                              |
| `siblings`     | `siblings`             | `number`  |                |                                                                              |
| `boundaries`   | `boundaries`           | `number`  |                |                                                                              |
| `withEdges`    | `with-edges`           | `boolean` |                |                                                                              |
| `withControls` | `with-controls`        | `boolean` | `true`         |                                                                              |
| `textControls` | `text-controls`        | `boolean` | `false`        | prev/next as text                                                            |
| `disabled`     | `disabled` (reflected) | `boolean` |                |                                                                              |
| `label`        | `label`                | `string`  | `"Pagination"` | English default, translatable with `setStrings()`; set `label` to change it. |

## Methods

| Method          | Description                                  |
| --------------- | -------------------------------------------- |
| `setPage(page)` | Goes to a page (clamped) and fires `change`. |

## Events

| Name     | Description         |
| -------- | ------------------- |
| `change` | `detail: { value }` |

## CSS parts

| Name                                     | Description |
| ---------------------------------------- | ----------- |
| `nav`, `list`, `control`, `page`, `dots` |             |

## CSS custom properties

| Name                                                              | Description                                             |
| ----------------------------------------------------------------- | ------------------------------------------------------- |
| `--nlc-pagination-gap`, `--nlc-pagination-radius`, `--nlc-accent` |                                                         |
| `--nlc-pagination-bg`                                             | background of the buttons (default the page background) |

## Example

Adapted from `src/components/pagination/pagination.demo.html`, texts in English (run `npm run dev`, then `?only=pagination`):

```html
<nlc-pagination total="20" value="7"></nlc-pagination>
<nlc-pagination
  total="10"
  value="1"
  with-edges
  radius="full"
  color="success"
></nlc-pagination>
<nlc-pagination
  total="5"
  value="3"
  size="xs"
  with-controls="false"
></nlc-pagination>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
