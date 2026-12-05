# `<nlc-fieldset>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/fieldset";
```

Groups related fields under a legend. `disabled` disables every nested form control
(native and nlc), and restores only those it disabled itself.

Attributes: `legend`, `variant` (`default|filled|unstyled`), `radius`, `disabled`.

## Properties

| Property   | Attribute              | Type                                  | Default     | Description |
| ---------- | ---------------------- | ------------------------------------- | ----------- | ----------- |
| `legend`   | `legend`               | `string`                              | `""`        |             |
| `variant`  | `variant` (reflected)  | `"default" \| "filled" \| "unstyled"` | `"default"` |             |
| `disabled` | `disabled` (reflected) | `boolean`                             | `false`     |             |

## Slots

| Name      | Description                         |
| --------- | ----------------------------------- |
| (default) | Fields                              |
| `legend`  | Legend content (overrides `legend`) |

## CSS parts

| Name                            | Description |
| ------------------------------- | ----------- |
| `fieldset`, `legend`, `content` |             |

## CSS custom properties

| Name                                                                                         | Description |
| -------------------------------------------------------------------------------------------- | ----------- |
| `--nlc-fieldset-padding`, `--nlc-fieldset-gap`, `--nlc-fieldset-bg`, `--nlc-fieldset-radius` |             |

## Example

Adapted from `src/components/fieldset/fieldset.demo.html`, texts in English (run `npm run dev`, then `?only=fieldset`):

```html
<nlc-switch id="fs-toggle" label="Disable the fieldset"></nlc-switch>
<nlc-fieldset id="fs" legend="Personal data">
  <nlc-text-input label="Name"></nlc-text-input>
  <nlc-text-input label="Email" type="email"></nlc-text-input>
  <nlc-checkbox label="Newsletter"></nlc-checkbox>
</nlc-fieldset>
<nlc-fieldset legend="Filled variant" variant="filled">
  <nlc-text-input label="City"></nlc-text-input>
</nlc-fieldset>
<script>
  document.getElementById("fs-toggle").addEventListener("change", (e) => {
    document.getElementById("fs").disabled = e.target.checked;
  });
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
