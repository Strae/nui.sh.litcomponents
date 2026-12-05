# nlc-file-preview

Last updated: 2026-12-05

`nlc-file-preview` renders an already-authorized `Blob` using a small allowlist of passive browser formats. It never
fetches a URL. The caller must retrieve the bytes through its approved client and set
`status="available"` only after the service has confirmed access and file state.

Set `spreadsheetAssetsUrl` to opt into [spreadsheet](spreadsheet.md) rendering
for the detected XLSX, CSV and TSV MIME types. The same file state and size
checks apply. Without prepared assets enabled, CSV and TSV use the native
text renderer. The original file remains available to download.

The `file-preview.demo.html` file is a gallery fixture, not a standalone `file://` page. To view it, start the
SharedLitComponents playground with `npm run dev` from that package and select `file-preview`; the fixture displays
this instruction when opened directly so the unregistered custom element is not mistaken for an empty demo.

When a file is `available` with scan result `skipped`, the component displays that security state beside the preview.

After retrieving a file through the application's authenticated HTTP client, pass the returned `Blob`, the server's
detected MIME and size, and the server's status as properties. Do not put a service URL on the component.

| Property          | Attribute           | Type                  | Default                    | Description                                                        |
| ----------------- | ------------------- | --------------------- | -------------------------- | ------------------------------------------------------------------ |
| `file`            | —                   | `Blob \| null`        | `null`                     | Bytes fetched by the caller; never a URL.                          |
| `name`            | `name`              | `string`              | `""`                       | Display and download filename.                                     |
| `contentType`     | `content-type`      | `string`              | `application/octet-stream` | Detected MIME type from the file service.                          |
| `size`            | `size`              | `number`              | `0`                        | Server-reported size; a mismatch with the Blob disables rendering. |
| `status`          | `status`            | `NlcFileStatus`       | `pending_scan`             | Only `available` content is rendered or offered for download.      |
| `mode`            | `mode`              | `preview \| download` | `preview`                  | `download` skips rendering.                                        |
| `maxPreviewBytes` | `max-preview-bytes` | `number`              | 26214400                   | Refuse in-browser parsing above this byte limit.                   |

PNG, JPEG, GIF, WebP, AVIF, PDF, plain text, CSV, TSV, JSON, XML, Markdown, and common audio/video types use native
browser elements. HTML, SVG, archives and unknown types are never embedded; an accessible download link is offered.
Text is rendered as text in a `<pre>`, not parsed as markup. Generated object URLs are revoked when the Blob changes
or the component disconnects. `pending_scan`, `rejected`, `infected` and `scan_failed` show no bytes.

Slots: none. Parts: `root`, `content`, `fallback`, `download`. CSS property:
`--nlc-file-preview-max-height` (default `70vh`). User-facing default strings can be translated with `setStrings()`:
`filePreviewUnsupported`, `filePreviewTooLarge`, `filePreviewDownload`, `filePreviewUnavailable`,
`fileStatusPendingScan`, `fileStatusRejected`, `fileStatusInfected`, `fileStatusScanFailed`, and `filePreviewLabel`.

```html
<nlc-file-preview
  name="notes.txt"
  content-type="text/plain"
  status="available"
></nlc-file-preview>
<script type="module">
  const element = document.querySelector("nlc-file-preview");
  element.file = new Blob(["Plain text only"], { type: "text/plain" });
  element.size = element.file.size;
</script>
```
