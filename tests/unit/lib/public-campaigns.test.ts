import { describe, expect, it } from "vitest";

import { siteOrigin } from "@/lib/app-config";
import type { FeedCampaign } from "@/lib/feed";
import { campaignsByCity, citySlug, compensationLabel, jobPostingJsonLd } from "@/lib/public-campaigns";
import { jsonLd } from "@/lib/seo";

const campaign = (over: Partial<FeedCampaign> = {}): FeedCampaign => ({
  id: "0b9f7c1e-1a2b-4c3d-8e4f-5a6b7c8d9e0f", businessId: "b1", title: "Spring menu", description: "Try our <new> menu & tell people",
  contentTypes: ["Post", "Story"], compensationType: "paid_product", compensationDetails: "$100 + dinner", creatorsNeeded: 2,
  deadline: "2027-06-01", photoUrls: [], referenceDocUrl: null, referenceDocName: null, status: "live", interestedCount: 0,
  createdAt: "2026-12-01T10:00:00Z", brandName: "Bloom Cafe", logoUrl: null, industry: "Food & Beverage", city: "Toronto", ...over,
});

describe("siteOrigin", () => {
  it("never lets Google see a vercel.app address", () => {
    expect(siteOrigin("https://i-tender-dun.vercel.app/")).toBe("https://www.getscout.now");
    expect(siteOrigin(undefined)).toBe("https://www.getscout.now");
  });
  it("keeps real and local addresses, without a trailing slash", () => {
    expect(siteOrigin("https://www.getscout.now/")).toBe("https://www.getscout.now");
    expect(siteOrigin("http://localhost:3000")).toBe("http://localhost:3000");
    expect(siteOrigin("getscout.now")).toBe("https://getscout.now");
  });
});

describe("city pages", () => {
  it("makes readable slugs", () => {
    expect(citySlug("St. John's")).toBe("st-johns");
    expect(citySlug("Montréal")).toBe("montreal");
    expect(citySlug("Quebec City")).toBe("quebec-city");
  });
  it("only lists known cities that have campaigns", () => {
    const byCity = campaignsByCity([campaign(), campaign({ id: "2", city: "toronto " }), campaign({ id: "3", city: null }), campaign({ id: "4", city: "Ottawa" }), campaign({ id: "5", city: "Mississsauga" })]);
    expect([...byCity.keys()]).toEqual(["toronto", "ottawa"]);
    expect(byCity.get("toronto")).toMatchObject({ city: "Toronto" });
    expect(byCity.get("toronto")!.campaigns).toHaveLength(2);
  });
});

describe("JobPosting structured data", () => {
  it("describes the campaign as a local contract role with an end date", () => {
    const data = jobPostingJsonLd(campaign());
    expect(data).toMatchObject({
      "@type": "JobPosting",
      employmentType: "CONTRACTOR",
      validThrough: "2027-06-01T23:59:59",
      datePosted: "2026-12-01T10:00:00Z",
      hiringOrganization: { name: "Bloom Cafe" },
      jobLocation: { address: { addressLocality: "Toronto", addressCountry: "CA" } },
    });
    expect(data.url).toMatch(/\/discover-campaigns\/0b9f7c1e/);
    expect(data.description).toContain("Try our &lt;new&gt; menu &amp; tell people");
    expect(data.description).toContain("Compensation: Paid + Product: $100 + dinner.");
  });
  it("falls back to remote within Canada without a city", () => {
    expect(jobPostingJsonLd(campaign({ city: null }))).toMatchObject({ jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { name: "Canada" } });
  });
  it("can't break out of its script tag", () => {
    expect(jsonLd({ a: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
  it("labels compensation", () => {
    expect(compensationLabel(campaign({ compensationType: "negotiable", compensationDetails: null }))).toBe("Negotiable");
  });
});
