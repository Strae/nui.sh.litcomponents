# `<nlc-icon-button>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/icon-button";
```

Square button for an icon. Covers close buttons, burger menus and floating action buttons.
Always set `label` (accessible name), since there is no visible text.

Attributes: everything from `nlc-button` (variant default `subtle`, color, size,
radius, loading, disabled, href, type) plus:

- `label`: accessible name (required)
- `preset`: `close` (built-in X) | `burger` (animated, toggles `opened` on click)
- `opened`: burger state, reflected to `aria-expanded`
- `fab`: floating action button style; with `position`
  (`bottom-right|bottom-left|top-right|top-left`) it is fixed to the viewport

Extends `nlcButtonBase`: it also has the [inherited properties](../Base-classes.md#button-base).

**Red is for errors.** With `color="danger"` a button or icon button that is not `filled` (a trash icon, a `subtle`,
`outline`, `light` or `transparent` delete) rests neutral (muted text, the plain border or surface) and shows the danger
color only on hover and keyboard focus; a `filled` danger button (the confirm step of a delete) keeps it.

## Properties

| Property  | Attribute             | Type                               | Default     | Description |
| --------- | --------------------- | ---------------------------------- | ----------- | ----------- |
| `label`   | `label`               | `string`                           | `""`        |             |
| `preset`  | `preset` (reflected)  | `"close" \| "burger" \| undefined` |             |             |
| `opened`  | `opened` (reflected)  | `boolean`                          | `false`     |             |
| `variant` | `variant` (reflected) |                                    | `undefined` |             |

## Slots

| Name      | Description                        |
| --------- | ---------------------------------- |
| (default) | The icon (ignored with a `preset`) |

## CSS parts

| Name     | Description |
| -------- | ----------- |
| `button` |             |

## CSS custom properties

| Name                                                                                 | Description |
| ------------------------------------------------------------------------------------ | ----------- |
| `--nlc-icon-button-size`, `--nlc-icon-button-radius`, `--nlc-icon-button-fab-offset` |             |

## Example

Adapted from `src/components/icon-button/icon-button.demo.html`, texts in English (run `npm run dev`, then `?only=icon-button`):

```html
<nlc-group>
  <nlc-icon-button label="Favourite"
    ><svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    >
      <path
        d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z"
      /></svg
  ></nlc-icon-button>
  <nlc-icon-button label="Favourite" variant="filled" color="danger"
    ><svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    >
      <path
        d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z"
      /></svg
  ></nlc-icon-button>
  <nlc-icon-button label="Favourite" variant="light" radius="full" size="lg"
    ><svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    >
      <path
        d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z"
      /></svg
  ></nlc-icon-button>
  <nlc-icon-button preset="close"></nlc-icon-button>
  <nlc-icon-button preset="burger" label="Menu"></nlc-icon-button>
  <nlc-icon-button fab label="Add"
    ><svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
    >
      <path d="M12 5v14M5 12h14" /></svg
  ></nlc-icon-button>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
