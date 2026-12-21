import { describe, it, expect, vi, beforeEach } from "vitest";

const send = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

import { sendApplicationsEmail, sendMatchEmail, sendMessageEmail, sendWelcomeEmail } from "@/lib/email";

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

  it("groups applicants into one readable email", async () => {
    const mail = async (campaigns: { title: string; names: string[] }[]) => {
      await sendApplicationsEmail({ to: "b@example.com", campaigns, url: "https://x" });
      return send.mock.calls.at(-1)![0];
    };
    const one = await mail([{ title: "Spring", names: ["Maya Okafor"] }]);
    expect(one.subject).toBe('Maya Okafor applied to "Spring"');
    const many = await mail([{ title: "Spring", names: ["Maya", "Sam", "Ada", "Lee"] }]);
    expect(many.subject).toBe('4 new applicants for "Spring"');
    expect(many.text).toContain('Maya, Sam and 2 more applied to "Spring".');
    const mixed = await mail([{ title: "Spring", names: ["Maya", "Sam"] }, { title: "Summer", names: ["Ada"] }]);
    expect(mixed.subject).toBe("3 new applicants on Scout");
    expect(mixed.text).toContain('Maya and Sam applied to "Spring".');
    expect(mixed.text).toContain('Ada applied to "Summer".');
  });

  it("says how many messages are waiting", async () => {
    await sendMessageEmail(message);
    await sendMessageEmail({ ...message, unreadCount: 3, idempotencyKey: "k" });
    expect(send.mock.calls.map(([m]) => m.subject)).toEqual(["Bloom sent you a message", "Bloom sent you 3 messages"]);
    expect(send.mock.calls[1][1]).toEqual({ idempotencyKey: "k" });
  });

  it("treats an email already sent under the same key as sent", async () => {
    send.mockResolvedValue({ data: null, error: { name: "invalid_idempotent_request", message: "different payload" } });
    await expect(sendMessageEmail(message)).resolves.toBeUndefined();
  });
});
