# `<nlc-code>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/code";
```

Inline code, or a code block with `block`.

Attributes: `block`, `color` (tinted background).

## Properties

| Property | Attribute           | Type      | Default | Description |
| -------- | ------------------- | --------- | ------- | ----------- |
| `block`  | `block` (reflected) | `boolean` | `false` |             |

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | Code        |

## CSS parts

| Name   | Description                    |
| ------ | ------------------------------ |
| `code` | The `<code>` / `<pre>` element |

## CSS custom properties

| Name            | Description |
| --------------- | ----------- |
| `--nlc-code-bg` |             |

## Example

Adapted from `src/components/code/code.demo.html`, texts in English (run `npm run dev`, then `?only=code`):

```html
<p>
  Inline: <nlc-code>npm i nui.sh.litcomponents</nlc-code> and colored
  <nlc-code color="primary">primary</nlc-code>
</p>
<nlc-code block
  >import { createTheme } from "nui.sh.litcomponents/theme"; createTheme({
  colors: { light: { primary: "#7950f2" } } }).apply();</nlc-code
>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
