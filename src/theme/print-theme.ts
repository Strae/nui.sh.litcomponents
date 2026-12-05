import { tweakcnThemeCatalog } from "./tweakcn-presets";
import type { TweakcnVars } from "./from-tweakcn";

/**
 * The colours and fonts of a print template: the light scheme of a catalog theme with
 * a white background, dark text and no shadows.
 */
export interface PrintThemeVars {
  text: string;
  background: string;
  primary: string;
  primaryText: string;
  secondary: string;
  secondaryText: string;
  accent: string;
  muted: string;
  mutedText: string;
  border: string;
  fontSans: string;
  fontSerif: string;
  fontMono: string;
  radius: string;
}

/** Values used when a theme does not set one (or sets a reference that means nothing on paper). */
const FALLBACK: PrintThemeVars = {
  text: "#1f2328",
  background: "#ffffff",
  primary: "#1f4e79",
  primaryText: "#ffffff",
  secondary: "#e8eef5",
  secondaryText: "#1f2328",
  accent: "#c0392b",
  muted: "#f4f6f8",
  mutedText: "#5b6670",
  border: "#c9d1d9",
  fontSans: '"Inter", "Helvetica Neue", Arial, sans-serif',
  fontSerif: 'Georgia, "Times New Roman", serif',
  fontMono: '"DejaVu Sans Mono", monospace',
  radius: "1.5mm",
};

const pick = (
  vars: TweakcnVars | undefined,
  key: string,
): string | undefined => {
  const value = vars?.[key];
  return typeof value === "string" && value.trim() && !value.includes("var(")
    ? value.trim()
    : undefined;
};

/** Ids and names of the themes a print template can use (the catalog of the application). */
export function printThemeOptions(): Array<{ id: string; title: string }> {
  return Object.entries(tweakcnThemeCatalog).map(([id, entry]) => ({
    id,
    title: entry.title,
  }));
}

/**
 * The print variant of a catalog theme. Unknown ids give the neutral print theme. The page is always white: the
 * theme background is not used, its `card` (white or near white) is not needed on paper.
 */
export function printThemeVars(themeId: string): PrintThemeVars {
  const entry = (
    tweakcnThemeCatalog as Record<
      string,
      { cssVars: { theme?: TweakcnVars; light?: TweakcnVars } }
    >
  )[themeId];
  if (!entry) return { ...FALLBACK };
  const light = entry.cssVars.light;
  const shared = { ...entry.cssVars.theme, ...light };
  const v = (key: string, fallback: string) =>
    pick(light, key) ?? pick(shared, key) ?? fallback;
  return {
    text: v("foreground", FALLBACK.text),
    background: "#ffffff",
    primary: v("primary", FALLBACK.primary),
    primaryText: v("primary-foreground", FALLBACK.primaryText),
    secondary: v("secondary", FALLBACK.secondary),
    secondaryText: v("secondary-foreground", FALLBACK.secondaryText),
    accent: v("accent-foreground", FALLBACK.accent),
    muted: v("muted", FALLBACK.muted),
    mutedText: v("muted-foreground", FALLBACK.mutedText),
    border: v("border", FALLBACK.border),
    fontSans: pick(shared, "font-sans") ?? FALLBACK.fontSans,
    fontSerif: pick(shared, "font-serif") ?? FALLBACK.fontSerif,
    fontMono: pick(shared, "font-mono") ?? FALLBACK.fontMono,
    // paper wants small corners: at most 2mm whatever the screen radius
    radius: "1.5mm",
  };
}
