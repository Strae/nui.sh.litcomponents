// Unit tests of the default catalog theme: `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tweakcnThemeCatalog } from "../../src/theme/tweakcn-presets.ts";

const themeVars = tweakcnThemeCatalog["default"].cssVars as {
  theme: Record<string, string>;
  light: Record<string, string>;
  dark: Record<string, string>;
};

test("the house theme is the first of the catalog (the default preset)", () => {
  assert.equal(Object.keys(tweakcnThemeCatalog)[0], "default");
});

test("fonts: Cantarell for text (sans and serif), Source Code Pro for codes and figures", () => {
  assert.match(themeVars.theme["font-sans"]!, /^Cantarell,/);
  assert.match(themeVars.theme["font-serif"]!, /^Cantarell,/);
  assert.match(themeVars.theme["font-mono"]!, /^Source Code Pro,/);
});

test("default light colors: parchment canvas, white cards, vivid orange primary, sand borders", () => {
  assert.equal(themeVars.light.background, "#f8f5ee");
  assert.equal(themeVars.light.card, "#ffffff");
  assert.equal(themeVars.light.primary, "#c04a00");
  assert.equal(themeVars.light.border, "#dfd7c4");
  assert.equal(themeVars.light.foreground, "#2d2a26");
});

/** Relative luminance of a `#rrggbb` color (WCAG). */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

test("muted text stays readable (AA) on the cards, the canvas and the muted surfaces", () => {
  for (const bg of [
    themeVars.light.card!,
    themeVars.light.background!,
    themeVars.light.muted!,
  ])
    assert.ok(contrast(themeVars.light["muted-foreground"]!, bg) >= 4.5, bg);
});

test("component tokens are nlc-* variables; the colored ones are light only", () => {
  for (const key of ["nlc-table-header-transform", "nlc-badge-transform"])
    assert.ok(key in themeVars.theme, key);
  for (const key of ["nlc-table-header-bg", "nlc-data-table-footer-bg"]) {
    assert.ok(key in themeVars.light, key);
    assert.ok(
      !(key in themeVars.dark),
      `${key} must not reach the dark scheme`,
    );
  }
});

test("the contrast surfaces (command bar, toasts) are dark on both schemes (a light bar is not wanted)", () => {
  const luminance = (rgb: string) => {
    const [r, g, b] = rgb.match(/\d+/g)!.slice(0, 3).map(Number);
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  assert.ok(
    luminance(themeVars.light["nlc-dock-bg"]!) < 80,
    "dark bar on light",
  );
  assert.ok(
    luminance(themeVars.dark["nlc-dock-bg"]!) < 80,
    "dark bar on dark too",
  );
  assert.ok(
    contrast(themeVars.dark["nlc-dock-color"]!, "#1e1c1a") >= 7,
    "light text on the dark bar",
  );
});

test("default shell canvas: sand under the light columns, lighter than the dark ones", () => {
  assert.equal(themeVars.light["nlc-shell-canvas"], "#9e9175");
  assert.equal(themeVars.dark["nlc-shell-canvas"], "#4a4a55");
  assert.ok(
    luminance("#9e9175") < luminance(themeVars.light.card!),
    "darker than the light columns",
  );
  assert.ok(
    luminance("#4a4a55") > luminance(themeVars.dark.card!),
    "lighter than the dark columns",
  );
});

test("grouped rows: three sand tints (never the primary), bars and a stripe in both schemes", () => {
  for (const scheme of ["light", "dark"] as const)
    for (const n of [1, 2, 3]) {
      assert.ok(
        themeVars[scheme][`nlc-table-group-bg-${n}`],
        `${scheme} bg-${n}`,
      );
      assert.ok(
        themeVars[scheme][`nlc-table-group-bar-${n}`],
        `${scheme} bar-${n}`,
      );
      assert.doesNotMatch(
        themeVars[scheme][`nlc-table-group-bg-${n}`]!,
        /c04a00|ffb34d|primary/,
      );
    }
  // the tints darken with the nesting level on the light scheme
  const bg = [1, 2, 3].map((n) =>
    luminance(themeVars.light[`nlc-table-group-bg-${n}`]!),
  );
  assert.ok(bg[0]! > bg[1]! && bg[1]! > bg[2]!);
});

/** Hue in degrees of a `#rrggbb` color. */
function hue(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  ) as [number, number, number];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h =
    max === r
      ? ((g - b) / d) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

test("red is for errors: the primary and the accents stay orange (no pink tints), far from the destructive red", () => {
  for (const scheme of ["light", "dark"] as const) {
    const v = themeVars[scheme];
    assert.ok(
      hue(v.primary!) >= 22 && hue(v.primary!) <= 40,
      `${scheme} primary ${v.primary} is orange`,
    );
    assert.ok(
      contrast(v["primary-foreground"]!, v.primary!) >= 4.5,
      `${scheme} text on primary`,
    );
    for (const token of ["ring", "chart-1", "sidebar-primary", "sidebar-ring"])
      assert.equal(v[token], v.primary, `${scheme} ${token}`);
    assert.ok(
      hue(v.primary!) - hue(v.destructive!) >= 20,
      `${scheme} primary far from the destructive red`,
    );
    for (const key of [
      "sidebar-accent",
      "sidebar-accent-foreground",
      "accent-foreground",
      "chart-2",
    ]) {
      const c = v[key];
      // Neutral greys (no chroma) have no hue to check.
      const rgb =
        c && /^#[0-9a-f]{6}$/i.test(c)
          ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
          : undefined;
      if (rgb && Math.max(...rgb) - Math.min(...rgb) > 24)
        assert.ok(
          hue(c) >= 20 && hue(c) <= 60,
          `${scheme} ${key} ${c} not pink`,
        );
    }
  }
});
