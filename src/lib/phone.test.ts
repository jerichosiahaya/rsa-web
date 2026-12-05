import { describe, expect, it } from "vitest";
import { formatPhone, normalizePhone } from "./phone";

describe("phone", () => {
  it("normalises local and international formats", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhone("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizePhone("123")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });
  it("formats for display", () => {
    expect(formatPhone("6281234567890")).toBe("+62 812-3456-7890");
    expect(formatPhone(null)).toBe("-");
  });
});
