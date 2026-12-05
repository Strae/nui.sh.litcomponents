# `<nlc-overflow-list>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/overflow-list";
```

Shows as many children as fit on one line and replaces the rest with a "+N" control;
activating it expands the list (wrapping). Useful for tags, avatars, filters.

Attributes: `expanded`, `gap` (CSS length, default `space.xs`), `more-label`
(template, `{n}` = hidden count; default `+{n}`), `collapsible` (show a "less" control
when expanded).

## Properties

| Property      | Attribute              | Type      | Default  | Description |
| ------------- | ---------------------- | --------- | -------- | ----------- |
| `expanded`    | `expanded` (reflected) | `boolean` |          |             |
| `moreLabel`   | `more-label`           | `string`  | `"+{n}"` |             |
| `collapsible` | `collapsible`          | `boolean` |          |             |

## Events

| Name           | Description                                |
| -------------- | ------------------------------------------ |
| `nlc-overflow` | Hidden count changed, `detail: { hidden }` |

## Slots

| Name      | Description                                                  |
| --------- | ------------------------------------------------------------ |
| (default) | Items                                                        |
| `more`    | Custom overflow control (receives the count in `data-count`) |

## CSS parts

| Name   | Description |
| ------ | ----------- |
| `more` |             |

## Example

Adapted from `src/components/overflow-list/overflow-list.demo.html`, texts in English (run `npm run dev`, then `?only=overflow-list`):

```html
<nlc-text size="sm" c="dimmed"
  >Resize the window: the tags that do not fit become "+N".</nlc-text
>
<nlc-overflow-list collapsible style="max-width: 420px">
  <nlc-badge variant="light">JavaScript</nlc-badge>
  <nlc-badge variant="light">TypeScript</nlc-badge>
  <nlc-badge variant="light">Lit</nlc-badge>
  <nlc-badge variant="light">Sass</nlc-badge>
  <nlc-badge variant="light">Web Components</nlc-badge>
  <nlc-badge variant="light">Accessibility</nlc-badge>
  <nlc-badge variant="light">Performance</nlc-badge>
  <nlc-badge variant="light">Mobile first</nlc-badge>
</nlc-overflow-list>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
