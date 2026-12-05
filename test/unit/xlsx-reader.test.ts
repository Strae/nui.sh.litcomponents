import { test } from "node:test";
import assert from "node:assert/strict";
import { readXlsx } from "../../src/components/spreadsheet/xlsx-reader.ts";
import { writeXlsx } from "../../src/components/spreadsheet/xlsx-writer.ts";

interface FileSpec {
  name: string;
  text: string;
}

function join(parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(
    parts.reduce((size, part) => size + part.length, 0),
  );
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

// Independent test ZIP builder: bit 3, zero local sizes and signed data descriptors.
async function zip(
  files: FileSpec[],
  deflate = false,
  comment = "",
): Promise<Uint8Array> {
  const locals: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const encoder = new TextEncoder();
  for (const file of files) {
    const name = encoder.encode(file.name);
    const raw = encoder.encode(file.text);
    const data = deflate
      ? new Uint8Array(
          await new Response(
            new Blob([raw])
              .stream()
              .pipeThrough(new CompressionStream("deflate-raw")),
          ).arrayBuffer(),
        )
      : raw;
    let crc = 0xffffffff;
    for (const byte of raw) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    crc = (crc ^ 0xffffffff) >>> 0;
    const local = new Uint8Array(30);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0808, true);
    lv.setUint16(8, deflate ? 8 : 0, true);
    lv.setUint16(26, name.length, true);
    const descriptor = new Uint8Array(16);
    const dv = new DataView(descriptor.buffer);
    dv.setUint32(0, 0x08074b50, true);
    dv.setUint32(4, crc, true);
    dv.setUint32(8, data.length, true);
    dv.setUint32(12, raw.length, true);
    const header = new Uint8Array(46);
    const cv = new DataView(header.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0808, true);
    cv.setUint16(10, deflate ? 8 : 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    locals.push(local, name, data, descriptor);
    central.push(header, name);
    offset += local.length + name.length + data.length + descriptor.length;
  }
  const directory = join(central);
  const commentBytes = encoder.encode(comment);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, directory.length, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, commentBytes.length, true);
  return join([...locals, directory, end, commentBytes]);
}

function workbook(cells: string, shared?: string): FileSpec[] {
  const files = [
    {
      name: "xl/workbook.xml",
      text: `<workbook><sheets><sheet r:id='custom' sheetId='7' name='A &amp; B'/></sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      text: `<Relationships><Relationship Target='/xl/worksheets/values.xml' Id='custom'/></Relationships>`,
    },
    {
      name: "xl/worksheets/values.xml",
      text: `<worksheet><sheetData><row>${cells}</row></sheetData></worksheet>`,
    },
  ];
  if (shared !== undefined)
    files.push({ name: "xl/sharedStrings.xml", text: `<sst>${shared}</sst>` });
  return files;
}

test("stored writer roundtrip preserves values, serial dates and hidden sheet order", async () => {
  const bytes = writeXlsx([
    {
      name: "Form & values",
      rows: [["hello", 42, true, false, null, new Date(Date.UTC(2026, 8, 1))]],
    },
    { name: "Lists", hidden: true, rows: [["choice"]] },
  ]);
  assert.deepEqual(await readXlsx(bytes), [
    { name: "Form & values", rows: [["hello", 42, true, false, null, 46266]] },
    { name: "Lists", rows: [["choice"]] },
  ]);
});

test("deflate uses central sizes despite zero local sizes and data descriptors", async () => {
  const bytes = await zip(
    workbook('<c r="A1"><v>12.5</v></c><c r="B1" t="b"><v>0</v></c>'),
    true,
  );
  assert.deepEqual(await readXlsx(bytes), [
    { name: "A & B", rows: [[12.5, false]] },
  ]);
});

test("rich shared and inline strings decode entities, preserve spaces and omit phonetics", async () => {
  const bytes = await zip(
    workbook(
      `<c t='s' r='A1'><v>0</v></c><c r='B1' t='inlineStr'><is><t xml:space='preserve'> &#233; &#x1F600; &lt;&gt;&quot;&apos; </t></is></c>`,
      `<si><r><t>A &amp; </t></r><rPh sb='0' eb='1'><t>ignored</t></rPh><r><t>B</t></r></si>`,
    ),
  );
  assert.deepEqual((await readXlsx(bytes))[0]?.rows, [
    ["A & B", ` é 😀 <>"' `],
  ]);
});

test("sparse references fill gaps and formulas use cached values", async () => {
  const bytes = await zip(
    workbook(
      `<c r='B3'><f>1+2</f><v>3</v></c><c s='1' r='C3'/><c r='D3' t='e'><v>#DIV/0!</v></c><c r='AA3' t='str'><f>text()</f><v>A &amp; B</v></c>`,
    ),
  );
  const rows = (await readXlsx(bytes))[0]!.rows;
  assert.deepEqual(rows.slice(0, 2), [[], []]);
  assert.deepEqual(rows[2], [null, 3, ...Array<null>(24).fill(null), "A & B"]);
});

test("custom row and column limits ignore cells beyond their boundaries", async () => {
  const bytes = await zip(
    workbook(
      `<c r='B2'><v>7</v></c><c r='C2'><v>8</v></c><c r='A3'><v>9</v></c>`,
    ),
  );
  assert.deepEqual(
    (await readXlsx(bytes, { maxRows: 2, maxCols: 2 }))[0]?.rows,
    [[], [null, 7]],
  );
  assert.deepEqual((await readXlsx(bytes, { maxRows: 0 }))[0]?.rows, []);
});

test("default limits ignore row 5001 and column GS (201)", async () => {
  const bytes = await zip(
    workbook(
      `<c r='A1'><v>1</v></c><c r='A5001'><v>2</v></c><c r='GS1'><v>3</v></c>`,
    ),
  );
  assert.deepEqual((await readXlsx(bytes))[0]?.rows, [[1]]);
});

test("missing numeric values, invalid numbers and missing shared indexes are null", async () => {
  const bytes = await zip(
    workbook(
      `<c r='A1'/><c r='B1'><v>NaN</v></c><c r='C1' t='n'><v>-2.5e2</v></c><c r='D1' t='s'><v>99</v></c><c r='E1'><f>1+1</f></c>`,
    ),
  );
  assert.deepEqual((await readXlsx(bytes))[0]?.rows, [
    [null, null, -250, null, null],
  ]);
});

test("EOCD comments up to 65535 bytes and offset Uint8Array views are supported", async () => {
  const bytes = await zip(
    workbook(`<c r='A1'><v>2</v></c>`),
    false,
    "x".repeat(65535),
  );
  const padded = join([new Uint8Array(7), bytes, new Uint8Array(3)]);
  assert.deepEqual(
    (await readXlsx(padded.subarray(7, 7 + bytes.length)))[0]?.rows,
    [[2]],
  );
});

test("garbage, missing or malformed workbook and truncated ZIP reject consistently", async () => {
  const valid = await zip(workbook(""));
  for (const bytes of [
    new Uint8Array(),
    new Uint8Array([1, 2, 3, 4]),
    valid.subarray(0, valid.length - 1),
    await zip([{ name: "other.xml", text: "<other/>" }]),
    await zip([
      { name: "xl/workbook.xml", text: "<workbook><sheets></workbook>" },
    ]),
    await zip([{ name: "xl/workbook.xml", text: "not XML" }]),
  ])
    await assert.rejects(readXlsx(bytes), { message: "Not an xlsx file" });
});

test("unsupported compression, broken directory and invalid local header reject", async () => {
  const bytes = await zip(workbook(""));
  const view = new DataView(bytes.buffer);
  const directory = view.getUint32(bytes.length - 6, true);
  for (const [offset, value] of [
    [directory + 10, 99],
    [directory, 0],
    [0, 0],
  ] as const) {
    const broken = bytes.slice();
    new DataView(broken.buffer).setUint16(offset, value, true);
    await assert.rejects(readXlsx(broken), { message: "Not an xlsx file" });
  }
});
