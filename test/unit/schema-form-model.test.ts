// Unit tests of the model of nlc-schema-form (no DOM): `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fieldKind,
  itemTitle,
  missingKeys,
  moveItem,
  newItem,
  propertiesOf,
  renameKey,
  withItem,
  withKey,
} from "../../src/components/schema-form/model.ts";

const FIELD = { type: "string", "x-tree": "fields" };
const display = {
  type: "object",
  required: ["fieldKey", "label"],
  properties: {
    fieldKey: FIELD,
    label: { type: "string" },
    format: { type: "string", enum: ["text", "number"] },
  },
};

test("kinds of the schemas of the block properties", () => {
  assert.equal(fieldKind(display), "object");
  assert.equal(fieldKind({ type: "array", items: display }), "rows");
  assert.equal(fieldKind({ type: "array", items: FIELD }), "tags");
  assert.equal(fieldKind({ type: "array", items: { type: "string" } }), "tags");
  assert.equal(
    fieldKind({ type: "object", additionalProperties: { type: "string" } }),
    "map",
  );
  assert.equal(
    fieldKind({
      type: "object",
      additionalProperties: { type: "string", enum: ["a"] },
    }),
    "map",
  );
  assert.equal(fieldKind({ type: "object" }), "json");
  assert.equal(fieldKind({ anyOf: [] }), "json");
  assert.equal(fieldKind(FIELD), "tree");
  assert.equal(fieldKind({ type: "string", enum: ["a", "b"] }), "enum");
  assert.equal(fieldKind({ type: "integer" }), "integer");
  assert.equal(fieldKind({ type: "boolean" }), "boolean");
  assert.equal(fieldKind(undefined), "json");
  assert.equal(fieldKind({ type: "array", items: { type: "array" } }), "json");
});

test("immutable updates drop empty values", () => {
  assert.deepEqual(withKey({ a: 1 }, "b", "x"), { a: 1, b: "x" });
  assert.equal(withKey({ a: 1 }, "a", ""), undefined);
  assert.deepEqual(withKey(undefined, "a", [1]), { a: [1] });
  assert.deepEqual(withItem([1, 2, 3], 1, undefined), [1, 3]);
  assert.equal(withItem([1], 0, undefined), undefined);
  assert.deepEqual(moveItem(["a", "b", "c"], 2, 0), ["c", "a", "b"]);
  assert.deepEqual(renameKey({ a: 1, b: 2 }, "a", "c"), { c: 1, b: 2 });
  assert.deepEqual(renameKey({ a: 1, b: 2 }, "a", "b"), { a: 1, b: 2 });
});

test("properties, new items, missing keys and titles", () => {
  assert.deepEqual(
    propertiesOf(display).map((p) => [p.key, p.required]),
    [
      ["fieldKey", true],
      ["label", true],
      ["format", false],
    ],
  );
  assert.deepEqual(newItem(display), { fieldKey: "", label: "" });
  assert.deepEqual(missingKeys(display, { fieldKey: "total" }), ["label"]);
  assert.equal(itemTitle({ fieldKey: "total", label: "Totale" }, 0), "Totale");
  assert.equal(itemTitle({}, 2), "#3");
});
