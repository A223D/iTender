import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/utils/supabase/service", () => ({ createServiceClient: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendMessageEmail: vi.fn(), sendApplicationsEmail: vi.fn() }));

import { POST } from "@/app/api/cron/email-notices/route";
import { sendApplicationsEmail, sendMessageEmail } from "@/lib/email";
import { MAX_PER_RUN, sendDueEmails } from "@/lib/email-notices";
import { createServiceClient } from "@/utils/supabase/service";

const message = (over = {}) => ({
  match_id: "m1", recipient_id: "cr1", recipient_email: "maya@x.co", recipient_role: "creator",
  sender_name: "Owner", sender_email: "o@x.co", sender_brand: "Bloom Cafe", unread_count: 3, latest_content: "third",
  first_unread_at: "2026-12-21T10:00:00.123456+00:00", latest_unread_at: "2026-12-21T10:09:00.654321+00:00", ...over,
});
const applicant = (name: string, campaign = "c1") => ({ name, email: "maya.ok@x.co", campaign_id: campaign, campaign_title: `Title ${campaign}` });
const applications = (applicants: unknown[]) => ({ business_id: "b1", business_email: "o@x.co", applicants, first_at: "t1", latest_at: "t2" });

function database(due: { messages?: unknown[]; applications?: unknown[]; error?: { message: string } }) {
  const upsert = vi.fn().mockResolvedValue({ error: null });
  vi.mocked(createServiceClient).mockReturnValue({
    rpc: vi.fn(async (fn: string) => (due.error ? { data: null, error: due.error } : { data: (fn === "due_message_emails" ? due.messages : due.applications) ?? [], error: null })),
    from: vi.fn(() => ({ upsert })),
  } as never);
  return upsert;
}
const run = () => sendDueEmails({ pauseMs: 0 });

describe("sendDueEmails", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("sends one email per chat and records exactly what it covered", async () => {
    const upsert = database({ messages: [message()] });
    expect(await run()).toEqual({ sent: 1, failed: 0 });
    const mail = vi.mocked(sendMessageEmail).mock.calls[0][0];
    expect(mail).toMatchObject({ to: "maya@x.co", senderName: "Bloom Cafe", unreadCount: 3, messagePreview: "third", recipientRole: "creator" });
    expect(mail.chatUrl).toMatch(/\/creator\/chats\/m1$/);
    expect(upsert.mock.calls[0][0]).toMatchObject({ user_id: "cr1", kind: "messages", ref_id: "m1", covered_until: "2026-12-21T10:09:00.654321+00:00" });
  });

  it("never shows an email username, and links businesses to their own chat", async () => {
    database({ messages: [message({ recipient_role: "business", sender_brand: null, sender_name: "maya.ok", sender_email: "maya.ok@x.co" })] });
    await run();
    const mail = vi.mocked(sendMessageEmail).mock.calls[0][0];
    expect(mail.senderName).toBe("A creator");
    expect(mail.chatUrl).toMatch(/\/matches\/m1$/);
  });

  it("groups applicants by campaign; links to the campaign only when there is one", async () => {
    database({ applications: [applications([applicant("Maya"), applicant("maya.ok"), applicant("Sam", "c2")])] });
    await run();
    expect(vi.mocked(sendApplicationsEmail).mock.calls[0][0]).toMatchObject({
      campaigns: [{ title: "Title c1", names: ["Maya", "A creator"] }, { title: "Title c2", names: ["Sam"] }],
      url: expect.stringMatching(/\/dashboard$/),
    });
    database({ applications: [applications([applicant("Maya")])] });
    await run();
    expect(vi.mocked(sendApplicationsEmail).mock.calls[1][0].url).toMatch(/\/campaigns\/c1$/);
  });

  it("doesn't record a refused email (so it is retried) and still sends the rest", async () => {
    const upsert = database({ messages: [message(), message({ match_id: "m2" })] });
    vi.mocked(sendMessageEmail).mockRejectedValueOnce(new Error("refused"));
    expect(await run()).toEqual({ sent: 1, failed: 1 });
    expect(upsert).toHaveBeenCalledOnce();
    expect(upsert.mock.calls[0][0].ref_id).toBe("m2");
  });

  it("caps each run", async () => {
    database({ messages: Array.from({ length: MAX_PER_RUN + 5 }, (_, i) => message({ match_id: `m${i}` })) });
    expect((await run()).sent).toBe(MAX_PER_RUN);
  });
});

describe("POST /api/cron/email-notices", () => {
  const call = (secret?: string) => POST(new Request("http://localhost/api/cron/email-notices", { method: "POST", headers: secret ? { "x-webhook-secret": secret } : {} }));
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("SUPABASE_WEBHOOK_SECRET", "s3cret");
  });

  it("requires the secret", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("wrong")).status).toBe(401);
    expect(createServiceClient).not.toHaveBeenCalled();
  });

  it("answers 200 when all is well and 500 when something failed", async () => {
    database({});
    expect((await call("s3cret")).status).toBe(200);
    database({ error: { message: "function not found" } });
    expect((await call("s3cret")).status).toBe(500);
  });
});
