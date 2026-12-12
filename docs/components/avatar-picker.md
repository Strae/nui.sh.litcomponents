# `<nlc-avatar-picker>`

Last updated: 2026-12-12

```js
import "nui.sh.litcomponents/avatar-picker";
```

Select one avatar from a grid of cards. The selected card has a thick
outline in `--nlc-color-primary`. Arrow keys move and select, wrapping and
skipping disabled cards. Home and End select the first and last enabled
card. Tab enters at the selected enabled card (or the first enabled card)
and leaves the group on the next press.

## Properties

| Property   | Attribute      | Type                                   | Default | Description                                 |
| ---------- | -------------- | -------------------------------------- | ------- | ------------------------------------------- |
| `items`    | `items` (JSON) | `NlcAvatarChoice[]`                    | `[]`    | The avatar cards                            |
| `value`    | `value`        | `string`                               | `""`    | Selected value                              |
| `label`    | `label`        | `string`                               | `""`    | Accessible name of the radio group          |
| `disabled` | `disabled`     | `boolean`                              | `false` | Disables and dims all cards                 |
| `size`     | `size`         | `"xs" \| "sm" \| "md" \| "lg" \| "xl"` | `"lg"`  | Size of the avatars                         |
| `loading`  | `loading`      | `boolean`                              | `false` | Marks the group busy and disables its cards |

Each `NlcAvatarChoice` has a unique string `value` and a string `label`.
Optional fields are `src` (image URL), `name` (for fallback initials,
defaults to `label`), `description` (a line below the label), and `disabled`
(dims and disables the card).

## Events

| Name     | Detail              | Description                                                        |
| -------- | ------------------- | ------------------------------------------------------------------ |
| `change` | `{ value: string }` | Bubbles and is composed; fires when the user changes the selection |

## CSS parts

| Name          | Description                   |
| ------------- | ----------------------------- |
| `card`        | Radio button for a choice     |
| `avatar`      | Avatar within a card          |
| `label`       | Label below the avatar        |
| `description` | Optional text below the label |

## CSS custom properties

| Name                      | Description                           |
| ------------------------- | ------------------------------------- |
| `--nlc-avatar-picker-min` | Minimum card width (default `7.5rem`) |

## Example

See `src/components/avatar-picker/avatar-picker.demo.html` for a gallery
with image URLs and a loading state (run `npm run dev`, then
`?only=avatar-picker`).

```html
<nlc-avatar-picker
  label="Choose an avatar"
  value="ada"
  items='[
    {"value":"ada","label":"Ada","name":"Ada Lovelace","src":"/images/ada.png"},
    {"value":"grace","label":"Grace","name":"Grace Hopper","description":"Initials only"}
  ]'
></nlc-avatar-picker>
```

## Network and data

Choices come from the `items` property or the JSON attribute. Image URLs,
including SVG data URLs, are loaded by the browser through the `<img>` in
[`nlc-avatar`](avatar.md).
