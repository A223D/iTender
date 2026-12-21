import { describe, it, expect, vi, beforeEach } from "vitest";

const send = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

import { sendApplicationEmail, sendMatchEmail, sendMessageEmail, sendWelcomeEmail } from "@/lib/email";

const match = { to: "maya@example.com", businessName: "Bloom", campaignTitle: "Spring", chatUrl: "https://x/creator/chats/1" };
const message = { to: "a@example.com", senderName: "Bloom", messagePreview: "Hi", chatUrl: "https://x" };

describe("transactional email", () => {
  beforeEach(() => {
    send.mockReset().mockResolvedValue({ data: { id: "1" }, error: null });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("fails loudly when Resend refuses an email (it returns the error, it doesn't throw)", async () => {
    send.mockResolvedValue({ data: null, error: { name: "validation_error", message: "domain is not verified" } });
    await expect(sendMatchEmail(match)).rejects.toThrow(/not verified/);
  });

  it("emails creators as Scout, not as the business product", async () => {
    await sendMatchEmail(match);
    await sendWelcomeEmail("maya@example.com", undefined, "creator");
    await sendMessageEmail({ ...message, recipientRole: "creator" });
    for (const [mail] of send.mock.calls) {
      expect(mail.from).toMatch(/^Scout </);
      expect(mail.subject).not.toMatch(/for Business/);
    }
  });

  it("names the creator in the application email", async () => {
    await sendApplicationEmail({ to: "b@example.com", creatorName: "Maya Okafor", campaignTitle: "Spring", dashboardUrl: "https://x" });
    expect(send.mock.calls[0][0].text).toContain("Maya Okafor");
  });
});
