import { css, html } from "lit";
import { nlcElement, define } from "../../core/nlc-element";

// Light-DOM rich content (CMS/markdown output) can't be reached from a shadow root,
// so the styles are adopted once by the document, scoped with :where() (zero specificity).
const S = ":where(nlc-typography)";
const global =
  `${S}{display:block;line-height:var(--nlc-font-line-height)}` +
  `${S} :where(h1,h2,h3,h4,h5,h6){margin:1.5em 0 .5em;font-weight:var(--nlc-heading-weight);line-height:var(--nlc-heading-line-height)}` +
  [1, 2, 3, 4, 5, 6]
    .map((i) => `${S} :where(h${i}){font-size:var(--nlc-heading-h${i})}`)
    .join("") +
  `${S} :where(p,ul,ol,blockquote,pre,table,figure){margin:0 0 1em}` +
  `${S} :where(:first-child){margin-top:0}` +
  `${S} :where(ul,ol){padding-inline-start:1.5em}` +
  `${S} :where(a){color:var(--nlc-color-primary)}` +
  `${S} :where(code,kbd,pre){font-family:var(--nlc-font-family-mono);font-size:.9em}` +
  `${S} :where(:not(pre)>code){padding:.1em .35em;border-radius:var(--nlc-radius-sm);background:var(--nlc-color-surface)}` +
  `${S} :where(pre){padding:var(--nlc-space-md);overflow:auto;border-radius:var(--nlc-radius-md);background:var(--nlc-color-surface)}` +
  `${S} :where(blockquote){margin-inline:0;padding:var(--nlc-space-sm) var(--nlc-space-md);border-inline-start:4px solid var(--nlc-color-primary);background:var(--nlc-color-primary-light)}` +
  `${S} :where(hr){border:0;border-top:1px solid var(--nlc-color-border);margin:1.5em 0}` +
  `${S} :where(img){max-width:100%;height:auto}` +
  `${S} :where(table){width:100%;border-collapse:collapse}` +
  `${S} :where(th,td){padding:var(--nlc-space-xs) var(--nlc-space-sm);border-bottom:1px solid var(--nlc-color-border);text-align:start}`;

let sheet: CSSStyleSheet | undefined;

/**
 * Styles plain HTML content (headings, paragraphs, lists, code, tables...) placed inside it.
 * Useful for content coming from a CMS or markdown.
 *
 * @slot - Rich HTML content
 */
export class nlcTypography extends nlcElement {
  static override styles = css`
    :host {
      display: block;
    }
  `;

  override connectedCallback() {
    super.connectedCallback();
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(global);
    }
    const root = this.getRootNode() as Document | ShadowRoot;
    if (!root.adoptedStyleSheets.includes(sheet))
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  }

  override render() {
    return html`<slot></slot>`;
  }
}

define("nlc-typography", nlcTypography);
declare global {
  interface HTMLElementTagNameMap {
    "nlc-typography": nlcTypography;
  }
}
