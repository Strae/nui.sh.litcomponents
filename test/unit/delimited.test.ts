import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decodeDelimited,
  delimitedSheet,
  parseDelimited,
  sniffDelimiter,
} from "../../src/components/spreadsheet/delimited.ts";

describe("delimited text OpenCalc would misread", () => {
  it("reads a semicolon CSV as text cells, values as written", () => {
    const bytes = new TextEncoder().encode(
      'Codice;Descrizione;Prezzo\r\nA1;"Carta; A4 ""extra""";3,60\r\nA2;;1,55\r\n',
    );
    assert.deepEqual(delimitedSheet(bytes, "listino.csv"), [
      ["Codice", "Descrizione", "Prezzo"],
      ["A1", 'Carta; A4 "extra"', "3,60"],
      ["A2", "", "1,55"],
    ]);
  });

  it("leaves comma and tab files in UTF-8 to OpenCalc, but not Latin-1 ones", () => {
    assert.equal(
      delimitedSheet(new TextEncoder().encode("a,b\n1,2\n"), "x.csv"),
      undefined,
    );
    assert.equal(
      delimitedSheet(new TextEncoder().encode("a\tb\n"), "x.tsv"),
      undefined,
    );
    assert.deepEqual(
      delimitedSheet(
        new Uint8Array([0x63, 0x69, 0x74, 0x74, 0xe0, 0x2c, 0x78]),
        "x.csv",
      ),
      [["città", "x"]],
    );
    assert.equal(
      delimitedSheet(new TextEncoder().encode("a;b"), "x.xlsx"),
      undefined,
    );
  });

  it("decodes, sniffs and parses", () => {
    assert.deepEqual(
      decodeDelimited(new Uint8Array([0xef, 0xbb, 0xbf, 0x61])),
      { text: "a", utf8: true },
    );
    assert.equal(sniffDelimiter("a|b|c;d\n1"), "|");
    assert.equal(sniffDelimiter("abc"), ",");
    assert.deepEqual(parseDelimited('"multi\nline";x\ny;z', ";"), [
      ["multi\nline", "x"],
      ["y", "z"],
    ]);
    assert.equal(parseDelimited("a\nb\nc\n", ";", 2).length, 2);
  });
});
