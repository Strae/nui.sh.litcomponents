# `<nlc-autocomplete>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/autocomplete";
```

Free-text input with suggestions: `value` is whatever is typed; options only help.
For a value restricted to the list use `nlc-select searchable`.

Attributes: all field attributes plus `data` or `<option>` children, `limit`,
`clearable`, `placeholder`, `variant`, `radius`, `max-dropdown-height`,
`type` (`text|email|search|url`), `autocomplete`.

Extends `nlcComboboxBase`: it also has the [inherited properties](../Base-classes.md#combobox).

## Properties

| Property       | Attribute      | Type      | Default  | Description                                                                                                              |
| -------------- | -------------- | --------- | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| `clearable`    | `clearable`    | `boolean` | `true`   | Shows the clear button when there is a value. Set `clearable="false"` to hide it. Disabled and read-only inputs hide it. |
| `type`         | `type`         | `string`  | `"text"` |                                                                                                                          |
| `autocomplete` | `autocomplete` | `string`  | `"off"`  |                                                                                                                          |
| `value`        | —              | `string`  | `""`     |                                                                                                                          |

## Methods

| Method           | Description |
| ---------------- | ----------- |
| `openDropdown()` |             |

## Events

| Name                | Description                               |
| ------------------- | ----------------------------------------- |
| `input`, `change`   |                                           |
| `nlc-option-submit` | An option was picked, `detail: { value }` |

## Slots

| Name                                                        | Description                                                |
| ----------------------------------------------------------- | ---------------------------------------------------------- |
| (default)                                                   | `<option>` / `<optgroup>` elements (alternative to `data`) |
| `label`, `helper`, `error`, `left-section`, `right-section` |                                                            |

## CSS parts

| Name                                                                                           | Description |
| ---------------------------------------------------------------------------------------------- | ----------- |
| `root`, `label`, `wrapper`, `input`, `helper`, `error`, `dropdown`, `option`, `group`, `clear` |             |

## Example

Adapted from `src/components/autocomplete/autocomplete.demo.html`, texts in English (run `npm run dev`, then `?only=autocomplete`):

```html
<nlc-grid cols="1" cols-md="2">
  <nlc-autocomplete
    label="City"
    placeholder="Start typing"
    data='["London","Paris","Berlin","Madrid","Rome","Vienna","Prague","Lisbon","Dublin","Oslo","Athens","Warsaw"]'
  ></nlc-autocomplete>
  <nlc-autocomplete
    label="Email"
    type="email"
    placeholder="name@"
    id="ac-email"
  ></nlc-autocomplete>
</nlc-grid>
<script>
  // Dynamic suggestions: complete the domain.
  const ac = document.getElementById("ac-email");
  ac.addEventListener("input", () => {
    const [user] = ac.value.split("@");
    ac.data = user
      ? ["gmail.com", "outlook.com", "libero.it"].map((d) => `${user}@${d}`)
      : [];
  });
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
