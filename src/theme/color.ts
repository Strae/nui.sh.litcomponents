import { parseColor as parseRgba } from "../core/color";

/**
 * Small color helpers for the theme tokens derived at build time (no DOM needed): parsing of the color syntaxes the
 * presets use (`#rgb[a]`, `#rrggbb[aa]`, `rgb()`, `hsl()` through the parser of the color components, `oklch()`, `white`/`black`) into OKLCH, and back to an
 * `oklch()` string.
 */

/** A color in OKLCH: lightness 0–1, chroma, hue in degrees. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

const toLinear = (x: number) =>
  x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;

/** sRGB channels 0–1 → OKLCH. */
function rgbToOklch(r: number, g: number, b: number): Oklch {
  const [lr, lg, lb] = [r, g, b].map(toLinear) as [number, number, number];
  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
  );
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(a, bb);
  const h = c < 1e-4 ? 0 : (Math.atan2(bb, a) * 180) / Math.PI;
  return { l: L, c, h: (h + 360) % 360 };
}

/** Parses a color into OKLCH; `undefined` for anything else (`var()`, `color-mix()`, names other than white/black). */
export function parseColor(value: string | undefined): Oklch | undefined {
  const v = value?.trim().toLowerCase();
  if (!v) return undefined;
  if (v === "white") return rgbToOklch(1, 1, 1);
  if (v === "black") return rgbToOklch(0, 0, 0);
  const ok =
    /^oklch\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+)(deg)?\s*(\/[^)]*)?\)$/.exec(
      v,
    );
  if (ok) {
    const pct = (x: string, scale: number) =>
      x.endsWith("%") ? (Number.parseFloat(x) / 100) * scale : Number(x);
    return { l: pct(ok[1]!, 1), c: pct(ok[2]!, 0.4), h: Number(ok[3]) };
  }
  // hex, rgb() and hsl(): the parser of the color components
  const rgb = parseRgba(v);
  return rgb ? rgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255) : undefined;
}

const round = (n: number, d = 4) => Number(n.toFixed(d));

/** `oklch(L C H)` with 4 decimals. */
export const formatOklch = ({ l, c, h }: Oklch) =>
  `oklch(${round(l)} ${round(c)} ${round(h, 2)})`;

const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));

/**
 * The background under the app shell columns (`--nlc-shell-canvas`), from the column color (`card`) and the page
 * color (`bg`, which carries the theme's hue): with light columns (lightness ≥ 0.5) the page hue 0.31 darker in
 * lightness than the page, with 4.3 times its chroma (a parchment page gives a sand canvas); with dark columns the
 * page hue 0.13 lighter than the columns, with 1.4 times its chroma.
 * Returns `undefined` when a color can't be read.
 */
export function shellCanvas(
  card: string | undefined,
  bg: string | undefined,
): string | undefined {
  const col = parseColor(card);
  const page = parseColor(bg) ?? col;
  if (!col || !page) return undefined;
  const light = col.l >= 0.5;
  return formatOklch({
    l: clamp(light ? page.l - 0.31 : col.l + 0.13, 0, 1),
    c: clamp(page.c * (light ? 4.3 : 1.4), 0, 0.12),
    h: page.c < 1e-3 ? col.h : page.h,
  });
}
