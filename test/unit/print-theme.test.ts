// Unit tests of the print variant of the catalog themes: `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  printThemeOptions,
  printThemeVars,
} from "../../src/theme/print-theme.ts";

test("every catalog theme has a print variant on white paper", () => {
  const options = printThemeOptions();
  assert.deepEqual(options, [
    { id: "default", title: "Default" },
    { id: "tweakcn-notebook", title: "Notebook" },
    { id: "tweakcn-nature", title: "Nature" },
  ]);
  for (const { id } of options) {
    const vars = printThemeVars(id);
    assert.equal(vars.background, "#ffffff");
    for (const [key, value] of Object.entries(vars)) {
      assert.ok(value && !value.includes("var("), `${id}.${key}`);
      assert.doesNotMatch(value, /[;{}<>]/, `${id}.${key}`);
    }
  }
});

test("the house theme keeps its colours and fonts", () => {
  const vars = printThemeVars("default");
  assert.equal(vars.primary, "#c04a00");
  assert.equal(vars.text, "#2d2a26");
  assert.match(vars.fontSans, /Cantarell/);
});

test("unknown themes fall back to the neutral print theme", () => {
  assert.equal(printThemeVars("nope").primary, "#1f4e79");
});
