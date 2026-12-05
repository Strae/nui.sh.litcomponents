# Form Tabs

Last updated: 2026-12-05

`<nlc-form-tabs>` composes independently configured panels. The host supplies the tab definitions and panel contents; tab selection emits `change` with the selected value and optional `groupLabel`, so a page-edits coordinator can keep each tab in its own group.

```ts
tabs.tabs = [
  { value: "shipping", label: "Shipping", groupLabel: "Shipping address" },
  { value: "payment", label: "Payment", groupLabel: "Payment details" },
];
```

```html
<nlc-form-tabs value="shipping">
  <div slot="panel-0">Shipping form</div>
  <div slot="panel-1">Payment widget</div>
</nlc-form-tabs>
```

Properties: `tabs` (`NlcFormTab[]`, property only), `value`, `variant` (`default|outline|pills`), and `activation` (`auto|manual`). Each tab has `value`, `label`, optional `disabled`, `badge`, `groupLabel`, `reloadable` and `icon` (before the label: `person`, `payments`, `note`, `cloud`, `attach`, `shipping`, `wallet`, `list`, `tasks`, `timeline`). Panels use `panel-0`, `panel-1`, in the order of enabled tab definitions. Emits `change` with `{ value, groupLabel }`. A `reloadable` tab shows, while selected, a reload icon inside the tab (part `reload`, its own focusable button with the label "Reload <tab>" / "Ricarica <tab>", string `formTabsReload`): a click, Enter or Space emits `reload` with `{ value }` and never reaches the tab list, so the selection and the focus do not move.
