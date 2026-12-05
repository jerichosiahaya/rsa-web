type Cell = string | number | null | undefined;

/**
 * Serialises rows to CSV. Cells are quoted, and values starting with a
 * formula character are prefixed with ' so spreadsheets do not execute them.
 * Pass { bom: true } for the first chunk so Excel reads UTF-8 correctly.
 */
export function toCsv(rows: Cell[][], opts: { bom?: boolean } = {}): string {
  const cell = (v: Cell) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return (opts.bom ? "﻿" : "") + rows.map((r) => r.map(cell).join(",") + "\r\n").join("");
}
