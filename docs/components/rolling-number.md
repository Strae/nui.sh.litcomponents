# `<nlc-rolling-number>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/rolling-number";
```

Number whose digits roll (odometer effect) when `value` changes. Formatting is
locale-aware (`Intl.NumberFormat`); static under `prefers-reduced-motion`.

Attributes: `value`, `locale`, `decimal-scale`, `prefix`, `suffix`, `duration` (ms, 600).

## Properties

| Property       | Attribute       | Type                  | Default | Description |
| -------------- | --------------- | --------------------- | ------- | ----------- |
| `value`        | `value`         | `number`              | `0`     |             |
| `locale`       | `locale`        | `string \| undefined` |         |             |
| `decimalScale` | `decimal-scale` | `number \| undefined` |         |             |
| `prefix`       | `prefix`        | `string`              |         |             |
| `suffix`       | `suffix`        | `string`              |         |             |
| `duration`     | `duration`      | `number`              | `600`   |             |

## CSS parts

| Name    | Description |
| ------- | ----------- |
| `digit` |             |

## CSS custom properties

| Name                            | Description |
| ------------------------------- | ----------- |
| `--nlc-rolling-number-duration` |             |

## Example

Adapted from `src/components/rolling-number/rolling-number.demo.html`, texts in English (run `npm run dev`, then `?only=rolling-number`):

```html
<nlc-group>
  <nlc-title order="2"
    ><nlc-rolling-number id="rn" value="1234" prefix="€ "></nlc-rolling-number
  ></nlc-title>
  <nlc-button id="rn-btn" variant="light">Random number</nlc-button>
</nlc-group>
<script>
  document.getElementById("rn-btn").addEventListener("click", () => {
    document.getElementById("rn").value = Math.round(Math.random() * 99999);
  });
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
