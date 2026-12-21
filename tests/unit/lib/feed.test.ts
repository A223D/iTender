import { describe, it, expect } from "vitest";

import {
  availableCategories,
  compensationText,
  deadlineText,
  filterByCategory,
  isForYou,
  rankFeed,
  todayISODate,
  toFeedCampaign,
  type FeedCampaign,
} from "@/lib/feed";

const c = (id: string, industry: string | null, createdAt: string): FeedCampaign => ({
  ...toFeedCampaign({ id, business_id: "b", created_at: createdAt, owner: { business_profiles: { industry } } }),
});

describe("toFeedCampaign", () => {
  it("flattens the owner → business_profiles join (object or array)", () => {
    const row = {
      id: "c1",
      business_id: "b1",
      title: "  Spring drop ",
      content_types: ["Post", 3],
      compensation_type: "paid",
      deadline: "2026-12-31",
      photo_urls: ["https://x/1.jpg"],
      created_at: "2026-12-01T00:00:00Z",
      owner: [{ name: "Owner", city: "Toronto", business_profiles: [{ brand_name: "Bloom", logo_url: "l", industry: "Food & Beverage" }] }],
    };
    expect(toFeedCampaign(row)).toMatchObject({
      id: "c1",
      businessId: "b1",
      title: "Spring drop",
      contentTypes: ["Post"],
      brandName: "Bloom",
      logoUrl: "l",
      industry: "Food & Beverage",
      city: "Toronto",
      creatorsNeeded: 1,
    });
  });

  it("falls back to the owner name, then a generic label", () => {
    expect(toFeedCampaign({ id: "1", business_id: "b", owner: { name: "Owner" } }).brandName).toBe("Owner");
    expect(toFeedCampaign({ id: "1", business_id: "b" }).brandName).toBe("A local business");
    expect(toFeedCampaign({ id: "1", business_id: "b" }).title).toBe("Untitled campaign");
  });
});

describe("rankFeed", () => {
  const campaigns = [
    c("old-food", "Food & Beverage", "2026-12-01"),
    c("new-tech", "Tech & Electronics", "2026-12-10"),
    c("new-food", "Food & Beverage", "2026-12-09"),
    c("none", null, "2026-12-11"),
  ];

  it("puts the creator's categories first, newest first within each group", () => {
    expect(rankFeed(campaigns, { preferredCategories: ["Food & Beverage"] }).map((x) => x.id)).toEqual([
      "new-food",
      "old-food",
      "none",
      "new-tech",
    ]);
  });

  it("is newest-first when the creator has no categories", () => {
    expect(rankFeed(campaigns).map((x) => x.id)).toEqual(["none", "new-tech", "new-food", "old-food"]);
  });

  it("hides campaigns the creator already acted on", () => {
    expect(rankFeed(campaigns, { excludeIds: new Set(["new-food", "none"]) }).map((x) => x.id)).toEqual(["new-tech", "old-food"]);
  });
});

describe("category helpers", () => {
  const list = [c("a", "UGC", "1"), c("b", "Food & Beverage", "2"), c("d", "UGC", "3"), c("e", null, "4")];

  it("filters by category and lists categories that have campaigns", () => {
    expect(filterByCategory(list, "UGC").map((x) => x.id)).toEqual(["a", "d"]);
    expect(filterByCategory(list, null)).toHaveLength(4);
    expect(availableCategories(list)).toEqual(["UGC", "Food & Beverage"]);
  });

  it("tags campaigns that match the creator's categories", () => {
    expect(isForYou(list[0], ["UGC"])).toBe(true);
    expect(isForYou(list[3], ["UGC"])).toBe(false);
  });
});

describe("display helpers", () => {
  it.each([
    ["paid", "$200", "$200"],
    ["paid", null, "Paid"],
    ["paid_product", null, "Paid + Product"],
    ["both", null, "Paid + Product"],
    ["product", "Free dinner", "Product or Service"],
    ["free_meal", null, "Product or Service"],
    ["affiliate", null, "Affiliate"],
    ["negotiable", null, "Negotiable"],
    ["", null, "See details"],
  ])("compensationText(%j, %j) → %j", (type, details, expected) => {
    expect(compensationText(type, details)).toBe(expected);
  });

  it("formats days left", () => {
    expect(deadlineText(0)).toBe("Ends today");
    expect(deadlineText(1)).toBe("1 day left");
    expect(deadlineText(12)).toBe("12 days left");
  });

  it("formats today as YYYY-MM-DD", () => {
    expect(todayISODate(new Date("2026-12-21T23:00:00Z"))).toBe("2026-12-21");
  });
});
