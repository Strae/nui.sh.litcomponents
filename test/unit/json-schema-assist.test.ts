// Unit tests of the schema-driven assistance of nlc-json-input (`schema`): `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { jsonCaretContext } from "../../src/core/json-context.ts";
import {
  emptyValueFor,
  formatJsonPath,
  schemaAt,
  schemaCompletions,
  schemaIssues,
  schemaTreeAt,
  type JsonAssistSchema,
} from "../../src/core/json-schema-assist.ts";

const at = (marked: string) => {
  const caret = marked.indexOf("|");
  return jsonCaretContext(marked.replace("|", ""), caret);
};

const child: JsonAssistSchema = {
  type: "object",
  additionalProperties: false,
  required: ["alias", "entityTypeKey"],
  properties: {
    alias: { type: "string", title: "Alias" },
    entityTypeKey: { type: "string", "x-tree": "entityTypes" },
    optional: { type: "boolean" },
    sortBy: { type: "string", "x-tree": "fields" },
  },
};
const schema: JsonAssistSchema = {
  type: "object",
  additionalProperties: false,
  required: ["entityTypeKey"],
  properties: {
    entityTypeKey: { type: "string", "x-tree": "entityTypes" },
    level: {
      type: "string",
      enum: ["info", "warning", "error"],
      "x-labels": ["Info", "Avviso", "Errore"],
    },
    children: { type: "array", items: child },
    expand: { type: "object", additionalProperties: { type: "string" } },
    max: { type: "integer", default: 10 },
    to: {
      oneOf: [
        { const: "owner", title: "Chi ha avviato" },
        {
          type: "object",
          properties: {
            roles: {
              type: "array",
              items: { type: "string", "x-tree": "roles" },
            },
          },
        },
      ],
    },
  },
};

test("keys of the object at the caret, required first, without the ones already there", () => {
  const items = schemaCompletions(schema, at('{ "level": "info", | }'));
  assert.equal(items[0]!.insert, "entityTypeKey");
  assert.equal(items[0]!.detail, "string *");
  assert.ok(!items.some((i) => i.insert === "level"));
  assert.deepEqual(items.find((i) => i.insert === "children")?.value, []);
  assert.equal(items.find((i) => i.insert === "max")?.value, 10);
});

test("keys inside an array of objects follow its items", () => {
  const items = schemaCompletions(
    schema,
    at('{ "children": [ { "alias": "rows", | } ] }'),
  );
  assert.deepEqual(
    items.map((i) => i.insert),
    ["entityTypeKey", "optional", "sortBy"],
  );
});

test("values: enum with labels, booleans, consts of oneOf", () => {
  const level = schemaCompletions(schema, at('{ "level": "|" }'));
  assert.deepEqual(
    level.map((i) => i.insert),
    ['"info"', '"warning"', '"error"'],
  );
  assert.equal(level[1]!.detail, "Avviso");
  assert.deepEqual(
    schemaCompletions(schema, at('{ "children": [ { "optional": | } ] }')).map(
      (i) => i.insert,
    ),
    ["true", "false"],
  );
  assert.equal(
    schemaCompletions(schema, at('{ "to": | }'))[0]!.insert,
    '"owner"',
  );
});

test("schemaAt follows keys, indexes, additionalProperties and object variants", () => {
  assert.equal(
    schemaAt(schema, ["children", 0, "sortBy"])?.["x-tree"],
    "fields",
  );
  assert.deepEqual(schemaAt(schema, ["expand", "customer.company"]), {
    type: "string",
  });
  assert.equal(schemaAt(schema, ["to", "roles", 2])?.["x-tree"], "roles");
  assert.equal(schemaAt(schema, ["nope"]), undefined);
});

test("the drill-down tree of a string value", () => {
  assert.equal(
    schemaTreeAt(schema, at('{ "entityTypeKey": "quo|" }')),
    "entityTypes",
  );
  assert.equal(
    schemaTreeAt(schema, at('{ "children": [ { "sortBy": "|" } ] }')),
    "fields",
  );
  assert.equal(
    schemaTreeAt(schema, at('{ "to": { "roles": ["|"] } }')),
    "roles",
  );
  assert.equal(schemaTreeAt(schema, at('{ "level": "|" }')), undefined);
});

test("issues: unknown keys, types, required, enum; expressions pass", () => {
  const issues = schemaIssues(schema, {
    level: "loud",
    max: 1.5,
    children: [{ alias: "x", extra: 1 }],
    bogus: true,
  });
  const kinds = issues.map(
    (i) => `${i.kind}:${formatJsonPath(i.path)}:${i.detail}`,
  );
  assert.ok(kinds.includes("required:$:entityTypeKey"));
  assert.ok(kinds.includes('enum:level:"info", "warning", "error"'));
  assert.ok(kinds.includes("type:max:integer"));
  assert.ok(kinds.includes("unknown-key:children[0]:extra"));
  assert.ok(kinds.includes("required:children[0]:entityTypeKey"));
  assert.ok(kinds.includes("unknown-key:$:bogus"));
  assert.deepEqual(
    schemaIssues(schema, { entityTypeKey: "quote", max: "${ input.max }" }),
    [],
  );
  assert.deepEqual(
    schemaIssues(schema, { entityTypeKey: "quote", to: "owner" }),
    [],
  );
  assert.deepEqual(
    schemaIssues(schema, {
      entityTypeKey: "quote",
      to: { roles: ["manager"] },
    }),
    [],
  );
  assert.equal(
    schemaIssues(schema, { entityTypeKey: "quote", to: 3 }).length,
    1,
  );
});

test("empty values follow the type", () => {
  assert.equal(emptyValueFor({ type: "boolean" }), false);
  assert.deepEqual(emptyValueFor({ properties: {} }), {});
  assert.equal(emptyValueFor(undefined), "");
});

test("insertJsonExpression: inside a string, as a new string, refused on a key", async () => {
  const { insertJsonExpression } =
    await import("../../src/core/json-context.ts");
  const mark = (m: string, p: string) =>
    insertJsonExpression(m.replace("|", ""), m.indexOf("|"), p)?.text;
  assert.equal(
    mark('{ "a": "Quote |" }', "context.q"),
    '{ "a": "Quote ${ context.q }" }',
  );
  assert.equal(mark('{ "a": | }', "input.x"), '{ "a": "${ input.x }" }');
  assert.equal(mark('{ "a": [1, |] }', "item"), '{ "a": [1, "${ item }"] }');
  assert.equal(mark("{ | }", "x"), undefined);
});

test("$ref, allOf and if/then: the shape of a workflow step (DSL schema subset)", () => {
  const dsl: JsonAssistSchema = {
    type: "object",
    properties: { steps: { type: "array", items: { $ref: "#/$defs/step" } } },
    $defs: {
      step: {
        type: "object",
        required: ["id", "type"],
        properties: { type: { enum: ["set", "wait"] } },
        allOf: [
          {
            if: { properties: { type: { const: "set" } } },
            then: { $ref: "#/$defs/set" },
          },
          {
            if: { properties: { type: { const: "wait" } } },
            then: { $ref: "#/$defs/wait" },
          },
        ],
      },
      set: {
        type: "object",
        additionalProperties: false,
        required: ["id", "type", "values"],
        properties: {
          id: { type: "string" },
          type: { const: "set" },
          values: { type: "object" },
        },
      },
      wait: {
        type: "object",
        additionalProperties: false,
        required: ["id", "type"],
        properties: {
          id: { type: "string" },
          type: { const: "wait" },
          duration: { type: "string", examples: ["10m"] },
        },
      },
    },
  };
  // inside a step of the list: the keys of every step type (completion does not know the type)
  const keys = schemaCompletions(
    dsl,
    at('{ "steps": [ { "id": "a", | } ] }'),
  ).map((i) => i.insert);
  assert.ok(
    keys.includes("type") &&
      keys.includes("values") &&
      keys.includes("duration"),
  );
  assert.deepEqual(
    schemaCompletions(dsl, at('{ "steps": [ { "type": | } ] }')).map(
      (i) => i.insert,
    ),
    ['"set"', '"wait"'],
  );
  assert.equal(schemaAt(dsl, ["steps", 0, "duration"])?.examples?.[0], "10m");
  // problems: the `then` of the step's type decides
  const issues = schemaIssues(dsl, {
    steps: [
      { id: "a", type: "set" },
      { id: "b", type: "wait", values: {} },
    ],
  }).map((i) => `${i.kind}:${formatJsonPath(i.path)}:${i.detail}`);
  assert.ok(issues.includes("required:steps[0]:values"), issues.join(" "));
  assert.ok(issues.includes("unknown-key:steps[1]:values"), issues.join(" "));
  assert.deepEqual(
    schemaIssues(dsl, { steps: [{ id: "a", type: "wait", duration: "1m" }] }),
    [],
  );
});
