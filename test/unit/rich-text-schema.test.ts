// The schema of nlc-rich-text accepts the documents of the print renderer (same node and mark names): `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyRichDoc,
  richTextSchema,
} from "../../src/components/rich-text/editor.ts";

const doc = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2, textAlign: "center" },
      content: [
        { type: "text", text: "Preventivo " },
        { type: "variable", attrs: { path: "quote.number" } },
      ],
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Grassetto",
          marks: [
            { type: "bold" },
            { type: "link", attrs: { href: "https://example.com" } },
          ],
        },
        { type: "hardBreak" },
        {
          type: "variable",
          attrs: {
            path: "quote.quoteDate",
            format: { kind: "date", pattern: "d MMMM yyyy" },
            fallback: "—",
          },
        },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "uno" }] },
          ],
        },
      ],
    },
    {
      type: "orderedList",
      attrs: { start: 3 },
      content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
    },
    {
      type: "blockquote",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "nota",
              marks: [
                { type: "textStyle", attrs: { color: "#c00", fontSize: null } },
              ],
            },
          ],
        },
      ],
    },
    { type: "horizontalRule" },
  ],
};

test("a print renderer document round-trips through the schema", () => {
  const node = richTextSchema.nodeFromJSON(doc);
  node.check();
  const back = node.toJSON();
  assert.equal(back.content[0].content[1].attrs.path, "quote.number");
  assert.deepEqual(back.content[1].content[2].attrs.format, {
    kind: "date",
    pattern: "d MMMM yyyy",
  });
  assert.equal(back.content[3].attrs.start, 3);
});

test("the empty document is valid", () => {
  richTextSchema.nodeFromJSON(emptyRichDoc()).check();
});

test("unknown nodes are refused", () => {
  assert.throws(() =>
    richTextSchema.nodeFromJSON({ type: "doc", content: [{ type: "image" }] }),
  );
});
