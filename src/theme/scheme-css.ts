import { ATTR } from "./create-theme";

type Vars = Record<string, string>;

const decl = (vars: Vars) =>
  Object.entries(vars)
    .map(([k, v]) => `${k}:${v};`)
    .join("");

/**
 * Document-wide CSS declaring custom properties that differ between light and dark,
 * with the same scheme rules as `createTheme` (OS preference, `data-nlc-scheme` on
 * `<html>` or on a subtree). For preset values the `SchemeColors` tokens don't cover,
 * e.g. per-scheme shadows. Meant for a preset's `css`.
 */
export const schemeCss = (light: Vars, dark: Vars) =>
  `:root{${decl(light)}}` +
  `@media (prefers-color-scheme:dark){:root:not([${ATTR}=light]){${decl(dark)}}}` +
  `[${ATTR}=dark]{${decl(dark)}}[${ATTR}=light]{${decl(light)}}`;
