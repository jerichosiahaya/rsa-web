import { describe, expect, it } from "vitest";
import { addMonths, daysBetween, displayDate, isIsoDate, suggestNextService, today } from "./dates";

describe("dates", () => {
  it("validates ISO dates", () => {
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2023-02-29")).toBe(false);
    expect(isIsoDate("29-02-2024")).toBe(false);
  });

  it("adds months with end-of-month clamping", () => {
    expect(addMonths("2024-01-15", 6)).toBe("2024-07-15");
    expect(addMonths("2024-08-31", 6)).toBe("2025-02-28");
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2024-11-30", 3)).toBe("2025-02-28");
  });

  it("counts days in both directions", () => {
    expect(daysBetween("2024-01-01", "2024-01-08")).toBe(7);
    expect(daysBetween("2024-01-08", "2024-01-01")).toBe(-7);
    expect(daysBetween("2024-03-30", "2024-03-31")).toBe(1);
  });

  it("formats for display", () => {
    expect(displayDate("2024-07-05")).toBe("5 Jul 2024");
    expect(displayDate("2024-07-05", { weekday: true })).toBe("Jumat, 5 Jul 2024");
    expect(displayDate(null)).toBe("-");
  });

  it("uses the business timezone for today", () => {
    // 2024-01-01 16:00 UTC is already 2024-01-02 in Jayapura (UTC+9).
    expect(today("Asia/Jayapura", new Date("2024-01-01T16:00:00Z"))).toBe("2024-01-02");
  });

  it("suggests the next service", () => {
    expect(suggestNextService("2024-01-10", null)).toBe("2024-02-10");
    expect(suggestNextService("2024-01-10", "2024-01-10")).toBe("2024-02-10");
    expect(suggestNextService("2024-01-10", "2024-03-01")).toBe("2024-09-01");
  });
});
