import { schemeCss } from "./scheme-css";
import type { SchemeColors, SizeScale, ThemeConfig } from "./types";

/** shadcn variables by name, without the leading `--` (e.g. `{ background: "oklch(1 0 0)" }`). */
export type TweakcnVars = Record<string, string>;

/** The JSON form of a theme: tweakcn's registry item `cssVars`, or the item itself. */
export interface TweakcnJson {
  /** Variables shared by both schemes (fonts, radius...). */
  theme?: TweakcnVars;
  light?: TweakcnVars;
  dark?: TweakcnVars;
}

type Colors = Partial<SchemeColors>;

/** nlc color key ← shadcn variable (several nlc keys may read the same variable). */
const COLOR_MAP: [keyof SchemeColors, string][] = [
  ["bg", "background"],
  ["text", "foreground"],
  ["card", "card"],
  ["cardForeground", "card-foreground"],
  ["popover", "popover"],
  ["popoverForeground", "popover-foreground"],
  ["muted", "muted"],
  ["surface", "muted"],
  ["mutedForeground", "muted-foreground"],
  ["textMuted", "muted-foreground"],
  ["neutral", "muted-foreground"],
  ["onNeutral", "background"],
  ["primary", "primary"],
  ["onPrimary", "primary-foreground"],
  ["secondary", "secondary"],
  ["secondaryForeground", "secondary-foreground"],
  ["accent", "accent"],
  ["accentForeground", "accent-foreground"],
  ["danger", "destructive"],
  ["onDanger", "destructive-foreground"],
  // Not in shadcn, but some tweakcn themes add them.
  ["success", "success"],
  ["onSuccess", "success-foreground"],
  ["warning", "warning"],
  ["onWarning", "warning-foreground"],
  ["info", "info"],
  ["onInfo", "info-foreground"],
  ["border", "border"],
  ["input", "input"],
  ["focusRing", "ring"],
  ["sidebarBackground", "sidebar"],
  ["sidebarForeground", "sidebar-foreground"],
  ["sidebarPrimary", "sidebar-primary"],
  ["sidebarPrimaryForeground", "sidebar-primary-foreground"],
  ["sidebarAccent", "sidebar-accent"],
  ["sidebarAccentForeground", "sidebar-accent-foreground"],
  ["sidebarBorder", "sidebar-border"],
  ["sidebarRing", "sidebar-ring"],
];

const SHADOWS: (keyof SizeScale)[] = ["xs", "sm", "md", "lg", "xl"];

/** shadcn v3 stores colors as bare HSL channels (`240 10% 4%`): wrap them in `hsl()`. */
const HSL_CHANNELS = /^-?[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%(\s*\/\s*[\d.]+%?)?$/;

/** Splits CSS into top-level `selector { body }` blocks (comments already removed). */
function rules(css: string): { sel: string; body: string }[] {
  const out: { sel: string; body: string }[] = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) break;
    let depth = 1;
    let j = open + 1;
    for (; j < css.length && depth; j++)
      if (css[j] === "{") depth++;
      else if (css[j] === "}") depth--;
    // Statements before the block (`@import url(...);`) are dropped: a non-generic
    // `--font-sans` is loaded through `fontSource: "google"` instead.
    const sel = css.slice(i, open).split(";").pop()!.trim();
    out.push({ sel, body: css.slice(open + 1, j - 1) });
    i = j;
  }
  return out;
}

/** Custom-property declarations of a rule body, keyed without `--`; other declarations are ignored. */
function decls(body: string): TweakcnVars {
  const vars: TweakcnVars = {};
  for (const d of body.split(";")) {
    const colon = d.indexOf(":");
    const name = d.slice(0, colon).trim();
    if (colon > 0 && name.startsWith("--"))
      vars[name.slice(2)] = d.slice(colon + 1).trim();
  }
  return vars;
}

/** `.dark` class selectors or attribute selectors ending in `dark` (e.g. `[data-theme="dark"]`). */
const isDark = (sel: string) => /\.dark\b|dark["'\]]/.test(sel);
const isRoot = (sel: string) =>
  sel.split(",").some((s) => /^(:root|html|:host)$/.test(s.trim()));

type Source = Required<TweakcnJson> & { css: string };

/** Reads the light/dark variable blocks and keeps any other rule as extra CSS. */
function parse(css: string, into: Source, dark = false) {
  for (const { sel, body } of rules(css)) {
    if (sel.startsWith("@theme")) continue; // Tailwind v4 mapping, not values
    if (sel.startsWith("@layer")) parse(body, into, dark);
    else if (/^@media.*prefers-color-scheme:\s*dark/.test(sel))
      parse(body, into, true);
    else if (body.includes("@apply"))
      continue; // Tailwind directives, not CSS
    else if (dark || isDark(sel)) Object.assign(into.dark, decls(body));
    else if (isRoot(sel)) Object.assign(into.light, decls(body));
    else into.css += `${sel}{${body.trim()}}`;
  }
}

/**
 * Resolves `var(--x)` between shadcn variables and wraps bare HSL channels; anything else
 * passes through. Unknown references stay as written; nesting stops at depth 8 (cycles).
 */
function resolve(vars: TweakcnVars): TweakcnVars {
  const get = (name: string, depth = 0): string | undefined => {
    const v = vars[name];
    if (v === undefined) return undefined;
    if (HSL_CHANNELS.test(v)) return `hsl(${v})`;
    return depth > 8
      ? v
      : v.replace(
          /var\(--([\w-]+)\)/g,
          (m, ref: string) => get(ref, depth + 1) ?? m,
        );
  };
  return Object.fromEntries(Object.keys(vars).map((k) => [k, get(k)!]));
}

/** Maps resolved variables onto nlc scheme colors; `chart` only when all five chart colors exist. */
function colors(vars: TweakcnVars): Colors {
  const out: Record<string, unknown> = {};
  for (const [key, name] of COLOR_MAP)
    if (vars[name] !== undefined) out[key] = vars[name];
  out.sidebarBackground ??= vars["sidebar-background"];
  const chart = [1, 2, 3, 4, 5].map((n) => vars[`chart-${n}`]);
  if (chart.every(Boolean)) out.chart = chart;
  return out as Colors;
}

/** shadcn radius scale: sm = r-4, md = r-2, lg = r, xl = r+4 (xs = r-6), never negative. */
function radius(r: string) {
  const m = /^(\d*\.?\d+)(px|rem)$/.exec(r);
  const px = m ? Number(m[1]) * (m[2] === "rem" ? 16 : 1) : NaN;
  const at = (d: number) =>
    !Number.isNaN(px)
      ? `${Math.max(0, Math.round((px + d) * 100) / 100)}px`
      : d === 0
        ? r
        : `max(0px, calc(${r} ${d < 0 ? "-" : "+"} ${Math.abs(d)}px))`;
  return { xs: at(-6), sm: at(-4), md: at(-2), lg: at(0), xl: at(4) };
}

/** Maps shadcn's base spacing unit onto the shared component spacing scale. */
function spacing(value: string): SizeScale | undefined {
  const m = /^(\d*\.?\d+)(px|rem)$/.exec(value.trim());
  if (!m) return undefined;
  const unit = m[2]!;
  const base = Number(m[1]);
  const at = (factor: number) =>
    `${Number((base * factor).toPrecision(6))}${unit}`;
  return {
    xs: at(1),
    sm: at(2),
    md: at(4),
    lg: at(5),
    xl: at(8),
  };
}

const isGenericFont = (stack: string) =>
  /^(system-ui|sans-serif|serif|monospace|cursive|fantasy|ui-)/i.test(
    stack.split(",", 1)[0]!.trim().replace(/["']/g, ""),
  );

/** `--shadow-xs` … `--shadow-xl` present in the theme (other shadcn shadow sizes are ignored). */
function shadows(vars: TweakcnVars): Partial<SizeScale> | undefined {
  const s = Object.fromEntries(
    SHADOWS.filter((k) => vars[`shadow-${k}`]).map((k) => [
      k,
      vars[`shadow-${k}`],
    ]),
  );
  return Object.keys(s).length ? s : undefined;
}

const shadowVars = (s: Partial<SizeScale>) =>
  Object.fromEntries(
    Object.entries(s).map(([k, v]) => [`--nlc-shadow-${k}`, v!]),
  );

/**
 * `nlc-*` variables that are scheme tokens of `SchemeColors` (`shellCanvas`, `tableGroupBg`…): read into the colors of
 * their own scheme, so `createTheme` derives the ones a scheme leaves out instead of reusing the light value.
 */
const isSchemeToken = (k: string) =>
  /^nlc-(shell-canvas|table-group-(bg|bar)-[123]|table-group-stripe)$/.test(k);

/** The scheme tokens set by a scheme's own variables (`theme` + that scheme). */
function schemeTokens(vars: TweakcnVars): Colors {
  const out: Colors = {};
  if (vars["nlc-shell-canvas"]) out.shellCanvas = vars["nlc-shell-canvas"];
  const triple = (name: string) => {
    const v = [1, 2, 3].map((n) => vars[`nlc-table-group-${name}-${n}`]);
    return v.every(Boolean) ? (v as [string, string, string]) : undefined;
  };
  const bg = triple("bg");
  const bar = triple("bar");
  if (bg) out.tableGroupBg = bg;
  if (bar) out.tableGroupBar = bar;
  if (vars["nlc-table-group-stripe"])
    out.tableGroupStripe = vars["nlc-table-group-stripe"];
  return out;
}

/** Variables named `nlc-*` (not tweakcn keys nor scheme tokens), as `--nlc-*` declarations. */
const nlcVars = (vars: TweakcnVars) =>
  Object.fromEntries(
    Object.entries(vars)
      .filter(([k]) => k.startsWith("nlc-") && !isSchemeToken(k))
      .map(([k, v]) => [`--${k}`, v]),
  );

/**
 * Light and dark declarations of the `nlc-*` variables: a variable set only for light is `initial` in dark (the
 * component's own fallback applies there instead of the light value).
 */
function passThrough(src: Source) {
  const light = nlcVars(resolve({ ...src.theme, ...src.light }));
  const dark = nlcVars(resolve({ ...src.theme, ...src.dark }));
  for (const k of Object.keys(light)) dark[k] ??= "initial";
  return Object.keys(light).length + Object.keys(dark).length
    ? schemeCss(light, dark)
    : "";
}

/**
 * Converts a [tweakcn](https://tweakcn.com) / shadcn theme into an nlc `ThemeConfig`,
 * with no network access: paste the CSS block from tweakcn's "Code" panel (or pass its
 * JSON variables) and apply it with `createTheme(fromTweakcn(css)).apply()`.
 *
 * - `:root` → light colors, `.dark` → dark colors (a theme without `.dark` uses the same
 *   colors in both schemes); fonts, radius and shadows come from `:root`.
 * - Values pass through unchanged (`oklch()`, `hsl()`, `rgb()`, hex); `var(--x)` between
 *   shadcn variables is resolved; shadcn v3 HSL channels are wrapped in `hsl()`.
 * - shadcn has no success/warning/info: they keep the nlc defaults unless the theme
 *   defines `--success`, `--warning`, `--info` (and their `-foreground`).
 * - `@theme`, `@import` and Tailwind `@apply` rules are dropped; any other rule is kept
 *   in `css` (e.g. `::part()` tweaks), as are the dark shadows when they differ.
 * - Variables named `nlc-*` (not tweakcn keys) pass through as `--nlc-*` custom properties of
 *   their scheme, for component tokens the shadcn set has no name for (`nlc-dock-bg`,
 *   `nlc-table-header-bg`…); one set in `light` (or `theme`) only is `initial` in dark. The scheme tokens
 *   `nlc-shell-canvas`, `nlc-table-group-bg-1..3`, `nlc-table-group-bar-1..3` and `nlc-table-group-stripe` are read
 *   into `SchemeColors` (`shellCanvas`, `tableGroupBg`, `tableGroupBar`, `tableGroupStripe`) of their own scheme
 *   instead: one a scheme leaves out is derived by `createTheme` for that scheme.
 */
export function fromTweakcn(
  source: string | TweakcnJson | { cssVars: TweakcnJson },
): ThemeConfig {
  const src: Source = { theme: {}, light: {}, dark: {}, css: "" };
  if (typeof source === "string")
    parse(source.replace(/\/\*[\s\S]*?\*\//g, ""), src);
  else {
    const json = "cssVars" in source ? source.cssVars : source;
    const strip = (v: TweakcnVars = {}) =>
      Object.fromEntries(
        Object.entries(v).map(([k, x]) => [
          k.replace(/^--/, ""),
          String(x).trim(),
        ]),
      );
    Object.assign(src, {
      theme: strip(json.theme),
      light: strip(json.light),
      dark: strip(json.dark),
    });
  }
  const light = resolve({ ...src.theme, ...src.light });
  const hasDark = Object.keys(src.dark).length > 0;
  const dark = hasDark
    ? resolve({ ...src.theme, ...src.light, ...src.dark })
    : light;

  // Scheme tokens never pass from light to dark: a scheme that leaves them out gets them derived.
  const lightTokens = schemeTokens(light);
  const darkTokens = hasDark
    ? schemeTokens(resolve({ ...src.theme, ...src.dark }))
    : lightTokens;
  const config: ThemeConfig = {
    colors: {
      light: { ...colors(light), ...lightTokens },
      dark: { ...colors(dark), ...darkTokens },
    },
    input: {
      // `input-background` (not a tweakcn key): a theme may give fields their own fill, e.g. white fields on a cream page.
      bg: light["input-background"] ?? "var(--nlc-color-bg)",
      color: "var(--nlc-color-text)",
      borderColor: "var(--nlc-color-input)",
      focusColor: "var(--nlc-color-focus-ring)",
      radius: "var(--nlc-radius-md)",
      shadow: "var(--nlc-shadow-xs)",
      focusShadow:
        "0 0 0 3px color-mix(in srgb, var(--nlc-color-focus-ring) 50%, transparent)",
    },
  };
  if (light.radius) config.radius = radius(light.radius);
  if (light.spacing) config.space = spacing(light.spacing);
  const font: Record<string, string> = {};
  if (light["font-sans"]) font.family = light["font-sans"];
  if (light["font-serif"]) font.familySerif = light["font-serif"];
  if (light["font-mono"]) font.familyMono = light["font-mono"];
  // Not a tweakcn key: a theme may name a narrow face (`--nlc-font-family-condensed`).
  if (light["font-condensed"]) font.familyCondensed = light["font-condensed"];
  const letterSpacing = light["letter-spacing"] ?? light["tracking-normal"];
  if (letterSpacing) font.letterSpacing = letterSpacing;
  if (Object.keys(font).length) config.font = font;
  if (light["font-sans"] && !isGenericFont(light["font-sans"]))
    config.fontSource = "google";

  let css = "";
  const ls = shadows(light);
  const ds = shadows(dark);
  if (ls) config.shadow = ls;
  if (ls && ds && JSON.stringify(ls) !== JSON.stringify(ds))
    css += schemeCss(shadowVars(ls), shadowVars(ds));
  css += passThrough(src);
  css += src.css;
  if (css) config.css = css;
  return config;
}
