# `<nlc-app-shell>`

Last updated: 2026-12-05

```js
import "nui.sh.litcomponents/app-shell";
```

Application layout: fixed header, side navbar, optional aside and footer.
Mobile first: below `navbar-breakpoint` the navbar is an off-canvas panel toggled by
`navbar-opened` (any element inside with `data-navbar-toggle`, e.g. a burger
`nlc-icon-button`, toggles it); from the breakpoint it is docked.

Attributes: `navbar-breakpoint` (`sm|md|lg|xl`, default `sm`), `navbar-opened`,
`navbar-collapsed` (hide the docked navbar on desktop), `aside-breakpoint`
(default `md`; the aside is hidden below it).

## Properties

| Property           | Attribute                       | Type                           | Default | Description |
| ------------------ | ------------------------------- | ------------------------------ | ------- | ----------- |
| `navbarBreakpoint` | `navbar-breakpoint` (reflected) | `"sm" \| "md" \| "lg" \| "xl"` | `"sm"`  |             |
| `navbarOpened`     | `navbar-opened` (reflected)     | `boolean`                      |         |             |
| `navbarCollapsed`  | `navbar-collapsed` (reflected)  | `boolean`                      |         |             |
| `asideBreakpoint`  | `aside-breakpoint` (reflected)  | `"sm" \| "md" \| "lg" \| "xl"` | `"md"`  |             |

## Methods

| Method                 | Description                                     |
| ---------------------- | ----------------------------------------------- |
| `toggleNavbar(force?)` | Opens/closes the mobile navbar (or toggles it). |

## Events

| Name                | Description          |
| ------------------- | -------------------- |
| `nlc-navbar-toggle` | `detail: { opened }` |

## Slots

| Name            | Description                                                                                   |
| --------------- | --------------------------------------------------------------------------------------------- |
| `header`        | Top bar (e.g. `nlc-app-bar`)                                                                  |
| `navbar`        | Side navigation                                                                               |
| `navbar-footer` | Bottom of the side navigation, always visible (user menu, theme or language pickers, version) |
| `aside`         | Right sidebar                                                                                 |
| (default)       | Main content                                                                                  |
| `footer`        | Footer (in flow, after main)                                                                  |

## CSS parts

| Name                                                                       | Description |
| -------------------------------------------------------------------------- | ----------- |
| `header`, `navbar`, `navbar-footer`, `backdrop`, `aside`, `main`, `footer` |             |

## CSS custom properties

| Name                                                                           | Description                                                                                                |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `--nlc-app-shell-header-height (60px)`, `--nlc-app-shell-navbar-width (260px)` |                                                                                                            |
| `--nlc-app-shell-aside-width (300px)`, `--nlc-app-shell-padding`               |                                                                                                            |
| `--nlc-app-shell-bg`, `--nlc-app-shell-navbar-bg`, `--nlc-app-shell-aside-bg`  | Navbar and aside default to the theme `sidebarBackground`, `sidebarForeground` and `sidebarBorder` colors. |

## Example

Adapted from `src/components/app-shell/app-shell.demo.html`, texts in English (run `npm run dev`, then `?only=app-shell`):

```html
<nlc-text size="sm" c="dimmed">
  Preview in an iframe (the app shell takes the whole window). Narrow the window
  below 576px to see the collapsible navbar with the burger.
</nlc-text>
<iframe
  title="Demo app shell"
  style="
    width: 100%;
    height: 420px;
    border: 1px solid var(--nlc-color-border);
    border-radius: 8px;
  "
  srcdoc='<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style></head><body>
<nlc-app-shell>
  <nlc-app-bar slot="header">
    <nlc-icon-button preset="burger" label="Menu" data-navbar-toggle class="burger"></nlc-icon-button>
    <nlc-title order="4">My app</nlc-title>
    <span style="flex:1"></span>
    <nlc-avatar name="John Smith" auto-color size="sm"></nlc-avatar>
  </nlc-app-bar>
  <div slot="navbar" style="padding:8px">
    <nlc-nav-link href="#" label="Dashboard" active></nlc-nav-link>
    <nlc-nav-link href="#" label="Projects"></nlc-nav-link>
    <nlc-nav-link href="#" label="Settings"></nlc-nav-link>
  </div>
  <nlc-title order="2">Main content</nlc-title>
  <nlc-text>Fixed header, side navbar docked from 576px up.</nlc-text>
</nlc-app-shell>
<style>@media (min-width:576px){.burger{display:none}}</style>
<script type="module" src="/playground/frame.ts"></script>
</body></html>'
></iframe>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.

### Navbar footer

```html
<nlc-app-shell>
  <div slot="navbar">…navigation…</div>
  <!-- Anchored at the bottom of the navbar, also when the navigation scrolls. -->
  <nlc-group slot="navbar-footer" gap="xs">
    <nlc-avatar name="Jane Doe" auto-color size="sm"></nlc-avatar>
    <nlc-text size="sm">Jane Doe</nlc-text>
  </nlc-group>
</nlc-app-shell>
```
