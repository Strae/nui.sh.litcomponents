import { html, nothing, unsafeCSS } from "lit";
import { nlcElement, base, define } from "../../core/nlc-element";
import { str } from "../../core/strings";
import styles from "./file-preview.scss?inline";

export type NlcFileStatus =
  "pending_scan" | "available" | "rejected" | "infected" | "scan_failed";
export type NlcFilePreviewMode = "preview" | "download";
export type NlcFileScanResult =
  "skipped" | "pending" | "clean" | "infected" | "error";

const IMAGE_TYPES = new Set([
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const TEXT_TYPES = new Set([
  "text/plain",
  "text/csv",
  "text/tab-separated-values",
  "text/markdown",
  "text/xml",
  "application/json",
  "application/xml",
]);
const SHEET_TYPES: Record<string, string> = {
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "text/csv": "csv",
  "text/tab-separated-values": "tsv",
};
const AUDIO_TYPES = new Set([
  "audio/aac",
  "audio/flac",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/webm",
]);
const VIDEO_TYPES = new Set(["video/mp4", "video/ogg", "video/webm"]);
const DEFAULT_MAX_PREVIEW_BYTES = 25 * 1024 * 1024;

/**
 * Safe, lazy file preview for a Blob already fetched through the application's authenticated HTTP client.
 * The component never fetches a URL or trusts a file name/extension to choose a renderer.
 *
 * Properties: `file` (Blob), `name`, detected `contentType`, `size`, `status`, `scanResult`, `mode`, `maxPreviewBytes`.
 * Only the allowlisted passive image, text, PDF, audio and video types are previewed. HTML and SVG are download-only.
 *
 * @csspart root / content / fallback / download
 * @cssprop --nlc-file-preview-max-height
 */
export class nlcFilePreview extends nlcElement {
  static override styles = [base, unsafeCSS(styles)];
  static override properties = {
    file: { attribute: false },
    name: {},
    contentType: { attribute: "content-type" },
    size: { type: Number },
    status: {},
    scanResult: {},
    mode: {},
    spreadsheetAssetsUrl: { attribute: "spreadsheet-assets-url" },
    spreadsheetLocale: { attribute: "spreadsheet-locale" },
    _sheetExtension: { state: true },
    maxPreviewBytes: { attribute: "max-preview-bytes", type: Number },
    _objectUrl: { state: true },
    _text: { state: true },
    _textReady: { state: true },
    _message: { state: true },
  };

  declare file: Blob | null;
  declare name: string;
  declare contentType: string;
  declare size: number;
  declare status: NlcFileStatus;
  declare scanResult: NlcFileScanResult | undefined;
  declare mode: NlcFilePreviewMode;
  declare maxPreviewBytes: number;
  /** Enables spreadsheet rendering when a prepared same-origin OpenCalc distribution is available. */
  declare spreadsheetAssetsUrl: string;
  declare spreadsheetLocale: string;
  declare private _sheetExtension: string;
  declare _objectUrl: string;
  declare _text: string;
  declare _textReady: boolean;
  declare _message: string;

  #generation = 0;

  constructor() {
    super();
    this.file = null;
    this.name = "";
    this.contentType = "application/octet-stream";
    this.size = 0;
    this.status = "pending_scan";
    this.scanResult = undefined;
    this.mode = "preview";
    this.spreadsheetAssetsUrl = "";
    this.spreadsheetLocale = "";
    this._sheetExtension = "";
    this.maxPreviewBytes = DEFAULT_MAX_PREVIEW_BYTES;
    this._objectUrl = "";
    this._text = "";
    this._textReady = false;
    this._message = "";
  }

  override disconnectedCallback() {
    this.#generation++;
    this.#revokeUrl();
    super.disconnectedCallback();
  }

  override connectedCallback() {
    super.connectedCallback();
    void this.#prepare();
  }

  protected override updated(changed: Map<PropertyKey, unknown>) {
    if (
      changed.has("file") ||
      changed.has("contentType") ||
      changed.has("status") ||
      changed.has("mode") ||
      changed.has("size") ||
      changed.has("spreadsheetAssetsUrl") ||
      changed.has("maxPreviewBytes")
    ) {
      void this.#prepare();
    }
  }

  async #prepare() {
    const generation = ++this.#generation;
    this.#revokeUrl();
    this._sheetExtension = "";
    this._text = "";
    this._textReady = false;
    this._message = "";

    if (this.status !== "available" || !this.file) {
      if (this.status === "available" && !this.file)
        this._message = str("filePreviewUnsupported");
      return;
    }

    const mime = this.contentType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
    const actualSize = this.file.size;
    if (this.size !== actualSize) {
      this._message = str("filePreviewUnsupported");
      return;
    }
    this._objectUrl = URL.createObjectURL(this.file);
    if (this.mode === "download") return;
    if (actualSize > Math.max(0, this.maxPreviewBytes)) {
      this._message = str("filePreviewTooLarge");
      return;
    }

    if (this.spreadsheetAssetsUrl && Object.hasOwn(SHEET_TYPES, mime)) {
      try {
        await import("../spreadsheet/spreadsheet");
        if (generation === this.#generation)
          this._sheetExtension = SHEET_TYPES[mime]!;
      } catch {
        if (generation === this.#generation)
          this._message = str("spreadsheetError");
      }
      return;
    }

    if (TEXT_TYPES.has(mime)) {
      try {
        const text = await this.file.text();
        if (generation !== this.#generation) return;
        this._text = text;
        this._textReady = true;
      } catch {
        if (generation === this.#generation)
          this._message = str("filePreviewUnsupported");
      }
      return;
    }

    if (
      !IMAGE_TYPES.has(mime) &&
      mime !== "application/pdf" &&
      !AUDIO_TYPES.has(mime) &&
      !VIDEO_TYPES.has(mime)
    ) {
      this._message = str("filePreviewUnsupported");
      return;
    }
  }

  #revokeUrl() {
    if (this._objectUrl) URL.revokeObjectURL(this._objectUrl);
    this._objectUrl = "";
  }

  #downloadLink() {
    if (this.status !== "available" || !this.file || !this._objectUrl)
      return nothing;
    return html`<a
      part="download"
      href=${this._objectUrl}
      download=${this.name || "download"}
      >${str("filePreviewDownload")}</a
    >`;
  }

  #renderer() {
    if (this.status !== "available") {
      const statusKey = {
        pending_scan: "fileStatusPendingScan",
        rejected: "fileStatusRejected",
        infected: "fileStatusInfected",
        scan_failed: "fileStatusScanFailed",
      } as const;
      return html`<p part="fallback" role="status">
        ${str(statusKey[this.status] ?? "filePreviewUnavailable")}
      </p>`;
    }
    if (!this.file)
      return html`<p part="fallback" role="status">${str("loading")}</p>`;
    if (this.mode === "download") return nothing;

    const mime = this.contentType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
    if (this._sheetExtension && this._objectUrl)
      return html`<nlc-spreadsheet
        part="content"
        .src=${this.file}
        .name=${`${this.name.replace(/\.[^.]+$/, "") || "spreadsheet"}.${this._sheetExtension}`}
        .assetsUrl=${this.spreadsheetAssetsUrl}
        .locale=${this.spreadsheetLocale}
        access="view"
      ></nlc-spreadsheet>`;
    if (this._textReady)
      return html`<pre
        part="content"
        tabindex="0"
      ><code>${this._text}</code></pre>`;
    if (TEXT_TYPES.has(mime) && this._message === "")
      return html`<p part="fallback" role="status">${str("loading")}</p>`;
    if (IMAGE_TYPES.has(mime) && this._objectUrl)
      return html`<img
        part="content"
        src=${this._objectUrl}
        alt=${this.name}
      />`;
    if (mime === "application/pdf" && this._objectUrl)
      return html`<iframe
        part="content"
        src=${this._objectUrl}
        title=${this.name}
        sandbox="allow-scripts"
        referrerpolicy="no-referrer"
      ></iframe>`;
    if (AUDIO_TYPES.has(mime) && this._objectUrl)
      return html`<audio
        part="content"
        controls
        preload="metadata"
        src=${this._objectUrl}
      ></audio>`;
    if (VIDEO_TYPES.has(mime) && this._objectUrl)
      return html`<video
        part="content"
        controls
        preload="metadata"
        src=${this._objectUrl}
      ></video>`;
    if (this._message)
      return html`<p part="fallback" role="status">${this._message}</p>`;
    return html`<p part="fallback" role="status">${str("loading")}</p>`;
  }

  override render() {
    return html`<section
      part="root"
      aria-label=${this.name || str("filePreviewLabel")}
    >
      ${
        this.status === "available" && this.scanResult === "skipped"
          ? html`<p part="fallback" role="status">
              ${str("filePreviewScanSkipped")}
            </p>`
          : nothing
      }
      ${this.#renderer()} ${this.#downloadLink()}
    </section>`;
  }
}

define("nlc-file-preview", nlcFilePreview);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-file-preview": nlcFilePreview;
  }
}
