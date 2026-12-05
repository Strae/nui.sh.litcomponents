# `<nlc-nav-link>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/nav-link";
```

Navigation link for sidebars. Nested `nlc-nav-link` children make it a collapsible
group: without `href` the parent becomes a toggle button; with `href` the parent stays a link
and a separate chevron button (part `toggle`, accessible name from `str("navToggle")`) opens and
closes the children.

Attributes: `href`, `target`, `label`, `description`, `active` (sets
`aria-current="page"`), `opened` (groups), `disabled`, `variant` (`light|filled|subtle`),
`color`.

## Properties

| Property      | Attribute              | Type                  | Default | Description |
| ------------- | ---------------------- | --------------------- | ------- | ----------- |
| `href`        | `href`                 | `string \| undefined` |         |             |
| `target`      | `target`               | `string \| undefined` |         |             |
| `label`       | `label`                | `string`              |         |             |
| `description` | `description`          | `string`              |         |             |
| `active`      | `active` (reflected)   | `boolean`             |         |             |
| `opened`      | `opened` (reflected)   | `boolean`             |         |             |
| `disabled`    | `disabled` (reflected) | `boolean`             |         |             |

## Events

| Name         | Description                               |
| ------------ | ----------------------------------------- |
| `nlc-toggle` | Group opened/closed, `detail: { opened }` |

## Slots

| Name                            | Description                    |
| ------------------------------- | ------------------------------ |
| (default)                       | Nested `nlc-nav-link` elements |
| `label`, `description`          | Override the attributes        |
| `left-section`, `right-section` | Icons, badges                  |

## CSS parts

| Name                                                  | Description |
| ----------------------------------------------------- | ----------- |
| `link`, `label`, `description`, `chevron`, `children` |             |

## CSS custom properties

| Name                                                                                                                                       | Description                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `--nlc-nav-link-indent`, `--nlc-nav-link-radius`, `--nlc-accent`                                                                           |                                                                                                                                                 |
| `--nlc-nav-link-color`, `--nlc-nav-link-hover-bg`, `--nlc-nav-link-hover-color`, `--nlc-nav-link-active-bg`, `--nlc-nav-link-active-color` | Text color, hover and active colors (default: text, surface, the accent's light and full color). A shadcn-like sidebar sets the sidebar accent. |
| `--nlc-nav-link-active-bar`                                                                                                                | Width of the bar on the start edge of the active entry (default `3px`; `0` hides it).                                                           |
| `--nlc-density-scale`                                                                                                                      | Factor of the padding (default 1).                                                                                                              |

## Example

Adapted from `src/components/nav-link/nav-link.demo.html`, texts in English (run `npm run dev`, then `?only=nav-link`):

```html
<nlc-paper with-border p="xs" style="max-width: 280px">
  <nlc-nav-link href="#nav-link" label="Dashboard" active>
    <span slot="left-section">🏠</span>
  </nlc-nav-link>
  <nlc-nav-link href="#nav-link" label="Orders" description="12 to ship">
    <span slot="left-section">📦</span>
    <nlc-badge slot="right-section" size="xs" circle color="danger"
      >12</nlc-badge
    >
  </nlc-nav-link>
  <nlc-nav-link label="Settings" opened>
    <span slot="left-section">⚙️</span>
    <nlc-nav-link href="#nav-link" label="Profile"></nlc-nav-link>
    <nlc-nav-link
      href="#nav-link"
      label="Security"
      active
      variant="filled"
    ></nlc-nav-link>
    <nlc-nav-link href="#nav-link" label="Billing" disabled></nlc-nav-link>
  </nlc-nav-link>
</nlc-paper>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
