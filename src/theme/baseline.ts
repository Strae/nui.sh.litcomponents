const css =
  "*,*::before,*::after{box-sizing:border-box}" +
  "html{-webkit-text-size-adjust:100%;text-size-adjust:100%}" +
  "body{margin:0;font-family:var(--nlc-font-family);font-size:var(--nlc-font-size-md);" +
  "line-height:var(--nlc-font-line-height);color:var(--nlc-color-text);" +
  "letter-spacing:var(--nlc-font-letter-spacing,normal);" +
  "background:var(--nlc-color-bg);-webkit-font-smoothing:antialiased}" +
  "img,svg,video,canvas{display:block;max-width:100%}" +
  "input,button,textarea,select{font:inherit}" +
  "@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:0.01ms!important;transition-duration:0.01ms!important;scroll-behavior:auto!important}}";

let sheet: CSSStyleSheet | undefined;

/** Opt-in global reset (CSS baseline): box-sizing, body font/colors from the theme, media defaults. */
export function applyBaseline(target: Document | ShadowRoot = document) {
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
  }
  if (!target.adoptedStyleSheets.includes(sheet))
    target.adoptedStyleSheets = [...target.adoptedStyleSheets, sheet];
}
