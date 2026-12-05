# `<nlc-list>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/list";
```

Registers `<nlc-list>`, `<nlc-list-item>`.

Bulleted or numbered list.

Attributes: `type` (`unordered|ordered`), `start` (first number), `spacing` / `size`
(`xs..xl`), `center` (center marker and content vertically), `with-padding`.

## Properties

| Property | Attribute          | Type                       | Default       | Description |
| -------- | ------------------ | -------------------------- | ------------- | ----------- |
| `type`   | `type` (reflected) | `"unordered" \| "ordered"` | `"unordered"` |             |
| `start`  | `start`            | `number`                   | `1`           |             |
| `center` | `center`           | `boolean`                  | `false`       |             |
| `role`   | —                  | `string`                   | `"list"`      |             |

## Slots

| Name      | Description                                        |
| --------- | -------------------------------------------------- |
| (default) | `nlc-list-item` elements                           |
| `icon`    | Marker cloned into every item without its own icon |

## CSS custom properties

| Name                                            | Description |
| ----------------------------------------------- | ----------- |
| `--nlc-list-spacing`, `--nlc-list-marker-color` |             |

## `<nlc-list-item>`

An item of `nlc-list`. Nested `nlc-list` elements are supported.

### Properties

| Property | Attribute | Type      | Default      | Description                                                      |
| -------- | --------- | --------- | ------------ | ---------------------------------------------------------------- |
| `marker` | —         | `unknown` | `"•"`        | Marker set by the parent list (bullet, number or a cloned icon). |
| `role`   | —         | `string`  | `"listitem"` |                                                                  |

### Slots

| Name      | Description                 |
| --------- | --------------------------- |
| (default) | Content                     |
| `icon`    | Custom marker for this item |

### CSS parts

| Name     | Description |
| -------- | ----------- |
| `marker` |             |

## Example

Adapted from `src/components/list/list.demo.html`, texts in English (run `npm run dev`, then `?only=list`):

```html
<nlc-grid cols="1" cols-sm="3">
  <nlc-list spacing="xs">
    <nlc-list-item>Clone the repository</nlc-list-item>
    <nlc-list-item
      >Install the dependencies
      <nlc-list with-padding size="sm">
        <nlc-list-item>npm install</nlc-list-item>
        <nlc-list-item>npm run dev</nlc-list-item>
      </nlc-list>
    </nlc-list-item>
    <nlc-list-item>Open the playground</nlc-list-item>
  </nlc-list>
  <nlc-list type="ordered" spacing="xs">
    <nlc-list-item>First</nlc-list-item>
    <nlc-list-item>Second</nlc-list-item>
    <nlc-list-item>Third</nlc-list-item>
  </nlc-list>
  <nlc-list spacing="sm" center>
    <nlc-theme-icon slot="icon" size="xs" radius="full" color="success"
      ><svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="3"
      >
        <path d="M5 12l5 5L20 7" /></svg
    ></nlc-theme-icon>
    <nlc-list-item>Lightweight</nlc-list-item>
    <nlc-list-item>Customizable</nlc-list-item>
    <nlc-list-item
      >Mobile first
      <nlc-theme-icon slot="icon" size="xs" radius="full" color="primary"
        ><svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
        >
          <path d="M12 5v14M5 12h14" /></svg
      ></nlc-theme-icon>
    </nlc-list-item>
  </nlc-list>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
