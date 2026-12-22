import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ user: { id: "b1" } as { id: string } | null, profile: { user_id: "b1" } as unknown, requires: true }));
const rpc = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ cookies: vi.fn().mockResolvedValue({}) }));
vi.mock("@/utils/supabase/server", () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: state.user } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.profile }) }) }) }),
  }),
}));
vi.mock("@/utils/supabase/service", () => ({ createServiceClient: () => ({ rpc }) }));
vi.mock("@/lib/launch", () => ({ launchConfig: { get publishRequiresCoupon() { return state.requires; } } }));

import { POST } from "@/app/api/campaigns/publish/route";
import { campaignFields } from "@/lib/campaign-publish";

const campaign = { title: " Spring ", description: "d", compensation_type: "paid", deadline: "2027-06-01", creators_needed: "3", content_types: ["Post", 4], business_id: "someone-else", status: "draft" };
const call = (body: unknown) => POST(new Request("http://localhost/api/campaigns/publish", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/campaigns/publish", () => {
  beforeEach(() => {
    Object.assign(state, { user: { id: "b1" }, profile: { user_id: "b1" }, requires: true });
    rpc.mockReset().mockResolvedValue({ data: "new-id", error: null });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("publishes for the signed-in business only, passing the coupon rule from the settings", async () => {
    const res = await call({ campaign, couponCode: "LAUNCH100" });
    expect(await res.json()).toEqual({ id: "new-id" });
    expect(rpc).toHaveBeenCalledWith("publish_campaign", {
      p_business: "b1",
      p_fields: { title: "Spring", description: "d", compensation_type: "paid", deadline: "2027-06-01", creators_needed: 3, content_types: ["Post"] },
      p_coupon: "LAUNCH100",
      p_require_coupon: true,
    });
  });

  it("says so when the coupon is refused", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "coupon_invalid" } });
    const res = await call({ campaign, couponCode: "NOPE" });
    expect(res.status).toBe(402);
    expect((await res.json()).error).toMatch(/coupon code is no longer valid/);
  });

  it("refuses signed-out users, creators and incomplete campaigns", async () => {
    state.user = null;
    expect((await call({ campaign })).status).toBe(401);
    state.user = { id: "c1" };
    state.profile = null;
    expect((await call({ campaign })).status).toBe(403);
    state.profile = { user_id: "c1" };
    expect((await call({ campaign: { ...campaign, deadline: "soon" } })).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("keeps only fields a business may set", () => {
    expect(campaignFields({ ...campaign, coupon_code: "FREE", interested_count: 99 })).not.toHaveProperty("coupon_code");
    expect(campaignFields(null)).toBeNull();
  });
});
