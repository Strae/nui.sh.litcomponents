# `<nlc-button>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/button";
```

Button. Renders a native `<button>`, or an `<a>` when `href` is set.
Inside a `<form>`, `type="submit"` / `type="reset"` work like native buttons.

Attributes: `variant` (`filled|light|outline|subtle|default|transparent|white`),
`color`, `size` (`xs..xl`), `radius`, `disabled`, `loading`, `block` (full width),
`compact`, `justify` (`center|between`), `type`, `href`, `target`, `name`, `value`.

Extends `nlcButtonBase`: it also has the [inherited properties](../Base-classes.md#button-base).

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

**Red is for errors.** With `color="danger"` a button or icon button that is not `filled` (a trash icon, a `subtle`,
`outline`, `light` or `transparent` delete) rests neutral (muted text, the plain border or surface) and shows the danger
color only on hover and keyboard focus; a `filled` danger button (the confirm step of a delete) keeps it.

## Slots

| Name            | Description             |
| --------------- | ----------------------- |
| (default)       | Label                   |
| `left-section`  | Before the label (icon) |
| `right-section` | After the label (icon)  |

## CSS parts

| Name     | Description              |
| -------- | ------------------------ |
| `button` | The native button/anchor |
| `label`  | Label wrapper            |

## CSS custom properties

| Name                                                                   | Description  |
| ---------------------------------------------------------------------- | ------------ |
| `--nlc-button-height`, `--nlc-button-padding-x`, `--nlc-button-radius` |              |
| `--nlc-button-gap`, `--nlc-button-font-weight`                         |              |
| `--nlc-accent`, `--nlc-on-accent`                                      | Custom color |

## Example

Adapted from `src/components/button/button.demo.html`, texts in English (run `npm run dev`, then `?only=button`):

```html
<nlc-group>
  <nlc-button>Filled</nlc-button>
  <nlc-button variant="light">Light</nlc-button>
  <nlc-button variant="outline">Outline</nlc-button>
  <nlc-button variant="subtle">Subtle</nlc-button>
  <nlc-button variant="default">Default</nlc-button>
</nlc-group>
<nlc-group>
  <nlc-button color="success">Success</nlc-button>
  <nlc-button color="danger" variant="light">Danger</nlc-button>
  <nlc-button color="warning">Warning</nlc-button>
  <nlc-button style="--nlc-accent: #e64980">Custom color</nlc-button>
</nlc-group>
<nlc-group>
  <nlc-button size="xs">xs</nlc-button>
  <nlc-button size="sm">sm</nlc-button>
  <nlc-button size="lg" radius="full">lg full</nlc-button>
  <nlc-button loading>Loading</nlc-button>
  <nlc-button disabled>Disabled</nlc-button>
  <nlc-button href="#button" variant="outline">Link</nlc-button>
</nlc-group>
<nlc-button block justify="between">
  <span slot="left-section">★</span>
  Block with sections
  <span slot="right-section">→</span>
</nlc-button>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
