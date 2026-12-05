# `<nlc-missing>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/missing";
```

What still blocks a save or a confirm, shown on the buttons themselves. Wrap the buttons (one or a group of the same
context) and give the list in `items`: a small warning **count** sits on the top right corner of the group and, on
**hover or keyboard focus** (the group is focusable while something is missing), an **overlay** above it lists the
items under an intro line ("To confirm you still need to:"). A long list scrolls inside the overlay
(`--nlc-missing-max-height`). With nothing missing the buttons are shown as they are, with no count and no overlay.

The buttons keep their own `disabled` state: the host decides whether a missing item blocks them (Settings, a guided
editor) or only tells what the submit will report (a form that validates on click).

Use it beside an action that requires the user to fill in missing values.

## Properties

| Property    | Attribute               | Type                | Default                 | Description                                               |
| ----------- | ----------------------- | ------------------- | ----------------------- | --------------------------------------------------------- |
| `items`     | —                       | `string[]`          | `[]`                    | What is missing, one line each (e.g. "Subject: required") |
| `intro`     | `intro`                 | `string`            | `str("confirmMissing")` | The line above the list                                   |
| `placement` | `placement` (reflected) | `"top" \| "bottom"` | `"top"`                 | The overlay above or below the group                      |
| `align`     | `align` (reflected)     | `"end" \| "start"`  | `"end"`                 | The edge of the group the overlay is aligned with         |

## Slots

| Name      | Description |
| --------- | ----------- |
| (default) | The buttons |

## CSS parts

| Name                                         | Description                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------ |
| `group`                                      | The buttons with the count (focusable while something is missing)        |
| `count`, `overlay`, `panel`, `intro`, `list` | The count, the overlay, its scrolling panel, the intro line and the list |

## CSS custom properties

| Name                       | Default            | Description                             |
| -------------------------- | ------------------ | --------------------------------------- |
| `--nlc-missing-max-height` | `min(18rem, 50vh)` | Height of the overlay before it scrolls |
| `--nlc-missing-width`      | `min(24rem, 80vw)` | Width of the overlay                    |
| `--nlc-missing-gap`        | `0.6rem`           | Gap between the wrapped buttons         |

## Example

```html
<nlc-missing id="save-group">
  <nlc-button variant="default" disabled>Save</nlc-button>
  <nlc-button disabled>Save and back to the list</nlc-button>
</nlc-missing>
<script type="module">
  document.getElementById("save-group").items = [
    "Data: the key is missing",
    "Steps: at least one step",
  ];
</script>
```

## Accessibility

The group is focusable (`tabindex="0"`) only while something is missing, so keyboard users reach the list even when
the buttons are disabled; the overlay is a `role="tooltip"` referenced by `aria-describedby`. The count is hidden from
assistive technology (the list says it all).
