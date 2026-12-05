// Unit tests of the scheme tokens with their own names (shell canvas, grouped table tints, bars and stripe) across
// every preset and every theme of the catalog: `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";

// `createTheme` compiles a constructable stylesheet and reads `<html>`: minimal stand-ins for Node.
const g = globalThis as Record<string, unknown>;
g.CSSStyleSheet ??= class {
  replaceSync() {}
};
g.document ??= { documentElement: { getAttribute: () => null } };

const { createTheme } = await import("../../src/theme/create-theme.ts");
const { fromTweakcn } = await import("../../src/theme/from-tweakcn.ts");
const { tweakcnThemeCatalog } =
  await import("../../src/theme/tweakcn-presets.ts");
const { parseColor, shellCanvas } = await import("../../src/theme/color.ts");
const presets = await import("../../src/theme/index.ts");

const TOKENS = [
  "--nlc-shell-canvas",
  "--nlc-table-group-bg-1",
  "--nlc-table-group-bg-2",
  "--nlc-table-group-bg-3",
  "--nlc-table-group-bar-1",
  "--nlc-table-group-bar-2",
  "--nlc-table-group-bar-3",
  "--nlc-table-group-stripe",
];

/** The light (`:root{…}`) and forced dark (`:root[data-nlc-scheme=dark],…{…}`) declarations of a theme. */
function schemes(css: string) {
  const block = (start: string) => {
    const i = css.indexOf(start);
    assert.ok(i >= 0, `no block ${start}`);
    const body = css.slice(css.indexOf("{", i) + 1, css.indexOf("}", i));
    return Object.fromEntries(
      body
        .split(";")
        .filter((d) => d.includes(":"))
        .map((d) => [d.slice(0, d.indexOf(":")), d.slice(d.indexOf(":") + 1)]),
    ) as Record<string, string>;
  };
  return {
    light: block(":root{"),
    dark: block(":root[data-nlc-scheme=dark]"),
  };
}

const themes: [string, Parameters<typeof createTheme>[0]][] = [
  ["default", {}],
  ...Object.entries(presets)
    .filter(([name]) => name.endsWith("Preset") && name !== "defaultPreset")
    .map(
      ([name, p]) => [name, p] as [string, Parameters<typeof createTheme>[0]],
    ),
  ...Object.entries(tweakcnThemeCatalog).map(
    ([slug, entry]) =>
      [slug, fromTweakcn(entry)] as [string, Parameters<typeof createTheme>[0]],
  ),
];

test("every preset and catalog theme declares the scheme tokens in both schemes, never as --nlc-color-*", () => {
  // the default and the whole Tweakcn catalog (the apps' theme picker)
  assert.ok(themes.length >= 1 + Object.keys(tweakcnThemeCatalog).length);
  for (const [name, config] of themes) {
    const { css } = createTheme(config);
    const s = schemes(css);
    for (const scheme of ["light", "dark"] as const)
      for (const t of TOKENS)
        assert.ok(s[scheme][t], `${name} ${scheme} misses ${t}`);
    assert.doesNotMatch(css, /--nlc-color-(shell|table-group)/, name);
  }
});

test("the shell canvas stands out: darker than light columns, lighter than dark ones", () => {
  for (const [name, config] of themes) {
    const theme = createTheme(config);
    const s = schemes(theme.css);
    for (const scheme of ["light", "dark"] as const) {
      const card = s[scheme]["--nlc-color-card"]!;
      const bg = s[scheme]["--nlc-color-bg"]!;
      const col = parseColor(card.startsWith("var(") ? bg : card);
      const canvas = parseColor(s[scheme]["--nlc-shell-canvas"]);
      if (!col || !canvas) continue; // a color the parser can't read: CSS fallback
      const delta = canvas.l - col.l;
      if (col.l >= 0.5) assert.ok(delta <= -0.25, `${name} ${scheme} ${delta}`);
      else assert.ok(delta >= 0.12, `${name} ${scheme} ${delta}`);
    }
  }
});

test("the default theme derives its shell canvas (#9e9175 light, #4a4a55 dark)", () => {
  const near = (a: string | undefined, b: string) => {
    const x = parseColor(a)!;
    const y = parseColor(b)!;
    assert.ok(
      Math.abs(x.l - y.l) < 0.005 && Math.abs(x.c - y.c) < 0.003,
      `${a} vs ${b}`,
    );
  };
  near(shellCanvas("#ffffff", "#f8f5ee"), "#9e9175");
  near(shellCanvas("#292930", "#222229"), "#4a4a55");
  const s = schemes(
    createTheme(fromTweakcn(tweakcnThemeCatalog["default"])).css,
  );
  assert.equal(s.light["--nlc-shell-canvas"], "#9e9175");
  assert.equal(s.dark["--nlc-shell-canvas"], "#4a4a55");
  assert.equal(s.light["--nlc-table-group-bg-1"], "#fbf8f1");
  assert.equal(s.light["--nlc-table-group-bar-1"], "#b5a67f");
});

test("a scheme token set for light only is derived in dark, not copied", () => {
  const config = fromTweakcn({
    light: {
      background: "#ffffff",
      card: "#ffffff",
      "nlc-shell-canvas": "#123456",
    },
    dark: { background: "#111111", card: "#222222" },
  });
  const s = schemes(createTheme(config).css);
  assert.equal(s.light["--nlc-shell-canvas"], "#123456");
  assert.notEqual(s.dark["--nlc-shell-canvas"], "#123456");
  assert.doesNotMatch(config.css ?? "", /--nlc-shell-canvas/);
});

test("the group tints never use the primary color", () => {
  for (const [name, config] of themes) {
    const s = schemes(createTheme(config).css);
    for (const scheme of ["light", "dark"] as const) {
      const primary = s[scheme]["--nlc-color-primary"];
      for (const n of [1, 2, 3]) {
        const v = s[scheme][`--nlc-table-group-bg-${n}`]!;
        assert.doesNotMatch(v, /primary/, `${name} ${scheme} ${n}`);
        if (primary) assert.notEqual(v, primary, `${name} ${scheme} ${n}`);
      }
    }
  }
});

test("parseColor reads hex, rgb, hsl and oklch", () => {
  assert.ok(Math.abs(parseColor("#fff")!.l - 1) < 1e-3);
  assert.ok(Math.abs(parseColor("rgb(0 0 0 / 0.5)")!.l) < 1e-3);
  assert.ok(Math.abs(parseColor("hsl(0 0% 100%)")!.l - 1) < 1e-3);
  assert.deepEqual(parseColor("oklch(0.5 0.1 120)"), {
    l: 0.5,
    c: 0.1,
    h: 120,
  });
  assert.equal(parseColor("var(--x)"), undefined);
});
