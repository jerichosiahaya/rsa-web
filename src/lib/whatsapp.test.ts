import { describe, expect, it } from "vitest";
import { whatsappReminderUrl } from "./whatsapp";

describe("whatsappReminderUrl", () => {
  it("normalises phone numbers and encodes the message", () => {
    const url = whatsappReminderUrl({ telepon: "+62 821-9970", nama: "A & B", noPolisi: "PA 1 X", dealerName: "D" });
    expect(url).toMatch(/^https:\/\/wa\.me\/628219970\?text=/);
    expect(url).toContain(encodeURIComponent("A & B"));
  });

  it("converts a leading 0 to 62", () => {
    expect(whatsappReminderUrl({ telepon: "0812", nama: "", noPolisi: "", dealerName: "D" })).toMatch(/wa\.me\/62812\?/);
  });

  it("returns null without a phone number", () => {
    expect(whatsappReminderUrl({ telepon: " ", nama: "", noPolisi: "", dealerName: "D" })).toBeNull();
  });
});
