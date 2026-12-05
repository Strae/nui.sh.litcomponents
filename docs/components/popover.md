# `<nlc-popover>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/popover";
```

Floating panel attached to a target element, rendered in the top layer (never clipped).
With `trigger="hover"` it works as a hover card.

Attributes: `opened`, `placement` (`top|bottom|left|right` + `-start|-end`, default
`bottom`), `offset` (px, 8), `trigger` (`click|hover|manual`), `open-delay` /
`close-delay` (ms, hover), `with-arrow`, `width="target"` (match the target width),
`trap-focus`, `close-on-escape` (true), `close-on-click-outside` (true),
`transition` (default `pop`), `disabled`.

## Properties

| Property              | Attribute                | Type                             | Default    | Description |
| --------------------- | ------------------------ | -------------------------------- | ---------- | ----------- |
| `opened`              | `opened` (reflected)     | `boolean`                        | `false`    |             |
| `placement`           | `placement`              | `Placement`                      | `"bottom"` |             |
| `offset`              | `offset`                 | `number`                         | `8`        |             |
| `trigger`             | `trigger`                | `"click" \| "hover" \| "manual"` | `"click"`  |             |
| `openDelay`           | `open-delay`             | `number`                         | `0`        |             |
| `closeDelay`          | `close-delay`            | `number`                         | `150`      |             |
| `withArrow`           | `with-arrow`             | `boolean`                        |            |             |
| `width`               | `width`                  | `"target" \| undefined`          |            |             |
| `trapFocus`           | `trap-focus`             | `boolean`                        |            |             |
| `closeOnEscape`       | `close-on-escape`        | `boolean`                        |            |             |
| `closeOnClickOutside` | `close-on-click-outside` | `boolean`                        |            |             |
| `transition`          | `transition`             | `TransitionName`                 | `"pop"`    |             |
| `disabled`            | `disabled` (reflected)   | `boolean`                        |            |             |
| `target`              | —                        |                                  |            |             |
| `dropdown`            | —                        |                                  |            |             |

## Methods

| Method     | Description |
| ---------- | ----------- |
| `open()`   |             |
| `close()`  |             |
| `toggle()` |             |

## Events

| Name                    | Description |
| ----------------------- | ----------- |
| `nlc-open`, `nlc-close` |             |

## Slots

| Name      | Description                        |
| --------- | ---------------------------------- |
| `target`  | The element that opens the popover |
| (default) | Dropdown content                   |

## CSS parts

| Name                | Description |
| ------------------- | ----------- |
| `dropdown`, `arrow` |             |

## CSS custom properties

| Name                                                                     | Description                                                                                                |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `--nlc-popover-bg`, `--nlc-popover-border-color`, `--nlc-popover-radius` | Background defaults to the theme `popover` color (text: `popoverForeground`), for every floating dropdown. |
| `--nlc-popover-padding`, `--nlc-popover-shadow`                          |                                                                                                            |

## Example

Adapted from `src/components/popover/popover.demo.html`, texts in English (run `npm run dev`, then `?only=popover`):

```html
<nlc-group>
  <nlc-popover with-arrow trap-focus>
    <nlc-button slot="target">Popover (click)</nlc-button>
    <nlc-stack gap="xs" style="width: 220px">
      <nlc-text size="sm">Subscribe to the newsletter</nlc-text>
      <nlc-text-input placeholder="you@example.com" size="sm"></nlc-text-input>
      <nlc-button size="sm">Send</nlc-button>
    </nlc-stack>
  </nlc-popover>
  <nlc-popover trigger="hover" placement="top" with-arrow open-delay="200">
    <nlc-anchor slot="target" href="#popover">@nlc (hover card)</nlc-anchor>
    <nlc-group style="width: 240px" gap="sm" nowrap>
      <nlc-avatar name="Nice Web" auto-color></nlc-avatar>
      <nlc-stack gap="0">
        <nlc-text fw="bold" size="sm">Nice Web Components</nlc-text>
        <nlc-text size="xs" c="dimmed"
          >Lightweight web components for Lit + Sass</nlc-text
        >
      </nlc-stack>
    </nlc-group>
  </nlc-popover>
  <nlc-popover placement="right-start" width="target">
    <nlc-button slot="target" variant="default">Target width</nlc-button>
    <nlc-text size="sm">Same width as the button.</nlc-text>
  </nlc-popover>
</nlc-group>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
