import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes cells and neutralises formulas", () => {
    expect(toCsv([["a", 'b"c', null, 5, "=HYPERLINK()", "+62812"]])).toBe(
      '﻿"a","b""c","","5","\'=HYPERLINK()","\'+62812"\r\n',
    );
  });
});
