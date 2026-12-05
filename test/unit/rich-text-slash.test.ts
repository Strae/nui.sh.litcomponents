// The `/` commands of nlc-rich-text: where the menu opens and what it reads (`npm test`).
import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorState, TextSelection } from "prosemirror-state";
import {
  findSlash,
  RICH_SLASH_COMMANDS,
  richTextSchema,
} from "../../src/components/rich-text/editor.ts";

/** A one-paragraph state with the caret at the end of `text`. */
function stateOf(text: string) {
  const doc = richTextSchema.node("doc", null, [
    richTextSchema.node(
      "paragraph",
      null,
      text ? [richTextSchema.text(text)] : [],
    ),
  ]);
  const state = EditorState.create({ doc });
  return state.apply(
    state.tr.setSelection(TextSelection.create(state.doc, 1 + text.length)),
  );
}

test("`/` at the start of a block opens the commands with what follows it", () => {
  assert.deepEqual(findSlash(stateOf("/")), { from: 1, to: 2, query: "" });
  assert.deepEqual(findSlash(stateOf("/tit")), {
    from: 1,
    to: 5,
    query: "tit",
  });
});

test("`/` after a space opens them too; the range covers the slash only", () => {
  assert.deepEqual(findSlash(stateOf("Totale /h2")), {
    from: 8,
    to: 11,
    query: "h2",
  });
});

test("a slash inside a word, a URL or followed by a space is text", () => {
  assert.equal(findSlash(stateOf("km/h")), null);
  assert.equal(findSlash(stateOf("https://example.com")), null);
  assert.equal(findSlash(stateOf("1 / 2")), null);
  assert.equal(findSlash(stateOf("plain")), null);
});

test("the menu offers block types, lists, quote, line and values", () => {
  assert.deepEqual(
    [...RICH_SLASH_COMMANDS],
    [
      "paragraph",
      "h1",
      "h2",
      "h3",
      "bulletList",
      "orderedList",
      "quote",
      "rule",
      "variable",
    ],
  );
});
