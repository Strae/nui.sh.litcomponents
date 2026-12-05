# `<nlc-data-list>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/data-list";
```

Registers `<nlc-data-list>`, `<nlc-data-list-item>`.

Description list (label/value pairs), e.g. for detail pages.
Mobile first: labels above values on small screens, side by side from 576px.

Attributes: `orientation` (`responsive|horizontal|vertical`), `with-dividers`.

## Properties

| Property       | Attribute       | Type                                         | Default        | Description |
| -------------- | --------------- | -------------------------------------------- | -------------- | ----------- |
| `orientation`  | `orientation`   | `"responsive" \| "horizontal" \| "vertical"` | `"responsive"` |             |
| `withDividers` | `with-dividers` | `boolean`                                    | `false`        |             |

## Slots

| Name      | Description                   |
| --------- | ----------------------------- |
| (default) | `nlc-data-list-item` elements |

## CSS custom properties

| Name                                                     | Description |
| -------------------------------------------------------- | ----------- |
| `--nlc-data-list-label-width`, `--nlc-data-list-spacing` |             |

## `<nlc-data-list-item>`

A label/value pair of `nlc-data-list`.

Attributes: `label`.

### Properties

| Property | Attribute | Type     | Default | Description |
| -------- | --------- | -------- | ------- | ----------- |
| `label`  | `label`   | `string` | `""`    |             |

### Slots

| Name      | Description                       |
| --------- | --------------------------------- |
| (default) | Value                             |
| `label`   | Label content (overrides `label`) |

### CSS parts

| Name             | Description |
| ---------------- | ----------- |
| `label`, `value` |             |

## Example

Adapted from `src/components/data-list/data-list.demo.html`, texts in English (run `npm run dev`, then `?only=data-list`):

```html
<nlc-data-list with-dividers style="max-width: 560px">
  <nlc-data-list-item label="Name">John Smith</nlc-data-list-item>
  <nlc-data-list-item label="Email">john.smith@example.com</nlc-data-list-item>
  <nlc-data-list-item label="Role"
    ><nlc-badge variant="light">Administrator</nlc-badge></nlc-data-list-item
  >
  <nlc-data-list-item label="Bio"
    >Frontend developer, fond of web components and
    accessibility.</nlc-data-list-item
  >
</nlc-data-list>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
