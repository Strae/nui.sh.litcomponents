import { shellCanvas } from "./color";
import { defaultPreset } from "./presets";
import type {
  Scheme,
  SchemeColors,
  SchemeTokenKey,
  ThemeConfig,
  ThemePreset,
} from "./types";

export const ATTR = "data-nlc-scheme";

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Deep merge of plain objects; arrays and scalars in `over` replace, `undefined` keeps `base`. */
function merge<T>(base: T, over: unknown): T {
  if (!isObj(base) || !isObj(over)) return (over ?? base) as T;
  const out: Record<string, unknown> = { ...base };
  for (const k of Object.keys(over)) out[k] = merge(out[k], over[k]);
  return out as T;
}

/**
 * Flattens `{ radius: { md: '8px' } }` into `--nlc-radius-md: 8px;` declarations.
 * Arrays are numbered from 1: `{ chart: ['red'] }` gives `--nlc-chart-1: red;`.
 */
function toVars(obj: object, prefix: string): string {
  let css = "";
  for (const [k, v] of Object.entries(obj) as [string, unknown][]) {
    const name = `${prefix}-${kebab(k)}`;
    if (isObj(v)) css += toVars(v, name);
    else if (Array.isArray(v))
      v.forEach((x, i) => {
        if (x != null) css += `${name}-${i + 1}:${x};`;
      });
    else if (v != null) css += `${name}:${v};`;
  }
  return css;
}

/** `:host` needs the functional form to be combined with an attribute. */
const withAttr = (sel: string, attr: string) =>
  sel === ":host" ? `:host(${attr})` : `${sel}${attr}`;

export interface ThemeOptions {
  /**
   * Where the variables are declared. Default `:root` (whole page).
   * Use a class (e.g. `.admin`) to theme only a subtree, or `:host` for a shadow root.
   */
  selector?: string;
  /** Element that receives `data-nlc-scheme` when calling `setScheme` (default `<html>`). */
  root?: HTMLElement;
  /** If set, the chosen scheme is persisted in `localStorage` under this key and restored. */
  storageKey?: string;
}

const GOOGLE_FONT_LINK_ID = "nlc-google-font";

const SINGLE_WEIGHT_GOOGLE_FONTS = new Set(["Pangolin", "Xanh Mono"]);

/** Google Fonts CSS URL for the first family of each stack; none for generic families. */
function googleFontUrl(...familyStacks: Array<string | undefined>) {
  const families = [
    ...new Set(
      familyStacks
        .filter((stack): stack is string => !!stack)
        .map((stack) => stack.split(",", 1)[0]!.trim().replace(/["']/g, ""))
        .filter(
          (family) =>
            family &&
            !/^(system-ui|sans-serif|serif|monospace|cursive|fantasy|ui-)/i.test(
              family,
            ),
        ),
    ),
  ];
  if (!families.length) return undefined;
  const params = new URLSearchParams();
  for (const family of families) {
    const styles = SINGLE_WEIGHT_GOOGLE_FONTS.has(family)
      ? family
      : `${family}:wght@400;500;600;700`;
    params.append("family", styles);
  }
  params.set("display", "swap");
  return `https://fonts.googleapis.com/css2?${params}`;
}

/**
 * Adds Google Fonts stylesheets to the owning document's `<head>`.
 * The global theme can replace its stylesheet. Scoped themes share a
 * stylesheet per URL so one column cannot unload another column's font.
 */
function loadGoogleFont(
  target: Document | ShadowRoot,
  ...familyStacks: Array<string | undefined>
) {
  const doc = target instanceof Document ? target : target.ownerDocument;
  const href = googleFontUrl(...familyStacks);
  if (!href || !doc.head) return;

  if (
    !doc.head.querySelector(
      'link[rel="preconnect"][href="https://fonts.googleapis.com"]',
    )
  ) {
    const preconnect = doc.createElement("link");
    preconnect.rel = "preconnect";
    preconnect.href = "https://fonts.googleapis.com";
    doc.head.append(preconnect);
  }
  if (
    !doc.head.querySelector(
      'link[rel="preconnect"][href="https://fonts.gstatic.com"]',
    )
  ) {
    const preconnect = doc.createElement("link");
    preconnect.rel = "preconnect";
    preconnect.href = "https://fonts.gstatic.com";
    preconnect.crossOrigin = "anonymous";
    doc.head.append(preconnect);
  }

  if (target instanceof ShadowRoot) {
    const existing = [
      ...doc.head.querySelectorAll<HTMLLinkElement>(
        "link[data-nlc-scoped-font]",
      ),
    ].some((stylesheet) => stylesheet.href === href);
    if (existing) return;
    const stylesheet = doc.createElement("link");
    stylesheet.setAttribute("data-nlc-scoped-font", "");
    stylesheet.rel = "stylesheet";
    stylesheet.href = href;
    doc.head.append(stylesheet);
    return;
  }

  let stylesheet = doc.getElementById(
    GOOGLE_FONT_LINK_ID,
  ) as HTMLLinkElement | null;
  if (!stylesheet) {
    stylesheet = doc.createElement("link");
    stylesheet.id = GOOGLE_FONT_LINK_ID;
    stylesheet.rel = "stylesheet";
    doc.head.append(stylesheet);
  }
  if (stylesheet.href !== href) stylesheet.href = href;
}

/**
 * Scrollbar rules for the whole document, from the theme tokens (see the `scrollbar` mixin in `styles/_mixins.scss`,
 * which does the same inside components). Standard properties; `::-webkit-scrollbar` only where they are unsupported.
 */
const scrollbarCss = (s: string) => {
  const thumb =
    "var(--nlc-scrollbar-thumb,color-mix(in srgb,var(--nlc-color-text) 30%,transparent))";
  const hover =
    "var(--nlc-scrollbar-thumb-hover,color-mix(in srgb,var(--nlc-color-text) 50%,transparent))";
  const track = "var(--nlc-scrollbar-track,transparent)";
  const size = "var(--nlc-scrollbar-width,8px)";
  const all = `${s},${s} *`;
  return (
    `${all}{scrollbar-width:var(--nlc-scrollbar-size,thin);scrollbar-color:${thumb} ${track};}` +
    `@supports not (scrollbar-color:auto){` +
    `${s}::-webkit-scrollbar,${s} *::-webkit-scrollbar{width:${size};height:${size};background:${track};}` +
    `${s}::-webkit-scrollbar-thumb,${s} *::-webkit-scrollbar-thumb{background:${thumb};border-radius:var(--nlc-scrollbar-radius,999px);}` +
    `${s}::-webkit-scrollbar-thumb:hover,${s} *::-webkit-scrollbar-thumb:hover{background:${hover};}` +
    `${s}::-webkit-scrollbar-corner,${s} *::-webkit-scrollbar-corner{background:transparent;}` +
    `}`
  );
};

export interface Theme {
  readonly preset: ThemePreset;
  readonly css: string;
  /** Injects the theme's CSS variables into a document or shadow root (default: `document`). */
  apply(target?: Document | ShadowRoot): this;
  /** Removes the theme from a document or shadow root. */
  remove(target?: Document | ShadowRoot): this;
  /** Forces `light`/`dark`, or `auto` to follow the OS preference. */
  setScheme(scheme: Scheme): this;
  /** Current forced scheme, or `auto`. */
  getScheme(): Scheme;
  /** Scheme actually displayed, resolving `auto` through the OS preference. */
  getResolvedScheme(): "light" | "dark";
  /** Switches between light and dark. */
  toggleScheme(): this;
  /** Returns a new theme with further overrides. */
  extend(config: ThemeConfig, options?: ThemeOptions): Theme;
}

let applied = false;
/** True once any theme was applied; `nlcElement` uses it to apply the default lazily. */
export const hasAppliedTheme = () => applied;

/**
 * Variables derived from the accent tokens, so every color gets hover/light variants for
 * free, plus the shadcn names that are aliases of nlc tokens.
 */
function derived(): string {
  let css =
    "--nlc-color-destructive:var(--nlc-color-danger);" +
    "--nlc-color-destructive-foreground:var(--nlc-color-on-danger);" +
    "--nlc-color-ring:var(--nlc-color-focus-ring);" +
    "--nlc-font-family-monospace:var(--nlc-font-family-mono);";
  for (const c of [
    "primary",
    "neutral",
    "success",
    "warning",
    "danger",
    "info",
  ]) {
    const v = `var(--nlc-color-${c})`;
    css +=
      `--nlc-color-${c}-hover:color-mix(in srgb,${v} 88%,black);` +
      `--nlc-color-${c}-light:color-mix(in srgb,${v} 12%,transparent);` +
      `--nlc-color-${c}-light-hover:color-mix(in srgb,${v} 20%,transparent);`;
  }
  return css;
}

/** `var(--nlc-color-x)` → the scheme's own `x` value (one level), so derived tokens can read semantic aliases. */
function own(
  colors: SchemeColors,
  value: string | undefined,
): string | undefined {
  const ref = /^var\(--nlc-color-([\w-]+)\)$/.exec(value?.trim() ?? "");
  if (!ref) return value;
  const key = ref[1]!.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  return (colors as unknown as Record<string, string | undefined>)[key];
}

/**
 * The scheme tokens with their own names (`SchemeTokenKey`), the preset's value or the derived default: the shell
 * canvas from `card`/`bg` (computed here, CSS can't fall back from relative colors in a custom property), the grouped
 * table tints, bars and stripe as `color-mix()` of the scheme colors (declared with them, so they resolve locally).
 */
function schemeTokens(colors: SchemeColors): string {
  const c = (name: string) => `var(--nlc-color-${name})`;
  const mix = (a: string, pct: number, b: string) =>
    `color-mix(in oklab,${a} ${pct}%,${b})`;
  const canvas =
    colors.shellCanvas ??
    shellCanvas(own(colors, colors.card), own(colors, colors.bg)) ??
    mix(c("card"), 70, c("text"));
  const bg = colors.tableGroupBg ?? [
    mix(c("border"), 20, c("card")),
    mix(c("border"), 40, c("card")),
    mix(c("border"), 60, c("card")),
  ];
  const bar = colors.tableGroupBar ?? [
    mix(c("text"), 35, c("border")),
    mix(c("text"), 18, c("border")),
    c("border"),
  ];
  const stripe =
    colors.tableGroupStripe ?? `color-mix(in srgb,${c("text")} 3%,transparent)`;
  return (
    `--nlc-shell-canvas:${canvas};` +
    bg.map((v, i) => `--nlc-table-group-bg-${i + 1}:${v};`).join("") +
    bar.map((v, i) => `--nlc-table-group-bar-${i + 1}:${v};`).join("") +
    `--nlc-table-group-stripe:${stripe};`
  );
}

const SCHEME_TOKENS: SchemeTokenKey[] = [
  "shellCanvas",
  "tableGroupBg",
  "tableGroupBar",
  "tableGroupStripe",
];

/** A scheme's declarations: `--nlc-color-*` for the colors, then the scheme tokens with their own names. */
function schemeVars(colors: SchemeColors): string {
  const rest: Record<string, unknown> = { ...colors };
  for (const k of SCHEME_TOKENS) delete rest[k];
  return toVars(rest, "--nlc-color") + schemeTokens(colors);
}

/**
 * Text scales by category (for a page theme on `:root`): the type tokens are captured on the root and redefined on
 * `body` multiplied by `--nlc-text-scale-headings` (`--nlc-heading-h1…h6`), `--nlc-text-scale-body` (`--nlc-font-size-md`,
 * `lg`, `xl`) and `--nlc-text-scale-secondary` (`xs`, `sm`), all 1 by default. Everything in the page (shadow roots
 * and the top layer included) inherits the scaled tokens; the size of the whole page stays the root font size.
 */
const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
const HEADINGS = [1, 2, 3, 4, 5, 6] as const;
const scaleOf = (size: string) =>
  size === "xs" || size === "sm"
    ? "--nlc-text-scale-secondary"
    : "--nlc-text-scale-body";
export const TEXT_SCALES_CSS =
  ":root{" +
  SIZES.map((z) => `--nlc-base-font-size-${z}:var(--nlc-font-size-${z});`).join(
    "",
  ) +
  HEADINGS.map(
    (h) => `--nlc-base-heading-h${h}:var(--nlc-heading-h${h});`,
  ).join("") +
  "}body{" +
  SIZES.map(
    (z) =>
      `--nlc-font-size-${z}:calc(var(--nlc-base-font-size-${z}) * var(${scaleOf(z)},1));`,
  ).join("") +
  HEADINGS.map(
    (h) =>
      `--nlc-heading-h${h}:calc(var(--nlc-base-heading-h${h}) * var(--nlc-text-scale-headings,1));`,
  ).join("") +
  "}";

/**
 * Builds a theme from the default preset deep-merged with `config` and compiles it once
 * into a constructable stylesheet: shared tokens and light colors on `selector`, dark
 * colors for the OS preference unless `data-nlc-scheme="light"`, and forced schemes on
 * the root or any subtree carrying the attribute. A scheme stored under `storageKey` is
 * restored immediately. Nothing is injected until `apply()`.
 */
export function createTheme(
  config: ThemeConfig = {},
  options: ThemeOptions = {},
): Theme {
  const preset = merge(defaultPreset, config);
  const { selector: s = ":root", storageKey } = options;
  const root = options.root ?? document.documentElement;
  const { colors, css: extraCss, fontSource, ...shared } = preset;
  const light = schemeVars(colors.light) + "color-scheme:light;";
  const dark = schemeVars(colors.dark) + "color-scheme:dark;";
  const nested = (v: string) => `${s} [${ATTR}=${v}]`;
  const css =
    `${s}{${toVars(shared, "--nlc")}${light}}` +
    `@media (prefers-color-scheme:dark){${withAttr(s, `:not([${ATTR}=light])`)}{${dark}}}` +
    `${withAttr(s, `[${ATTR}=dark]`)},${nested("dark")}{${dark}}` +
    `${nested("light")}{${light}}` +
    // Derived vars must be declared wherever base colors change, so they resolve locally.
    `${s},[${ATTR}]{${derived()}}` +
    scrollbarCss(s) +
    (s === ":root" ? TEXT_SCALES_CSS : "") +
    // Optional extra rules shipped with a preset (e.g. ::part() styling).
    (typeof extraCss === "string" ? extraCss : "");

  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);

  const read = () => {
    try {
      return storageKey ? localStorage.getItem(storageKey) : null;
    } catch {
      return null;
    }
  };

  const theme: Theme = {
    preset,
    css,
    apply(target: Document | ShadowRoot = document) {
      if (!target.adoptedStyleSheets.includes(sheet))
        target.adoptedStyleSheets = [...target.adoptedStyleSheets, sheet];
      if (fontSource === "google")
        loadGoogleFont(
          target,
          preset.font.family,
          preset.font.familyMono,
          preset.font.familyCondensed,
        );
      applied = true;
      return this;
    },
    remove(target: Document | ShadowRoot = document) {
      target.adoptedStyleSheets = target.adoptedStyleSheets.filter(
        (x) => x !== sheet,
      );
      return this;
    },
    setScheme(scheme) {
      if (scheme === "auto") root.removeAttribute(ATTR);
      else root.setAttribute(ATTR, scheme);
      try {
        if (storageKey) localStorage.setItem(storageKey, scheme);
      } catch {
        /* storage unavailable: scheme still applies for this page */
      }
      return this;
    },
    getScheme: () => (root.getAttribute(ATTR) as Scheme | null) ?? "auto",
    getResolvedScheme() {
      const s = theme.getScheme();
      if (s !== "auto") return s;
      return matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    },
    toggleScheme() {
      return this.setScheme(
        this.getResolvedScheme() === "dark" ? "light" : "dark",
      );
    },
    extend: (c, o) =>
      createTheme(merge(preset, c) as ThemeConfig, { ...options, ...o }),
  };

  const stored = read();
  if (stored === "light" || stored === "dark") root.setAttribute(ATTR, stored);
  return theme;
}

/**
 * Inline script for `<head>`, to set the stored scheme before first paint (avoids a flash).
 * Usage: `<script>${colorSchemeScript("my-app-scheme")}</script>`.
 */
export const colorSchemeScript = (storageKey: string) =>
  `try{var s=localStorage.getItem(${JSON.stringify(storageKey)});` +
  `if(s==="light"||s==="dark")document.documentElement.setAttribute("${ATTR}",s)}catch(e){}`;
