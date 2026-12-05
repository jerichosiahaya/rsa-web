import { describe, expect, it } from "vitest";
import { kilometer, optionalDate, phone, time } from "./validation";

describe("validation", () => {
  it("parses formatted kilometer readings", () => {
    expect(kilometer.parse("12,345 KM")).toBe(12345);
    expect(kilometer.safeParse("").success).toBe(false);
  });
  it("validates phone and time", () => {
    expect(phone.safeParse("+6281381669200").success).toBe(true);
    expect(phone.safeParse("x' OR 1=1 --").success).toBe(false);
    expect(time.safeParse("23:59").success).toBe(true);
    expect(time.safeParse("24:00").success).toBe(false);
  });
  it("treats empty optional dates as null", () => {
    expect(optionalDate("d").parse("")).toBeNull();
    expect(optionalDate("d").safeParse("2023-02-30").success).toBe(false);
  });
});
