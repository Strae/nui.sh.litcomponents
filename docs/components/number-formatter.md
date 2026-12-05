# `<nlc-number-formatter>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/number-formatter";
```

Formats a number with `Intl.NumberFormat` (locale-aware thousands/decimal separators,
currency, percent, units, compact notation).

Attributes: `value`, `locale` (default: document language), `format`
(`decimal|currency|percent|unit`), `currency` (e.g. `EUR`), `unit` (e.g. `kilometer`),
`notation` (`standard|compact`), `decimal-scale` (fixed decimals), `prefix`, `suffix`.

## Properties

| Property       | Attribute       | Type                                             | Default      | Description                                           |
| -------------- | --------------- | ------------------------------------------------ | ------------ | ----------------------------------------------------- |
| `value`        | `value`         | `number`                                         | `0`          |                                                       |
| `locale`       | `locale`        | `string \| undefined`                            |              |                                                       |
| `format`       | `format`        | `"decimal" \| "currency" \| "percent" \| "unit"` | `"decimal"`  |                                                       |
| `currency`     | `currency`      | `string`                                         | `"EUR"`      |                                                       |
| `unit`         | `unit`          | `string \| undefined`                            |              |                                                       |
| `notation`     | `notation`      | `"standard" \| "compact"`                        | `"standard"` |                                                       |
| `decimalScale` | `decimal-scale` | `number \| undefined`                            |              |                                                       |
| `prefix`       | `prefix`        | `string`                                         |              |                                                       |
| `suffix`       | `suffix`        | `string`                                         |              |                                                       |
| `formatted`    | —               |                                                  |              | The formatted string (also usable without rendering). |

## Example

Adapted from `src/components/number-formatter/number-formatter.demo.html`, texts in English (run `npm run dev`, then `?only=number-formatter`):

```html
<nlc-data-list orientation="horizontal" style="max-width: 420px">
  <nlc-data-list-item label="Decimal"
    ><nlc-number-formatter
      value="1234567.891"
      decimal-scale="2"
    ></nlc-number-formatter
  ></nlc-data-list-item>
  <nlc-data-list-item label="Currency"
    ><nlc-number-formatter
      value="1499.9"
      format="currency"
      currency="EUR"
    ></nlc-number-formatter
  ></nlc-data-list-item>
  <nlc-data-list-item label="Percent"
    ><nlc-number-formatter
      value="0.256"
      format="percent"
      decimal-scale="1"
    ></nlc-number-formatter
  ></nlc-data-list-item>
  <nlc-data-list-item label="Compact"
    ><nlc-number-formatter
      value="2500000"
      notation="compact"
    ></nlc-number-formatter
  ></nlc-data-list-item>
  <nlc-data-list-item label="Unit"
    ><nlc-number-formatter
      value="42"
      format="unit"
      unit="kilometer-per-hour"
    ></nlc-number-formatter
  ></nlc-data-list-item>
</nlc-data-list>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
