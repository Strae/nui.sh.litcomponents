# `<nlc-overlay>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/overlay";
```

Registers `<nlc-overlay>`, `<nlc-loading-overlay>`.

Covers its positioned parent (or the viewport with `fixed`) with a translucent layer.

Attributes: `fixed`, `center` (center the content), `variant` (`dark|light`). No blur: since 1.0.0 only the modal backdrop blurs.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

## Slots

| Name      | Description                   |
| --------- | ----------------------------- |
| (default) | Content on top of the overlay |

## CSS custom properties

| Name                                        | Description |
| ------------------------------------------- | ----------- |
| `--nlc-overlay-bg`, `--nlc-overlay-z-index` |             |

## `<nlc-loading-overlay>`

Overlay with a loader, shown while `visible`. Place it in a `position: relative` parent.

Attributes: `visible`, `variant` (default `light`), `loader-type`, `color`.

### Properties

| Property     | Attribute             | Type                         | Default   | Description |
| ------------ | --------------------- | ---------------------------- | --------- | ----------- |
| `visible`    | `visible` (reflected) | `boolean`                    |           |             |
| `variant`    | `variant`             | `"light" \| "dark"`          | `"light"` |             |
| `loaderType` | `loader-type`         | `"oval" \| "bars" \| "dots"` | `"oval"`  |             |
| `color`      | `color`               | `string \| undefined`        |           |             |

### Events

| Name                 | Description |
| -------------------- | ----------- |
| `nlc-transition-end` |             |

### Slots

| Name      | Description   |
| --------- | ------------- |
| (default) | Custom loader |

## Example

Adapted from `src/components/overlay/overlay.demo.html`, texts in English (run `npm run dev`, then `?only=overlay`):

```html
<nlc-button id="lo-toggle" variant="light" size="sm"
  >Toggle loading overlay</nlc-button
>
<nlc-paper with-border p="md" style="position: relative; max-width: 420px">
  <nlc-loading-overlay id="lo" visible blur></nlc-loading-overlay>
  <nlc-stack gap="sm">
    <nlc-text-input label="Name"></nlc-text-input>
    <nlc-text-input label="Email"></nlc-text-input>
    <nlc-button>Save</nlc-button>
  </nlc-stack>
</nlc-paper>
<script>
  document.getElementById("lo-toggle").addEventListener("click", () => {
    const lo = document.getElementById("lo");
    lo.visible = !lo.visible;
  });
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
