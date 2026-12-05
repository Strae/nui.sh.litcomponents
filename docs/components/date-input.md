# `<nlc-date-input>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/date-input";
```

Date field with the calendar in a dropdown: single date, multiple dates or a range.
With `native` (single only) it renders the browser's `<input type="date">` instead,
which gives the OS date picker on phones.

Attributes: all field attributes plus `type` (`single|multiple|range`), `value`
(`YYYY-MM-DD` or JSON array), `min`, `max`, `excluded-dates`, `first-day-of-week`,
`locale`, `columns`, `value-format` (JSON `Intl.DateTimeFormat` options for the
displayed text, default `{"dateStyle":"medium"}`), `separator` (range, `–`),
`clearable`, `native`, `placeholder`, `variant`, `radius`.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property         | Attribute                     | Type                         | Default                   | Description |
| ---------------- | ----------------------------- | ---------------------------- | ------------------------- | ----------- |
| `type`           | `type` (reflected)            | `DatePickerType`             | `"single"`                |             |
| `min`            | `min`                         | `string \| undefined`        |                           |             |
| `max`            | `max`                         | `string \| undefined`        |                           |             |
| `excludedDates`  | `excluded-dates`              | `string[]`                   | `[]`                      |             |
| `firstDayOfWeek` | `first-day-of-week`           | `number`                     | `1`                       |             |
| `locale`         | `locale`                      | `string \| undefined`        |                           |             |
| `columns`        | `columns`                     | `number`                     | `1`                       |             |
| `valueFormat`    | `value-format`                | `Intl.DateTimeFormatOptions` | `{ dateStyle: "medium" }` |             |
| `separator`      | `separator`                   | `string`                     | `" – "`                   |             |
| `clearable`      | `clearable`                   | `boolean`                    |                           |             |
| `native`         | `native`                      | `boolean`                    |                           |             |
| `placeholder`    | `placeholder`                 | `string`                     | `""`                      |             |
| `variant`        | `variant` (reflected)         | `string`                     | `"default"`               |             |
| `radius`         | `radius` (reflected)          | `string \| undefined`        |                           |             |
| `dropdownOpened` | `dropdown-opened` (reflected) | `boolean`                    |                           |             |
| `values`         | —                             | `string[]`                   |                           |             |
| `value`          | `value`                       | `string`                     | `""`                      |             |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `change`, `input` |             |

## Slots

| Name                                       | Description                                               |
| ------------------------------------------ | --------------------------------------------------------- |
| `label`, `helper`, `error`, `left-section` |                                                           |
| `badge`                                    | Badge at the end of the label row (e.g. "Auto-generated") |

## CSS parts

| Name                                                                        | Description |
| --------------------------------------------------------------------------- | ----------- |
| `root`, `label`, `wrapper`, `input`, `helper`, `error`, `dropdown`, `clear` |             |

## Example

Adapted from `src/components/date-input/date-input.demo.html`, texts in English (run `npm run dev`, then `?only=date-input`):

```html
<nlc-grid cols="1" cols-md="3">
  <nlc-date-input
    label="Date of birth"
    placeholder="Pick a date"
    clearable
    max="2026-12-31"
  ></nlc-date-input>
  <nlc-date-input
    label="Stay"
    type="range"
    columns="2"
    placeholder="Arrival – departure"
    clearable
    value='["2026-10-12","2026-10-16"]'
  ></nlc-date-input>
  <nlc-date-input
    label="Native (system picker on mobile)"
    native
    value="2026-10-05"
  ></nlc-date-input>
</nlc-grid>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
