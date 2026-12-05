# `<nlc-date-picker>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/date-picker";
```

Inline calendar. One component for single dates, multiple dates and ranges, with
month → year → decade navigation (click the header). Locale-aware via `Intl`.
Keyboard (WAI-ARIA grid): arrows ±1 day / ±1 week, PageUp/PageDown ±1 month
(Shift = year), Home/End start/end of week, Enter/Space select.

Attributes: `type` (`single|multiple|range`), `value` (`YYYY-MM-DD`, or JSON array for
multiple / range), `min`, `max`, `excluded-dates` (JSON array), `first-day-of-week`
(0 = Sunday, default 1), `locale`, `columns` (months shown, stacked on mobile),
`default-month` (`YYYY-MM-DD`), `allow-deselect`, `hide-outside-dates`,
`hide-weekends-color`, `color`, `name`, `disabled`.
Property `isDateDisabled: (date) => boolean`.

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

## Properties

| Property            | Attribute             | Type                                  | Default    | Description                    |
| ------------------- | --------------------- | ------------------------------------- | ---------- | ------------------------------ |
| `type`              | `type` (reflected)    | `DatePickerType`                      | `"single"` |                                |
| `min`               | `min`                 | `string \| undefined`                 |            |                                |
| `max`               | `max`                 | `string \| undefined`                 |            |                                |
| `excludedDates`     | `excluded-dates`      | `string[]`                            | `[]`       |                                |
| `firstDayOfWeek`    | `first-day-of-week`   | `number`                              | `1`        |                                |
| `locale`            | `locale`              | `string \| undefined`                 |            |                                |
| `columns`           | `columns`             | `number`                              | `1`        |                                |
| `defaultMonth`      | `default-month`       | `string \| undefined`                 |            |                                |
| `allowDeselect`     | `allow-deselect`      | `boolean`                             |            |                                |
| `hideWeekendsColor` | `hide-weekends-color` | `boolean`                             |            |                                |
| `isDateDisabled`    | —                     | `((d: Date) => boolean) \| undefined` |            |                                |
| `values`            | —                     | `string[]`                            |            | Selected dates as ISO strings. |
| `value`             | `value`               | `string`                              | `""`       |                                |

## Methods

| Method       | Description                                                         |
| ------------ | ------------------------------------------------------------------- |
| `goTo(date)` | Shows the month containing `date` (and moves keyboard focus there). |

## Events

| Name              | Description |
| ----------------- | ----------- |
| `change`, `input` |             |

## CSS parts

| Name                                                    | Description |
| ------------------------------------------------------- | ----------- |
| `header`, `level`, `previous`, `next`, `weekday`, `day` |             |

## CSS custom properties

| Name                                                                                    | Description |
| --------------------------------------------------------------------------------------- | ----------- |
| `--nlc-date-picker-cell-size (36px)`, `--nlc-date-picker-weekend-color`, `--nlc-accent` |             |

## Example

Adapted from `src/components/date-picker/date-picker.demo.html`, texts in English (run `npm run dev`, then `?only=date-picker`):

```html
<nlc-group align="start" gap="xl">
  <nlc-stack gap="xs">
    <nlc-text size="sm" fw="medium">Single</nlc-text>
    <nlc-date-picker value="2026-10-05" allow-deselect></nlc-date-picker>
  </nlc-stack>
  <nlc-stack gap="xs">
    <nlc-text size="sm" fw="medium"
      >Range over two months (stacked on mobile)</nlc-text
    >
    <nlc-date-picker
      type="range"
      columns="2"
      value='["2026-10-08","2026-10-15"]'
      min="2026-10-01"
      color="success"
    ></nlc-date-picker>
  </nlc-stack>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
