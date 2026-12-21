/**
 * Integration tests for Supabase webhook handlers:
 *   POST /api/webhooks/supabase/new-match
 *
 * These routes use the service-role Supabase client and send transactional
 * emails via Resend. Both are mocked at the module boundary.
 *
 * Skipped unless ALLOW_INTEGRATION_TESTS=true.
 */
import { describe, it, expect, vi, beforeEach, afterEach, afterAll } from "vitest";
import { qChain, makeRequest } from "./helpers/mock-builders";

vi.mock("@/utils/supabase/service", () => ({ createServiceClient: vi.fn() }));
vi.mock("@/lib/email", () => ({
  sendMatchEmail: vi.fn().mockResolvedValue(undefined),
}));

import { createServiceClient } from "@/utils/supabase/service";
import { sendMatchEmail } from "@/lib/email";
import { POST as newMatch } from "@/app/api/webhooks/supabase/new-match/route";

const mockedServiceClient = vi.mocked(createServiceClient);
const mockedSendMatchEmail = vi.mocked(sendMatchEmail);

const INTEGRATION = Boolean(process.env.ALLOW_INTEGRATION_TESTS);

const WEBHOOK_SECRET = "test-secret-xyz";

function withSecret(headers: Record<string, string> = {}) {
  return { "x-webhook-secret": WEBHOOK_SECRET, ...headers };
}

describe.skipIf(!INTEGRATION)("Integration: webhook handlers", () => {
  beforeEach(() => {
    process.env.SUPABASE_WEBHOOK_SECRET = WEBHOOK_SECRET;
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  afterAll(() => {
    delete process.env.SUPABASE_WEBHOOK_SECRET;
  });

  // ── new-match ──────────────────────────────────────────────────────────────
  describe("POST /webhooks/supabase/new-match", () => {
    function makeMatchReq(record: Record<string, unknown>, headers: Record<string, string> = withSecret()) {
      return makeRequest("http://localhost/api/webhooks/supabase/new-match", { body: { record }, headers });
    }

    it("returns 401 for a missing webhook secret", async () => {
      const res = await newMatch(makeMatchReq({}, {}));
      expect(res.status).toBe(401);
    });

    it("returns 400 when the payload has no record", async () => {
      const req = makeRequest("http://localhost/api/webhooks/supabase/new-match", { body: {}, headers: withSecret() });
      expect((await newMatch(req)).status).toBe(400);
    });

    it("emails the creator that a business accepted them, linking to the creator chat", async () => {
      mockedServiceClient.mockReturnValue({
        from: vi.fn()
          .mockReturnValueOnce(qChain({ data: { email: "maya@example.com" } })) // creator user
          .mockReturnValueOnce(qChain({ data: { brand_name: "Bloom Cafe" } })) // business profile
          .mockReturnValueOnce(qChain({ data: { name: "Owner" } })) // business user
          .mockReturnValueOnce(qChain({ data: { title: "Spring menu" } })), // campaign
      } as unknown as ReturnType<typeof createServiceClient>);

      const res = await newMatch(makeMatchReq({ id: "match-1", campaign_id: "c1", creator_id: "cr1", business_id: "b1" }));
      expect(res.status).toBe(200);
      expect(mockedSendMatchEmail).toHaveBeenCalledOnce();
      const call = mockedSendMatchEmail.mock.calls[0][0];
      expect(call).toMatchObject({ to: "maya@example.com", businessName: "Bloom Cafe", campaignTitle: "Spring menu" });
      expect(call.chatUrl).toMatch(/\/creator\/chats\/match-1$/);
    });

    it("skips the email when the creator has no email", async () => {
      mockedServiceClient.mockReturnValue({
        from: vi.fn().mockReturnValue(qChain({ data: null })),
      } as unknown as ReturnType<typeof createServiceClient>);

      const res = await newMatch(makeMatchReq({ id: "m", campaign_id: "c", creator_id: "cr", business_id: "b" }));
      expect(res.status).toBe(200);
      expect(mockedSendMatchEmail).not.toHaveBeenCalled();
    });
  });
});
