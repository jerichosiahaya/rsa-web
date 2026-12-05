import { describe, expect, it } from "vitest";
import { kilometer, optionalDate, parse, phone, time } from "./validation";

describe("validation", () => {
  it("parses formatted kilometer readings", () => {
    expect(kilometer.parse("12,345 KM")).toBe(12345);
    expect(kilometer.parse(500)).toBe(500);
    expect(kilometer.safeParse("").success).toBe(false);
  });
  it("normalises phones and validates time", () => {
    expect(phone.parse("0813 8166 9200")).toBe("6281381669200");
    expect(phone.safeParse("x' OR 1=1 --").success).toBe(false);
    expect(time.parse("09:30")).toBe("09:30:00");
    expect(time.safeParse("24:00").success).toBe(false);
  });
  it("treats empty optional dates as null", () => {
    expect(optionalDate("d").parse("")).toBeNull();
    expect(optionalDate("d").parse(undefined)).toBeNull();
    expect(optionalDate("d").safeParse("2023-02-30").success).toBe(false);
  });
  it("throws user-facing errors", () => {
    expect(() => parse(phone, "1")).toThrow(/Nomor telepon/);
  });
});
