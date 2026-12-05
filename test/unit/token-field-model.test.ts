// Unit tests of the pure token-field model (no DOM): `npm test` (Node's test runner, TypeScript stripped by Node).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  listItem,
  normalize,
  parse,
  parseList,
  serialize,
} from "../../src/components/token-field/model.ts";

test("list mode: items become tokens (paths) or raw parts, with one trailing text", () => {
  const parts = parseList("admin, sales.manager ,Free text,,");
  assert.deepEqual(parts, [
    { k: "token", segs: ["admin"] },
    { k: "token", segs: ["sales", "manager"] },
    { k: "raw", v: "Free text" },
    { k: "text", v: "" },
  ]);
});

test("list mode: serialize joins the items and drops the typed text", () => {
  const parts = [...parseList("a,b"), { k: "text" as const, v: "typing" }];
  assert.equal(serialize(parts, "list"), "a,b");
  assert.equal(
    serialize(parseList("a;b", ";"), "list", "${ ", " }", ";"),
    "a;b",
  );
});

test("list mode: normalize moves the texts to the end and merges them", () => {
  const parts = normalize(
    [
      { k: "text", v: "x" },
      { k: "token", segs: ["a"] },
      { k: "text", v: "y" },
      { k: "raw", v: "b c" },
    ],
    "list",
  );
  assert.deepEqual(parts, [
    { k: "token", segs: ["a"] },
    { k: "raw", v: "b c" },
    { k: "text", v: "xy" },
  ]);
});

test("list mode: parse() with a custom separator round-trips", () => {
  const value = "invoice|quote|ddt";
  const parts = parse(value, "list", { separator: "|" });
  assert.equal(serialize(parts, "list", undefined, undefined, "|"), value);
});

test("listItem: a path is a token, anything else is raw", () => {
  assert.deepEqual(listItem(" USER.companyId "), {
    k: "token",
    segs: ["USER", "companyId"],
  });
  assert.deepEqual(listItem("not a path"), { k: "raw", v: "not a path" });
});

test("mixed mode is unchanged by the list additions", () => {
  const value = "Quote ${ quote.number } for ${ $count(rows) }";
  assert.equal(serialize(parse(value, "mixed"), "mixed"), value);
});

test("list mode: a key of the tree is a token even when it is not a path", () => {
  assert.deepEqual(parseList("rw-ddt-detail,other-x", ",", ["rw-ddt-detail"]), [
    { k: "token", segs: ["rw-ddt-detail"] },
    { k: "raw", v: "other-x" },
    { k: "text", v: "" },
  ]);
  assert.equal(
    serialize(parseList("rw-ddt-detail", ",", ["rw-ddt-detail"]), "list"),
    "rw-ddt-detail",
  );
});
