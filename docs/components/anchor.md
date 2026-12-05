# `<nlc-anchor>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/anchor";
```

Themed link.

Attributes: `href`, `target`, `rel` (defaults to `noopener noreferrer` with
`target="_blank"`), `download`, `underline` (`hover|always|never`), `size`, `c`, `fw`.

## Properties

| Property   | Attribute  | Type                  | Default | Description |
| ---------- | ---------- | --------------------- | ------- | ----------- |
| `href`     | `href`     | `string \| undefined` |         |             |
| `target`   | `target`   | `string \| undefined` |         |             |
| `rel`      | `rel`      | `string \| undefined` |         |             |
| `download` | `download` | `string \| undefined` |         |             |

## Slots

| Name      | Description  |
| --------- | ------------ |
| (default) | Link content |

## CSS parts

| Name     | Description      |
| -------- | ---------------- |
| `anchor` | The native `<a>` |

## CSS custom properties

| Name                 | Description |
| -------------------- | ----------- |
| `--nlc-anchor-color` |             |

## Example

Adapted from `src/components/anchor/anchor.demo.html`, texts in English (run `npm run dev`, then `?only=anchor`):

```html
<nlc-group>
  <nlc-anchor href="#anchor">Hover underline</nlc-anchor>
  <nlc-anchor href="#anchor" underline="always">Always underlined</nlc-anchor>
  <nlc-anchor href="https://lit.dev" target="_blank" c="success"
    >External</nlc-anchor
  >
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
