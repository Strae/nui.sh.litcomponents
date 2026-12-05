# `<nlc-radio>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/radio";
```

Registers `<nlc-radio>`, `<nlc-radio-group>`.

A radio option. Must be placed inside `nlc-radio-group`, which owns the value,
the form submission and keyboard navigation (arrows, roving tabindex).

Attributes: `value`, `label`, `helper`, `disabled`, `color`, `size`, `label-position`.

## Properties

| Property   | Attribute              | Type      | Default   | Description |
| ---------- | ---------------------- | --------- | --------- | ----------- |
| `value`    | `value`                | `string`  |           |             |
| `label`    | `label`                | `string`  |           |             |
| `helper`   | `helper`               | `string`  |           |             |
| `checked`  | `checked` (reflected)  | `boolean` |           |             |
| `disabled` | `disabled` (reflected) | `boolean` |           |             |
| `role`     | —                      | `string`  | `"radio"` |             |

## Slots

| Name              | Description |
| ----------------- | ----------- |
| `label`, `helper` |             |

## CSS parts

| Name                               | Description |
| ---------------------------------- | ----------- |
| `root`, `radio`, `label`, `helper` |             |

## CSS custom properties

| Name                                       | Description |
| ------------------------------------------ | ----------- |
| `--nlc-radio-border-color`, `--nlc-accent` |             |

## `<nlc-radio-group>`

Radio group: holds the selected `value`, submits it under `name`, and handles keyboard
navigation like native radios (arrow keys move and select; Tab enters/leaves the group).

Attributes: `name`, `value`, `label`, `helper`, `error`, `order`, `required`, `disabled`,
`orientation` (`vertical|horizontal`).

Extends `nlcFormControl`: it also has the [inherited properties](../Base-classes.md#form-control).

### Properties

| Property      | Attribute                 | Type                         | Default        | Description |
| ------------- | ------------------------- | ---------------------------- | -------------- | ----------- |
| `orientation` | `orientation` (reflected) | `"vertical" \| "horizontal"` | `"vertical"`   |             |
| `role`        | —                         | `string`                     | `"radiogroup"` |             |

### Methods

| Method            | Description |
| ----------------- | ----------- |
| `focus(options?)` |             |

### Events

| Name              | Description |
| ----------------- | ----------- |
| `change`, `input` |             |

### Slots

| Name                       | Description          |
| -------------------------- | -------------------- |
| (default)                  | `nlc-radio` elements |
| `label`, `helper`, `error` |                      |

### CSS parts

| Name                                        | Description |
| ------------------------------------------- | ----------- |
| `root`, `label`, `items`, `helper`, `error` |             |

## Example

Adapted from `src/components/radio/radio.demo.html`, texts in English (run `npm run dev`, then `?only=radio`):

```html
<nlc-radio-group
  name="plan"
  label="Plan"
  helper="You can change it at any time"
  value="pro"
  required
>
  <nlc-radio value="free" label="Free" helper="To get started"></nlc-radio>
  <nlc-radio value="pro" label="Pro" helper="For professionals"></nlc-radio>
  <nlc-radio
    value="team"
    label="Team"
    disabled
    helper="Coming soon"
  ></nlc-radio>
</nlc-radio-group>
<nlc-radio-group name="size" label="Horizontal" orientation="horizontal">
  <nlc-radio value="s" label="S" color="success"></nlc-radio>
  <nlc-radio value="m" label="M" color="success"></nlc-radio>
  <nlc-radio value="l" label="L" color="success"></nlc-radio>
</nlc-radio-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
