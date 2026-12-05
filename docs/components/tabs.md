# `<nlc-tabs>`

Last updated: 2026-12-05

The list scrolls sideways when the tabs do not fit: an arrow button (`part="scroll-start"` / `part="scroll-end"`, labels `tabsScrollStart` / `tabsScrollEnd`) appears over the edge that has more tabs behind it and scrolls the list by most of its width; the edge also fades out.

```js
import "nui.sh.litcomponents/tabs";
```

Registers `<nlc-tabs>`, `<nlc-tab>`, `<nlc-tab-panel>`.

Tabs (WAI-ARIA tabs pattern): ←/→ (↑/↓ when vertical), Home/End; automatic activation
by default, `activation="manual"` to activate with Enter/Space.

Attributes: `value`, `variant` (`default|outline|pills`), `color`, `orientation`
(`horizontal|vertical`), `placement` (`left|right`, vertical only), `grow`,
`justify` (`start|center|end`), `activation` (`auto|manual`), `keep-mounted`
(inactive panels stay in the DOM, hidden). A horizontal list wider than the component
scrolls sideways (no scrollbar): the edge with more tabs behind it fades out, and the
selected tab is scrolled into view (smoothly, instantly with reduced motion). The host
carries `data-more-start` / `data-more-end` while there are tabs hidden at that edge.

## Properties

| Property      | Attribute                 | Type                                | Default        | Description |
| ------------- | ------------------------- | ----------------------------------- | -------------- | ----------- |
| `value`       | `value` (reflected)       | `string`                            | `""`           |             |
| `variant`     | `variant` (reflected)     | `"default" \| "outline" \| "pills"` | `"default"`    |             |
| `orientation` | `orientation` (reflected) | `"horizontal" \| "vertical"`        | `"horizontal"` |             |
| `activation`  | `activation`              | `"auto" \| "manual"`                | `"auto"`       |             |

## Events

| Name     | Description         |
| -------- | ------------------- |
| `change` | `detail: { value }` |

## Slots

| Name      | Description              |
| --------- | ------------------------ |
| `list`    | `nlc-tab` elements       |
| (default) | `nlc-tab-panel` elements |

## CSS parts

| Name             | Description |
| ---------------- | ----------- |
| `list`, `panels` |             |

## CSS custom properties

| Name                                                         | Description |
| ------------------------------------------------------------ | ----------- |
| `--nlc-tabs-gap`, `--nlc-tabs-panel-padding`, `--nlc-accent` |             |

## `<nlc-tab>`

A tab of `nlc-tabs` (put it in the `list` slot).

Attributes: `value`, `disabled`.

### Properties

| Property   | Attribute              | Type      | Default | Description |
| ---------- | ---------------------- | --------- | ------- | ----------- |
| `value`    | `value` (reflected)    | `string`  | `""`    |             |
| `disabled` | `disabled` (reflected) | `boolean` | `false` |             |

### Slots

| Name                            | Description   |
| ------------------------------- | ------------- |
| (default)                       | Label         |
| `left-section`, `right-section` | Icons, badges |

## `<nlc-tab-panel>`

A panel of `nlc-tabs`, shown when its `value` is the active one.

### Properties

| Property | Attribute           | Type     | Default | Description |
| -------- | ------------------- | -------- | ------- | ----------- |
| `value`  | `value` (reflected) | `string` | `""`    |             |

### Slots

| Name      | Description   |
| --------- | ------------- |
| (default) | Panel content |

## Example

Adapted from `src/components/tabs/tabs.demo.html`, texts in English (run `npm run dev`, then `?only=tabs`):

```html
<nlc-tabs value="gallery">
  <nlc-tab slot="list" value="gallery">Gallery</nlc-tab>
  <nlc-tab slot="list" value="messages"
    >Messages
    <nlc-badge slot="right-section" size="xs" circle>3</nlc-badge></nlc-tab
  >
  <nlc-tab slot="list" value="settings">Settings</nlc-tab>
  <nlc-tab slot="list" value="off" disabled>Disabled</nlc-tab>
  <nlc-tab-panel value="gallery">Gallery content</nlc-tab-panel>
  <nlc-tab-panel value="messages">Messages content</nlc-tab-panel>
  <nlc-tab-panel value="settings">Settings content</nlc-tab-panel>
</nlc-tabs>
<nlc-tabs variant="pills" color="success" grow>
  <nlc-tab slot="list" value="a">Pills A</nlc-tab>
  <nlc-tab slot="list" value="b">Pills B</nlc-tab>
  <nlc-tab-panel value="a">Panel A</nlc-tab-panel>
  <nlc-tab-panel value="b">Panel B</nlc-tab-panel>
</nlc-tabs>
<nlc-tabs variant="outline">
  <nlc-tab slot="list" value="a">Outline A</nlc-tab>
  <nlc-tab slot="list" value="b">Outline B</nlc-tab>
  <nlc-tab-panel value="a">Outline panel A</nlc-tab-panel>
  <nlc-tab-panel value="b">Outline panel B</nlc-tab-panel>
</nlc-tabs>
<nlc-tabs orientation="vertical">
  <nlc-tab slot="list" value="a">Vertical A</nlc-tab>
  <nlc-tab slot="list" value="b">Vertical B</nlc-tab>
  <nlc-tab-panel value="a" style="padding: 0 16px"
    >Vertical panel A</nlc-tab-panel
  >
  <nlc-tab-panel value="b" style="padding: 0 16px"
    >Vertical panel B</nlc-tab-panel
  >
</nlc-tabs>
<nlc-tabs value="t1" style="max-width: 320px">
  <nlc-tab slot="list" value="t1">Shipping</nlc-tab>
  <nlc-tab slot="list" value="t2">Payment</nlc-tab>
  <nlc-tab slot="list" value="t3">Approval</nlc-tab>
  <nlc-tab slot="list" value="t4">Tax</nlc-tab>
  <nlc-tab slot="list" value="t5">Notes</nlc-tab>
  <nlc-tab slot="list" value="t6">Attachments</nlc-tab>
  <nlc-tab slot="list" value="t7">History</nlc-tab>
  <nlc-tab-panel value="t1"
    >Narrower than its tabs: the list scrolls and fades at the
    edge.</nlc-tab-panel
  >
  <nlc-tab-panel value="t7">History content</nlc-tab-panel>
</nlc-tabs>
```

## Network and data

The component makes no network calls: data comes from attributes, properties, slots or child elements, and changes are reported with events.
