# `<nlc-focus-trap>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/focus-trap";
```

Keeps keyboard focus inside its content while `active`. On deactivation focus returns
to the previously focused element. Mark the initial target with `data-autofocus`.

## Properties

| Property | Attribute            | Type      | Default | Description |
| -------- | -------------------- | --------- | ------- | ----------- |
| `active` | `active` (reflected) | `boolean` | `false` |             |

## Slots

| Name      | Description              |
| --------- | ------------------------ |
| (default) | Content that traps focus |

## Example

Adapted from `src/components/focus-trap/focus-trap.demo.html`, texts in English (run `npm run dev`, then `?only=focus-trap`):

```html
<nlc-button id="ft-toggle" variant="light">Enable focus trap</nlc-button>
<nlc-focus-trap id="ft">
  <nlc-box p="md" bg="surface" radius="md">
    <div class="pg-row">
      <nlc-text-input placeholder="First field" data-autofocus></nlc-text-input>
      <nlc-text-input placeholder="Second field"></nlc-text-input>
      <nlc-button id="ft-off">Disable</nlc-button>
    </div>
  </nlc-box>
</nlc-focus-trap>
<script>
  const ft = document.getElementById("ft");
  document
    .getElementById("ft-toggle")
    .addEventListener("click", () => (ft.active = true));
  document
    .getElementById("ft-off")
    .addEventListener("click", () => (ft.active = false));
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
