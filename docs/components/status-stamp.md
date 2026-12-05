# Status Stamp

Last updated: 2026-12-05

`<nlc-status-stamp>` shows a document or workflow state as a straight rubber stamp in the selected status color. Its double frame has an uneven ink texture. The text and optional icon remain crisp on Material and Paper surfaces.

The first stamp in a document loads Courier Prime Bold from Google Fonts independently of the selected theme. The stamp falls back to Courier New or the system monospace font while Courier Prime is unavailable.

```html
<nlc-status-stamp label="Approved" color="success"></nlc-status-stamp>
<nlc-status-stamp label="Approved" color="success" size="sm"></nlc-status-stamp>
<nlc-status-stamp label="Approved" color="success" size="xs"></nlc-status-stamp>
```

Properties: `label` (or default slot), `color` (`primary|neutral|success|warning|danger|info`, default `neutral`), and `size` (`xs|sm|md`, default `md`). The optional `icon` slot accepts a decorative status icon. Parts: `stamp`, `label`.
