# `<nlc-avatar>`

Last updated: 2026-12-12

```js
import "nui.sh.litcomponents/avatar";
```

Registers `<nlc-avatar>`, `<nlc-avatar-group>`.

User avatar: image, initials (from `name`) or a placeholder icon.

Images load lazily (`loading="lazy"`) and decode asynchronously. The fallback
(slotted content, then initials, then the placeholder icon) stays underneath
the image. It remains visible while the image loads and if the image fails.

Attributes: `src`, `alt`, `name` (initials + accessible name), `auto-color`
(color derived from `name`), `variant` (default `light`), `color`, `size` (`xs..xl`),
`radius`.

## Properties

| Property    | Attribute    | Type                  | Default | Description |
| ----------- | ------------ | --------------------- | ------- | ----------- |
| `src`       | `src`        | `string \| undefined` |         |             |
| `alt`       | `alt`        | `string \| undefined` |         |             |
| `name`      | `name`       | `string`              | `""`    |             |
| `autoColor` | `auto-color` | `boolean`             | `false` |             |
| `initials`  | —            |                       |         |             |

## Slots

| Name      | Description                                                |
| --------- | ---------------------------------------------------------- |
| (default) | Custom content (icon, text), replaces initials/placeholder |

## CSS parts

| Name            | Description |
| --------------- | ----------- |
| `root`, `image` |             |

## CSS custom properties

| Name                                                       | Description |
| ---------------------------------------------------------- | ----------- |
| `--nlc-avatar-size`, `--nlc-avatar-radius`, `--nlc-accent` |             |

## `<nlc-avatar-group>`

Overlapping row of avatars.

### Slots

| Name      | Description           |
| --------- | --------------------- |
| (default) | `nlc-avatar` elements |

### CSS custom properties

| Name                         | Description                             |
| ---------------------------- | --------------------------------------- |
| `--nlc-avatar-group-spacing` | Overlap (negative margin, default -8px) |

## Example

Adapted from `src/components/avatar/avatar.demo.html`, texts in English (run `npm run dev`, then `?only=avatar`):

```html
<nlc-group>
  <nlc-avatar
    src="https://i.pravatar.cc/120?img=12"
    name="John Smith"
  ></nlc-avatar>
  <nlc-avatar src="data:image/png;base64,AA==" name="Alex Brown"></nlc-avatar>
  <nlc-avatar name="Jane Doe" auto-color></nlc-avatar>
  <nlc-avatar
    name="Mark Green"
    variant="filled"
    color="primary"
    size="lg"
  ></nlc-avatar>
  <nlc-avatar size="xl" radius="md"></nlc-avatar>
  <nlc-avatar-group>
    <nlc-avatar src="https://i.pravatar.cc/120?img=5" alt="A"></nlc-avatar>
    <nlc-avatar src="https://i.pravatar.cc/120?img=8" alt="B"></nlc-avatar>
    <nlc-avatar src="https://i.pravatar.cc/120?img=9" alt="C"></nlc-avatar>
    <nlc-avatar name="+ 5"></nlc-avatar>
  </nlc-avatar-group>
</nlc-group>
```

## Network and data

The browser loads the supplied `src` as an image. The component does not fetch
any other data.
