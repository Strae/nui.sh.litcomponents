# `<nlc-scroll-area>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/scroll-area";
```

Scrollable area with thin, themed native scrollbars (no JS scrollbar emulation).
Size it with `style="height: …"` or `max-height`.

Attributes: `type` (`auto|always|hover|never`), `scrollbars` (`x|y|xy`),
`offset-scrollbars` (reserve the gutter so content does not shift).

## Properties

| Property   | Attribute | Type | Default | Description                                          |
| ---------- | --------- | ---- | ------- | ---------------------------------------------------- |
| `viewport` | —         |      |         | The scrolling element, for `scrollTo()` and friends. |

## Events

| Name         | Description                   |
| ------------ | ----------------------------- |
| `nlc-scroll` | On scroll, `detail: { x, y }` |

## Slots

| Name      | Description        |
| --------- | ------------------ |
| (default) | Scrollable content |

## CSS parts

| Name       | Description           |
| ---------- | --------------------- |
| `viewport` | The scrolling element |

## CSS custom properties

| Name                      | Description |
| ------------------------- | ----------- |
| `--nlc-scroll-area-thumb` | Thumb color |

## Example

Adapted from `src/components/scroll-area/scroll-area.demo.html`, texts in English (run `npm run dev`, then `?only=scroll-area`):

```html
<nlc-scroll-area style="height: 120px" type="hover" offset-scrollbars>
  <nlc-text>
    Scroll: lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer
    posuere erat a ante venenatis dapibus posuere velit aliquet. Cras mattis
    consectetur purus sit amet fermentum. Donec ullamcorper nulla non metus
    auctor fringilla. Maecenas faucibus mollis interdum. Nullam quis risus eget
    urna mollis ornare vel eu leo. Vestibulum id ligula porta felis euismod
    semper. Aenean eu leo quam. Pellentesque ornare sem lacinia quam venenatis
    vestibulum. Etiam porta sem malesuada magna mollis euismod.
  </nlc-text>
</nlc-scroll-area>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
