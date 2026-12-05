# `<nlc-alert>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/alert";
```

Status message with optional title, icon and close button.

Attributes: `heading`, `variant` (`light|filled|outline|default|white|transparent`,
default `light`), `color`, `with-close-button`, `close-label`, `role`
(default `alert`; use `status` for non-urgent messages).

## Properties

| Property          | Attribute           | Type      | Default   | Description                                                                        |
| ----------------- | ------------------- | --------- | --------- | ---------------------------------------------------------------------------------- |
| `heading`         | `heading`           | `string`  | `""`      |                                                                                    |
| `withCloseButton` | `with-close-button` | `boolean` | `false`   |                                                                                    |
| `closeLabel`      | `close-label`       | `string`  | `"Close"` | English default, translatable with `setStrings()`; set `close-label` to change it. |

## Events

| Name        | Description                                                   |
| ----------- | ------------------------------------------------------------- |
| `nlc-close` | Close button clicked (cancelable: prevent to keep it visible) |

## Slots

| Name      | Description                 |
| --------- | --------------------------- |
| (default) | Message                     |
| `title`   | Title (overrides `heading`) |
| `icon`    | Icon                        |

## CSS parts

| Name                                        | Description |
| ------------------------------------------- | ----------- |
| `root`, `icon`, `title`, `message`, `close` |             |

## CSS custom properties

| Name                                                        | Description |
| ----------------------------------------------------------- | ----------- |
| `--nlc-alert-padding`, `--nlc-alert-radius`, `--nlc-accent` |             |

## Example

Adapted from `src/components/alert/alert.demo.html`, texts in English (run `npm run dev`, then `?only=alert`):

```html
<nlc-alert heading="Information" color="info" with-close-button>
  <svg
    slot="icon"
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 16v-4m0-4h.01" />
  </svg>
  Autosave is on.
</nlc-alert>
<nlc-alert heading="Error" color="danger" variant="filled"
  >The document could not be saved.</nlc-alert
>
<nlc-alert heading="Warning" color="warning" variant="outline"
  >The session expires in 5 minutes.</nlc-alert
>
<nlc-alert color="success" role="status"
  >Operation completed (no title).</nlc-alert
>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
