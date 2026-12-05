# `<nlc-spoiler>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/spoiler";
```

Shows the first `max-height` px of its content with a "show more" toggle.
The toggle appears only if the content actually overflows.

Attributes: `max-height` (px, default 100), `show-label`, `hide-label`, `expanded`.

## Properties

| Property    | Attribute              | Type      | Default       | Description                                                                       |
| ----------- | ---------------------- | --------- | ------------- | --------------------------------------------------------------------------------- |
| `maxHeight` | `max-height`           | `number`  | `100`         |                                                                                   |
| `showLabel` | `show-label`           | `string`  | `"Show more"` | English default, translatable with `setStrings()`; set `show-label` to change it. |
| `hideLabel` | `hide-label`           | `string`  | `"Show less"` | English default, translatable with `setStrings()`; set `hide-label` to change it. |
| `expanded`  | `expanded` (reflected) | `boolean` |               |                                                                                   |

## Events

| Name         | Description            |
| ------------ | ---------------------- |
| `nlc-toggle` | `detail: { expanded }` |

## Slots

| Name                       | Description           |
| -------------------------- | --------------------- |
| (default)                  | Content               |
| `show-label`, `hide-label` | Custom toggle content |

## CSS parts

| Name                 | Description |
| -------------------- | ----------- |
| `content`, `control` |             |

## CSS custom properties

| Name                 | Description                       |
| -------------------- | --------------------------------- |
| `--nlc-spoiler-fade` | Fade color (match the background) |

## Example

Adapted from `src/components/spoiler/spoiler.demo.html`, texts in English (run `npm run dev`, then `?only=spoiler`):

```html
<nlc-spoiler max-height="60" style="max-width: 480px">
  <nlc-text>
    Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere
    erat a ante venenatis dapibus posuere velit aliquet. Cras mattis consectetur
    purus sit amet fermentum. Donec ullamcorper nulla non metus auctor
    fringilla. Maecenas faucibus mollis interdum. Nullam quis risus eget urna
    mollis ornare vel eu leo. Vestibulum id ligula porta felis.
  </nlc-text>
</nlc-spoiler>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
