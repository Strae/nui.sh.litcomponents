# `<nlc-app-bar>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/app-bar";
```

Top application bar / toolbar: a horizontal flex row with theme surface.
Use it in the `header` slot of `nlc-app-shell`, or standalone.

Regions, in order: `start` (burger, logo), `breadcrumb` (title or breadcrumbs, takes
the free space), `tabs` (header tabs, full height), the default slot, then pushed to the
end `search`, `actions` (icon buttons cluster) and `avatar` (user menu). Empty regions
take no space; content in the default slot alone keeps working as a plain flex row.
Below `md` the `search` and `tabs` regions are hidden unless `mobile-regions` lists them
(e.g. `mobile-regions="search"`).

Attributes: `position` (`static|sticky|fixed`), `variant` (`default|filled|
transparent|blur`), `color` (filled), `shadow` (`xs..xl`), `mobile-regions`.

The attributes above are styling hooks read by CSS (attribute selectors): set them in HTML; they have no JavaScript property.

## Slots

| Name                                                         | Description                                                                   |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| (default)                                                    | Toolbar content (logo, title, actions). Use a `flex: 1` spacer to push items. |
| `start`, `breadcrumb`, `tabs`, `search`, `actions`, `avatar` | Toolbar regions                                                               |

## CSS parts

| Name                                                         | Description     |
| ------------------------------------------------------------ | --------------- |
| `toolbar`                                                    |                 |
| `start`, `breadcrumb`, `tabs`, `search`, `actions`, `avatar` | Region wrappers |

## CSS custom properties

| Name                                                                          | Description |
| ----------------------------------------------------------------------------- | ----------- |
| `--nlc-app-bar-height`, `--nlc-app-bar-min-height (56px)`, `--nlc-app-bar-bg` |             |
| `--nlc-app-bar-padding`, `--nlc-app-bar-gap`                                  |             |

## Example

Adapted from `src/components/app-bar/app-bar.demo.html`, texts in English (run `npm run dev`, then `?only=app-bar`):

```html
<nlc-app-bar>
  <nlc-icon-button preset="burger" label="Menu"></nlc-icon-button>
  <nlc-title order="5">Default</nlc-title>
  <span style="flex: 1"></span>
  <nlc-button size="sm" variant="light">Sign in</nlc-button>
</nlc-app-bar>
<nlc-app-bar variant="filled" shadow="sm">
  <nlc-title order="5" c="inherit">Filled</nlc-title>
  <span style="flex: 1"></span>
  <nlc-icon-button
    label="Search"
    variant="transparent"
    style="--nlc-accent: currentColor"
    >🔍</nlc-icon-button
  >
</nlc-app-bar>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.

### Regions

```html
<nlc-app-bar shadow="xs">
  <nlc-icon-button slot="start" preset="burger" label="Menu"></nlc-icon-button>
  <nlc-breadcrumbs slot="breadcrumb">
    <a href="#">Sales</a><a href="#">Invoices</a><span>INV-2026-001</span>
  </nlc-breadcrumbs>
  <nlc-text-input
    slot="search"
    size="sm"
    placeholder="Search…"
    aria-label="Search"
  ></nlc-text-input>
  <nlc-icon-button
    slot="actions"
    label="Notifications"
    variant="subtle"
    color="neutral"
    >🔔</nlc-icon-button
  >
  <nlc-avatar slot="avatar" name="Jane Doe" auto-color size="sm"></nlc-avatar>
</nlc-app-bar>
```
