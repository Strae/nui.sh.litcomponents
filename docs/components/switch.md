# `<nlc-switch>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/switch";
```

On/off switch: a native checkbox with `role="switch"`. Same API as `nlc-checkbox`,
so it also works inside `nlc-checkbox-group`.

Extra attributes: `on-label` / `off-label` (short text inside the track).

Extends `nlcCheckboxBase`: it also has the [inherited properties](../Base-classes.md#checkbox-base).

## Properties

| Property    | Attribute   | Type     | Default    | Description |
| ----------- | ----------- | -------- | ---------- | ----------- |
| `onLabel`   | `on-label`  | `string` |            |             |
| `offLabel`  | `off-label` | `string` |            |             |
| `inputRole` | —           | `string` | `"switch"` |             |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `change`, `input` |             |

## Slots

| Name                       | Description                 |
| -------------------------- | --------------------------- |
| `thumb`                    | Content of the thumb (icon) |
| `label`, `helper`, `error` |                             |

## CSS parts

| Name                                                                | Description |
| ------------------------------------------------------------------- | ----------- |
| `root`, `input`, `thumb`, `track-label`, `label`, `helper`, `error` |             |

## CSS custom properties

| Name                                  | Description |
| ------------------------------------- | ----------- |
| `--nlc-switch-radius`, `--nlc-accent` |             |

## Example

Adapted from `src/components/switch/switch.demo.html`, texts in English (run `npm run dev`, then `?only=switch`):

```html
<nlc-switch label="Notifications" helper="Receive weekly emails"></nlc-switch>
<nlc-group>
  <nlc-switch checked label="On"></nlc-switch>
  <nlc-switch
    checked
    color="success"
    size="lg"
    on-label="on"
    off-label="off"
    label="With label"
  ></nlc-switch>
  <nlc-switch size="xl" on-label="on" off-label="off"></nlc-switch>
  <nlc-switch disabled label="Disabled"></nlc-switch>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
