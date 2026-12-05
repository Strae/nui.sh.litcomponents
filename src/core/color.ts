// Color parsing/conversion used by the color components (no dependencies).

export interface Rgba {
  r: number; // 0-255
  g: number;
  b: number;
  a: number; // 0-1
}
export interface Hsva {
  h: number; // 0-360
  s: number; // 0-100
  v: number; // 0-100
  a: number; // 0-1
}
export type ColorFormat = "hex" | "hexa" | "rgb" | "rgba" | "hsl" | "hsla";

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/**
 * Parses `#rgb[a]`, `#rrggbb[aa]` (the `#` is optional), `rgb[a](...)`, `hsl[a](...)`
 * (comma or space syntax, `/` before alpha, percentages allowed). Channels are clamped;
 * returns `null` for anything else (named colors are not supported).
 */
export function parseColor(input: string): Rgba | null {
  const s = input.trim().toLowerCase();
  const hex = s.match(/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hex) {
    let h = hex[1]!;
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return {
      r: n(0),
      g: n(2),
      b: n(4),
      a: h.length === 8 ? +(n(6) / 255).toFixed(3) : 1,
    };
  }
  const fn = s.match(/^(rgba?|hsla?)\(([^)]+)\)$/);
  if (!fn) return null;
  const parts = fn[2]!.split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const num = (p: string, max: number) =>
    p.endsWith("%") ? (parseFloat(p) / 100) * max : parseFloat(p);
  const a = parts[3] != null ? clamp(num(parts[3], 1), 0, 1) : 1;
  if (fn[1]!.startsWith("rgb")) {
    const [r, g, b] = parts
      .slice(0, 3)
      .map((p) => clamp(Math.round(num(p, 255)), 0, 255)) as [
      number,
      number,
      number,
    ];
    return [r, g, b].some(Number.isNaN) ? null : { r, g, b, a };
  }
  const h = parseFloat(parts[0]!);
  const sl = parseFloat(parts[1]!);
  const l = parseFloat(parts[2]!);
  if ([h, sl, l].some(Number.isNaN)) return null;
  return { ...hslToRgb(h, sl, l), a };
}

/** HSL (h 0-360, s/l 0-100) to rounded RGB 0-255. */
export function hslToRgb(h: number, s: number, l: number) {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const f = (n: number) =>
    l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return {
    r: Math.round(f(0) * 255),
    g: Math.round(f(8) * 255),
    b: Math.round(f(4) * 255),
  };
}

/** RGB 0-255 to HSL rounded to integers (h 0-360, s/l 0-100). */
export function rgbToHsl({ r, g, b }: { r: number; g: number; b: number }) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h =
      max === r
        ? (g - b) / d + (g < b ? 6 : 0)
        : max === g
          ? (b - r) / d + 2
          : (r - g) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/**
 * RGBA to HSVA without rounding, so the picker's position survives round trips. Hue is 0
 * for greys: callers keep their own hue when saturation drops to 0.
 */
export function rgbaToHsva({ r, g, b, a }: Rgba): Hsva {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    h =
      max === r
        ? (g - b) / d + (g < b ? 6 : 0)
        : max === g
          ? (b - r) / d + 2
          : (r - g) / d + 4;
    h *= 60;
  }
  return { h, s: max ? (d / max) * 100 : 0, v: (max / 255) * 100, a };
}

/** HSVA to RGBA with channels rounded to 0-255; alpha passes through. */
export function hsvaToRgba({ h, s, v, a }: Hsva): Rgba {
  s /= 100;
  v /= 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
  };
  return { r: f(5), g: f(3), b: f(1), a };
}

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, "0");

/** Serializes a color in the given format; alpha is rounded to 2 decimals (`hexa`: to a byte). */
export function formatColor(c: Rgba, format: ColorFormat): string {
  const a = +c.a.toFixed(2);
  switch (format) {
    case "hex":
      return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
    case "hexa":
      return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${hex2(c.a * 255)}`;
    case "rgb":
      return `rgb(${c.r}, ${c.g}, ${c.b})`;
    case "rgba":
      return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;
    case "hsl":
    case "hsla": {
      const { h, s, l } = rgbToHsl(c);
      return format === "hsl"
        ? `hsl(${h}, ${s}%, ${l}%)`
        : `hsla(${h}, ${s}%, ${l}%, ${a})`;
    }
  }
}

/** Accepts only the color syntaxes supported by the shared color parser. */
export const isValidColor = (s: string) => parseColor(s) !== null;
