import { describe, it, expect } from "vitest";
import {
  audienceCookieName,
  getAudienceCookieValue,
  getSelectedAudience,
  isAudience,
  parseAudienceCookie,
} from "@/lib/audience";

describe("isAudience / getSelectedAudience", () => {
  it("accepts only creator and business", () => {
    expect(isAudience("creator")).toBe(true);
    expect(isAudience("business")).toBe(true);
    expect(isAudience("Creator")).toBe(false);
    expect(isAudience(undefined)).toBe(false);
    expect(getSelectedAudience("nope")).toBeNull();
    expect(getSelectedAudience("business")).toBe("business");
  });
});

describe("getAudienceCookieValue", () => {
  it("writes a long-lived, site-wide, lax cookie", () => {
    const value = getAudienceCookieValue("business");
    expect(value).toMatch(new RegExp(`^${audienceCookieName}=business;`));
    expect(value).toContain("path=/");
    expect(value).toContain("max-age=31536000");
    expect(value).toContain("samesite=lax");
  });
});

describe("parseAudienceCookie", () => {
  it("returns null when the cookie is missing", () => {
    expect(parseAudienceCookie("")).toBeNull();
    expect(parseAudienceCookie("other=1; foo=bar")).toBeNull();
  });

  it("reads the audience among other cookies, with or without spaces", () => {
    expect(parseAudienceCookie(`a=1; ${audienceCookieName}=business; b=2`)).toBe("business");
    expect(parseAudienceCookie(`a=1;${audienceCookieName}=creator`)).toBe("creator");
  });

  it("rejects invalid values", () => {
    expect(parseAudienceCookie(`${audienceCookieName}=admin`)).toBeNull();
  });

  it("does not match cookies whose name merely ends with the audience cookie name", () => {
    expect(parseAudienceCookie(`x${audienceCookieName}=business`)).toBeNull();
  });

  it("round-trips with getAudienceCookieValue", () => {
    const pair = getAudienceCookieValue("creator").split(";")[0];
    expect(parseAudienceCookie(pair)).toBe("creator");
  });
});
