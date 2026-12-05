/** A range of cells of OpenCalc, inclusive on every side, 0-based. */
export type CellRange = { r0: number; c0: number; r1: number; c1: number };
/** OpenCalc's `cellsChanged` event (`source`: `user`, `api`, `collab`, `undo`). */
export type CellChange = {
  sheet?: number;
  range?: CellRange;
  value?: unknown;
  source?: string;
};

/**
 * `nlc-spreadsheet-change` detail: the first cell of the changed range (`row`, `col`, 0-based), the whole range,
 * the sheet index and the new value (for a single cell).
 */
export interface SpreadsheetChange {
  sheet: number;
  row: number;
  col: number;
  range: CellRange;
  value: unknown;
}

/** Normalizes an OpenCalc `cellsChanged` event; `undefined` when it carries no range. */
export function spreadsheetChange(
  change: CellChange,
): SpreadsheetChange | undefined {
  const range = change.range;
  if (!range || !Number.isInteger(range.r0) || !Number.isInteger(range.c0))
    return undefined;
  return {
    sheet: change.sheet ?? 0,
    row: range.r0,
    col: range.c0,
    range,
    value: change.value,
  };
}
