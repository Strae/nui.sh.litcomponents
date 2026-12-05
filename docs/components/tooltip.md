# `<nlc-tooltip>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/tooltip";
```

Tooltip for the wrapped element. Opens on hover (mouse), keyboard focus and long-press
(touch). The text is also exposed as `aria-description` on the target.

Attributes: `label`, `placement` (default `top`), `offset` (6), `open-delay` (300),
`close-delay` (0), `with-arrow`, `multiline`, `color`, `disabled`, `opened` (controlled).

## Properties

| Property     | Attribute              | Type        | Default | Description |
| ------------ | ---------------------- | ----------- | ------- | ----------- |
| `label`      | `label`                | `string`    | `""`    |             |
| `placement`  | `placement`            | `Placement` | `"top"` |             |
| `offset`     | `offset`               | `number`    | `6`     |             |
| `openDelay`  | `open-delay`           | `number`    | `300`   |             |
| `closeDelay` | `close-delay`          | `number`    | `0`     |             |
| `withArrow`  | `with-arrow`           | `boolean`   |         |             |
| `disabled`   | `disabled` (reflected) | `boolean`   |         |             |
| `opened`     | `opened` (reflected)   | `boolean`   |         |             |

## Slots

| Name      | Description                              |
| --------- | ---------------------------------------- |
| (default) | The target element                       |
| `label`   | Rich tooltip content (overrides `label`) |

## CSS parts

| Name                | Description |
| ------------------- | ----------- |
| `dropdown`, `arrow` |             |

## CSS custom properties

| Name                                                                                         | Description |
| -------------------------------------------------------------------------------------------- | ----------- |
| `--nlc-tooltip-bg`, `--nlc-tooltip-color`, `--nlc-tooltip-radius`, `--nlc-tooltip-max-width` |             |

## Example

Adapted from `src/components/tooltip/tooltip.demo.html`, texts in English (run `npm run dev`, then `?only=tooltip`):

```html
<nlc-group>
  <nlc-tooltip label="Tooltip on top" with-arrow>
    <nlc-button variant="default">Hover / focus</nlc-button>
  </nlc-tooltip>
  <nlc-tooltip
    label="On the right, colored"
    placement="right"
    color="primary"
    with-arrow
  >
    <nlc-button variant="default">Color</nlc-button>
  </nlc-tooltip>
  <nlc-tooltip
    multiline
    placement="bottom"
    style="--nlc-tooltip-max-width: 200px"
    label="Multi-line tooltip: the text wraps beyond the maximum width."
  >
    <nlc-button variant="default">Multiline</nlc-button>
  </nlc-tooltip>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
