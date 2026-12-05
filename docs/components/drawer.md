# `<nlc-drawer>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/drawer";
```

Side panel. Same API as `nlc-modal` (it extends it), sliding from an edge.

Extra attributes: `position` (`left|right|top|bottom`, default `right`),
`size` (`xs..xl`, width for left/right, height for top/bottom; or `--nlc-drawer-size`).

Extends `nlcModal`: it also has every property of [`<nlc-modal>`](modal.md).

## Properties

| Property              | Attribute                | Type                                     | Default   | Description                                                                        |
| --------------------- | ------------------------ | ---------------------------------------- | --------- | ---------------------------------------------------------------------------------- |
| `position`            | `position` (reflected)   | `"left" \| "right" \| "top" \| "bottom"` | `"right"` |                                                                                    |
| `opened`              | `opened` (reflected)     | `boolean`                                | `false`   |                                                                                    |
| `heading`             | `heading`                | `string`                                 | `""`      |                                                                                    |
| `withCloseButton`     | `with-close-button`      | `boolean`                                |           |                                                                                    |
| `closeLabel`          | `close-label`            | `string`                                 | `"Close"` | English default, translatable with `setStrings()`; set `close-label` to change it. |
| `closeOnEscape`       | `close-on-escape`        | `boolean`                                |           |                                                                                    |
| `closeOnClickOutside` | `close-on-click-outside` | `boolean`                                |           |                                                                                    |
| `lockScroll`          | `lock-scroll`            | `boolean`                                |           |                                                                                    |
| `transition`          | `transition`             | `TransitionName`                         | `"pop"`   |                                                                                    |
| `dialog`              | —                        |                                          |           |                                                                                    |

## Methods

| Method    | Description |
| --------- | ----------- |
| `open()`  |             |
| `close()` |             |

## Slots

| Name                                                       | Description       |
| ---------------------------------------------------------- | ----------------- |
| (default)                                                  | Body              |
| `title`, `footer`, `icon`, `badge`, `meta`, `footer-start` | As in `nlc-modal` |

## CSS parts

| Name                                                                                       | Description |
| ------------------------------------------------------------------------------------------ | ----------- |
| `dialog`, `header`, `icon`, `heading`, `title`, `badge`, `meta`, `close`, `body`, `footer` |             |
| `footer-start`, `actions`                                                                  |             |

## CSS custom properties

| Name                | Description |
| ------------------- | ----------- |
| `--nlc-drawer-size` |             |

## Example

Adapted from `src/components/drawer/drawer.demo.html`, texts in English (run `npm run dev`, then `?only=drawer`):

```html
<nlc-group>
  <nlc-button data-drawer="right">Right</nlc-button>
  <nlc-button data-drawer="left" variant="light">Left</nlc-button>
  <nlc-button data-drawer="bottom" variant="light">Bottom</nlc-button>
</nlc-group>
<nlc-drawer id="drawer" heading="Filters" size="sm">
  <nlc-stack>
    <nlc-checkbox label="Available"></nlc-checkbox>
    <nlc-checkbox label="On sale"></nlc-checkbox>
    <nlc-slider range value="20,80" aria-label="Price"></nlc-slider>
  </nlc-stack>
  <nlc-button slot="footer" block id="drawer-apply">Apply</nlc-button>
</nlc-drawer>
<script>
  const drawer = document.getElementById("drawer");
  document.querySelectorAll("[data-drawer]").forEach((b) =>
    b.addEventListener("click", () => {
      drawer.position = b.dataset.drawer;
      drawer.open();
    }),
  );
  document
    .getElementById("drawer-apply")
    .addEventListener("click", () => drawer.close());
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
