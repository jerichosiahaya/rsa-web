import { describe, expect, it } from "vitest";
import { whatsappReminderUrl } from "./whatsapp";

describe("whatsappReminderUrl", () => {
  it("normalises phone numbers and encodes the message", () => {
    const url = whatsappReminderUrl({ phone: "+62 821-9970-1234", name: "A & B", plateNumber: "PA 1 X", dealerName: "D" });
    expect(url).toMatch(/^https:\/\/wa\.me\/6282199701234\?text=/);
    expect(url).toContain(encodeURIComponent("A & B"));
  });
  it("returns null without a valid phone number", () => {
    expect(whatsappReminderUrl({ phone: " ", name: "", plateNumber: "", dealerName: "D" })).toBeNull();
  });
});
