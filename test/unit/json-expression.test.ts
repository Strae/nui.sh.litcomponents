// Unit tests of the expression context of a JSON text (variable completion of nlc-json-input): `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { jsonExpressionAt } from "../../src/core/json-context.ts";

const at = (marked: string) => {
  const caret = marked.indexOf("|");
  return jsonExpressionAt(marked.replace("|", ""), caret);
};

test("a root right after ${", () => {
  assert.deepEqual(at('{ "id": "${ |" }'), { path: [], partial: "", from: 12 });
  assert.deepEqual(at('{ "id": "${|" }')?.path, []);
});

test("drill down: the path before the caret and the segment being typed", () => {
  const ctx = at('{ "to": "${ context.quote.fields.bu|" }');
  assert.deepEqual(ctx?.path, ["context", "quote", "fields"]);
  assert.equal(ctx?.partial, "bu");
  assert.deepEqual(at('{ "to": "${ context.|" }')?.path, ["context"]);
  assert.equal(at('{ "to": "${ context.|" }')?.partial, "");
});

test("interpolated text, nested objects and arrays", () => {
  assert.deepEqual(at('{ "a": { "b": ["Quote ${ input.q|"] } }')?.path, [
    "input",
  ]);
  assert.deepEqual(at('{ "s": "${ $count(steps.load.|" }')?.path, [
    "steps",
    "load",
  ]);
});

test("no context outside an open expression", () => {
  assert.equal(at('{ "id": "plain te|" }'), undefined);
  assert.equal(at('{ "id": "${ a } and |" }'), undefined);
  assert.equal(at('{ "id": "$${ literal|" }'), undefined);
  assert.equal(at('{ "${ ke|": 1 }'), undefined);
  assert.equal(at('{ "id": "${ \'quoted te|" }'), undefined);
  assert.equal(at('{ "id": "${ list[0].|" }'), undefined);
});
