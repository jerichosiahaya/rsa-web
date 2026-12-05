import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes cells and neutralises formulas", () => {
    expect(toCsv([["a", 'b"c', null, 5, "=HYPERLINK()", "+62812"]], { bom: true })).toBe(
      '﻿"a","b""c","","5","\'=HYPERLINK()","\'+62812"\r\n',
    );
  });
  it("returns an empty string for no rows", () => {
    expect(toCsv([])).toBe("");
  });
});
