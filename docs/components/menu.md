# `<nlc-menu>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/menu";
```

Registers `<nlc-menu>`, `<nlc-menu-divider>`, `<nlc-menu-item>`, `<nlc-menu-label>`, `<nlc-menubar>`.

Dropdown menu (ARIA menu pattern). Opens from its `target`; ↑/↓/Home/End move between
items, typing jumps to an item, Esc/Tab close. Inherits every `nlc-popover` attribute.

Extra attributes: `close-on-item-click` (default true).

Extends `nlcPopover`: it also has every property of [`<nlc-popover>`](popover.md).

## Properties

| Property              | Attribute                | Type                             | Default          | Description |
| --------------------- | ------------------------ | -------------------------------- | ---------------- | ----------- |
| `closeOnItemClick`    | `close-on-item-click`    | `boolean`                        | `true`           |             |
| `items`               | —                        |                                  |                  |             |
| `placement`           | `placement`              | `Placement`                      | `"bottom-start"` |             |
| `opened`              | `opened` (reflected)     | `boolean`                        | `false`          |             |
| `offset`              | `offset`                 | `number`                         | `8`              |             |
| `trigger`             | `trigger`                | `"click" \| "hover" \| "manual"` | `"click"`        |             |
| `openDelay`           | `open-delay`             | `number`                         | `0`              |             |
| `closeDelay`          | `close-delay`            | `number`                         | `150`            |             |
| `withArrow`           | `with-arrow`             | `boolean`                        |                  |             |
| `width`               | `width`                  | `"target" \| undefined`          |                  |             |
| `trapFocus`           | `trap-focus`             | `boolean`                        |                  |             |
| `closeOnEscape`       | `close-on-escape`        | `boolean`                        |                  |             |
| `closeOnClickOutside` | `close-on-click-outside` | `boolean`                        |                  |             |
| `transition`          | `transition`             | `TransitionName`                 | `"pop"`          |             |
| `disabled`            | `disabled` (reflected)   | `boolean`                        |                  |             |
| `target`              | —                        |                                  |                  |             |
| `dropdown`            | —                        |                                  |                  |             |

## Methods

| Method             | Description                     |
| ------------------ | ------------------------------- |
| `focusItem(which)` | Focus the first (or last) item. |
| `open()`           |                                 |
| `close()`          |                                 |
| `toggle()`         |                                 |

## Events

| Name             | Description               |
| ---------------- | ------------------------- |
| `nlc-item-click` | `detail: { item, value }` |

## Slots

| Name      | Description                                           |
| --------- | ----------------------------------------------------- |
| `target`  | The menu button                                       |
| (default) | `nlc-menu-item`, `nlc-menu-label`, `nlc-menu-divider` |

## CSS custom properties

| Name                   | Description |
| ---------------------- | ----------- |
| `--nlc-menu-min-width` |             |

## `<nlc-menu-divider>`

Separator between menu groups.

### Properties

| Property | Attribute | Type     | Default       | Description |
| -------- | --------- | -------- | ------------- | ----------- |
| `role`   | —         | `string` | `"separator"` |             |

## `<nlc-menu-item>`

Menu item. Activate with click, Enter or Space (fires a normal `click`).

Attributes: `value`, `color` (e.g. `danger`), `disabled`, `keep-open`
(do not close the menu when activated).

### Properties

| Property   | Attribute              | Type      | Default      | Description |
| ---------- | ---------------------- | --------- | ------------ | ----------- |
| `value`    | `value`                | `string`  | `""`         |             |
| `disabled` | `disabled` (reflected) | `boolean` |              |             |
| `keepOpen` | `keep-open`            | `boolean` |              |             |
| `role`     | —                      | `string`  | `"menuitem"` |             |
| `tabIndex` | —                      | `number`  | `-1`         |             |

### Slots

| Name            | Description      |
| --------------- | ---------------- |
| (default)       | Label            |
| `left-section`  | Icon             |
| `right-section` | Shortcut / badge |

## `<nlc-menu-label>`

Non-interactive section label inside a menu. @slot - Text

## `<nlc-menubar>`

Horizontal bar of menus (application menubar). ←/→ move between menu buttons; when a
menu is open, they open the adjacent one. Hovering another menu while one is open
switches to it.

### Properties

| Property | Attribute | Type     | Default     | Description |
| -------- | --------- | -------- | ----------- | ----------- |
| `role`   | —         | `string` | `"menubar"` |             |

### Slots

| Name      | Description         |
| --------- | ------------------- |
| (default) | `nlc-menu` elements |

## Example

Adapted from `src/components/menu/menu.demo.html`, texts in English (run `npm run dev`, then `?only=menu`):

```html
<nlc-group>
  <nlc-menu id="demo-menu">
    <nlc-button slot="target" variant="default">Open menu ▾</nlc-button>
    <nlc-menu-label>Application</nlc-menu-label>
    <nlc-menu-item value="settings"
      >Settings<span slot="right-section">⌘,</span></nlc-menu-item
    >
    <nlc-menu-item value="messages">Messages</nlc-menu-item>
    <nlc-menu-item value="disabled" disabled>Disabled</nlc-menu-item>
    <nlc-menu-divider></nlc-menu-divider>
    <nlc-menu-label>Danger zone</nlc-menu-label>
    <nlc-menu-item value="delete" color="danger">Delete account</nlc-menu-item>
  </nlc-menu>
  <nlc-text id="menu-out" size="sm" c="dimmed">No selection</nlc-text>
</nlc-group>
<nlc-paper with-border p="xs">
  <nlc-menubar>
    <nlc-menu>
      <nlc-button slot="target" variant="subtle" size="sm">File</nlc-button>
      <nlc-menu-item>New</nlc-menu-item>
      <nlc-menu-item>Open…</nlc-menu-item>
      <nlc-menu-item>Save</nlc-menu-item>
    </nlc-menu>
    <nlc-menu>
      <nlc-button slot="target" variant="subtle" size="sm">Edit</nlc-button>
      <nlc-menu-item>Undo</nlc-menu-item>
      <nlc-menu-item>Redo</nlc-menu-item>
    </nlc-menu>
    <nlc-menu>
      <nlc-button slot="target" variant="subtle" size="sm">View</nlc-button>
      <nlc-menu-item>Zoom +</nlc-menu-item>
      <nlc-menu-item>Zoom −</nlc-menu-item>
    </nlc-menu>
  </nlc-menubar>
</nlc-paper>
<script>
  document
    .getElementById("demo-menu")
    .addEventListener("nlc-item-click", (e) => {
      document.getElementById("menu-out").textContent =
        "Selezionato: " + e.detail.value;
    });
</script>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
