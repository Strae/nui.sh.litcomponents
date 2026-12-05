// Unit tests of the caret context of a JSON text (contextual completion of nlc-json-input): `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyJsonCompletion,
  jsonCaretContext,
} from "../../src/core/json-context.ts";

const at = (marked: string) => {
  const caret = marked.indexOf("|");
  return { text: marked.replace("|", ""), caret };
};

test("key position after { and after a comma, with the siblings of the object", () => {
  const a = at('{\n  "min": 0,\n  |\n  "max": 9\n}');
  const ctx = jsonCaretContext(a.text, a.caret);
  assert.equal(ctx.kind, "key");
  assert.deepEqual(ctx.path, []);
  assert.deepEqual(ctx.siblings.sort(), ["max", "min"]);
  assert.equal(jsonCaretContext("{|}".replace("|", ""), 1).kind, "key");
});

test("a name being typed inside quotes or bare, in a nested object", () => {
  const a = at('{ "optionLabels": { "draft": { "i|" } } }');
  const ctx = jsonCaretContext(a.text, a.caret);
  assert.equal(ctx.kind, "key");
  assert.deepEqual(ctx.path, ["optionLabels", "draft"]);
  assert.equal(ctx.partial, "i");
  const b = at("{ max|");
  const bare = jsonCaretContext(b.text, b.caret);
  assert.equal(bare.kind, "key");
  assert.equal(bare.partial, "max");
});

test("value position: after a colon, in an array, with the key or the index", () => {
  const a = at('{ "relatedEntityTypeKeys": ["company", |] }');
  const ctx = jsonCaretContext(a.text, a.caret);
  assert.equal(ctx.kind, "value");
  assert.deepEqual(ctx.path, ["relatedEntityTypeKeys"]);
  assert.equal(ctx.key, 1);
  const b = at('{ "enforcement": "sc|" }');
  const v = jsonCaretContext(b.text, b.caret);
  assert.equal(v.kind, "value");
  assert.equal(v.key, "enforcement");
  assert.equal(v.partial, "sc");
  assert.equal(jsonCaretContext('{ "a": 1 }', 9).kind, "none");
});

test("applying a key writes the pair (caret inside an empty string) and a comma when a member follows", () => {
  const a = at('{\n  |\n  "max": 9\n}');
  const ctx = jsonCaretContext(a.text, a.caret);
  const out = applyJsonCompletion(a.text, ctx, { insert: "min", value: 0 });
  assert.equal(out.text, '{\n  "min": 0,\n  "max": 9\n}');
  const b = at('{ "ma|" }');
  const r = applyJsonCompletion(b.text, jsonCaretContext(b.text, b.caret), {
    insert: "maxLength",
  });
  assert.equal(r.text, '{ "maxLength": "" }');
  assert.equal(r.text[r.caret], '"');
  const c = at("{ | }");
  const arr = applyJsonCompletion(c.text, jsonCaretContext(c.text, c.caret), {
    insert: "types",
    value: [],
  });
  assert.equal(arr.text, '{ "types": [] }');
  assert.equal(arr.text[arr.caret], "]");
  assert.equal(arr.inside, true);
});

test("applying a value replaces what is typed", () => {
  const a = at('{ "types": ["inv|"] }');
  const ctx = jsonCaretContext(a.text, a.caret);
  const out = applyJsonCompletion(a.text, ctx, { insert: '"invoice"' });
  assert.equal(out.text, '{ "types": ["invoice"] }');
});
