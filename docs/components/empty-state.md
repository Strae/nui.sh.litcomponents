# `<nlc-empty-state>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/empty-state";
```

Placeholder for empty lists, search results without matches, first-run screens.

Attributes: `heading`, `description`, `align` (`center|start`).

## Properties

| Property      | Attribute     | Type     | Default | Description |
| ------------- | ------------- | -------- | ------- | ----------- |
| `heading`     | `heading`     | `string` |         |             |
| `description` | `description` | `string` |         |             |

## Slots

| Name                   | Description                         |
| ---------------------- | ----------------------------------- |
| `icon`                 | Illustration / icon                 |
| `title`, `description` | Override `heading` / `description`  |
| `actions`              | Buttons                             |
| (default)              | Extra content under the description |

## CSS parts

| Name                                              | Description |
| ------------------------------------------------- | ----------- |
| `root`, `icon`, `title`, `description`, `actions` |             |

## CSS custom properties

| Name                        | Description |
| --------------------------- | ----------- |
| `--nlc-empty-state-padding` |             |

## Example

Adapted from `src/components/empty-state/empty-state.demo.html`, texts in English (run `npm run dev`, then `?only=empty-state`):

```html
<nlc-paper with-border>
  <nlc-empty-state
    heading="No projects"
    description="Create your first project to start organizing your work."
  >
    <nlc-theme-icon slot="icon" size="xl" variant="light" radius="full"
      ><svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M3 7h18M3 12h18M3 17h10" /></svg
    ></nlc-theme-icon>
    <nlc-button slot="actions">New project</nlc-button>
    <nlc-button slot="actions" variant="default">Import</nlc-button>
  </nlc-empty-state>
</nlc-paper>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
