import { describe, expect, it } from "vitest";

import { analyticsUrl } from "@/lib/analytics";

const ID = "0b9f7c1e-1a2b-4c3d-8e4f-5a6b7c8d9e0f";

describe("analyticsUrl", () => {
  it("masks ids in page addresses", () => {
    expect(analyticsUrl(`https://www.getscout.now/creator/chats/${ID}`)).toBe("https://www.getscout.now/creator/chats/id");
  });
  it("drops query parameters except campaign tracking", () => {
    expect(analyticsUrl("https://www.getscout.now/login?error=x&utm_source=ig#top")).toBe("https://www.getscout.now/login?utm_source=ig");
  });
  it("leaves plain pages unchanged", () => {
    expect(analyticsUrl("https://www.getscout.now/")).toBe("https://www.getscout.now/");
  });
});
