import { describe, it, expect } from "vitest";
import {
  SIGN_IN_PATH,
  WAITLIST_SIGNUP_FORM_URL,
  canPublishCampaign,
  creatorWaitlistHref,
  getStartedHref,
  isAudienceOpen,
  parseFlag,
  parseLaunchConfig,
  signInHref,
  signUpHref,
  signupDestination,
  waitlistAudiences,
  type LaunchConfig,
} from "@/lib/launch";

const ALL_OPEN: LaunchConfig = { appOpen: true, creatorsOpen: true, publishRequiresCoupon: false };
const BUSINESS_ONLY: LaunchConfig = { appOpen: true, creatorsOpen: false, publishRequiresCoupon: false };
const CREATORS_ONLY: LaunchConfig = { appOpen: false, creatorsOpen: true, publishRequiresCoupon: false };
const WAITLIST_MODE: LaunchConfig = { appOpen: false, creatorsOpen: false, publishRequiresCoupon: false };
const COUPON_REQUIRED: LaunchConfig = { ...ALL_OPEN, publishRequiresCoupon: true };

describe("parseFlag", () => {
  it.each(["true", "TRUE", " 1 ", "yes", "on"])("treats %j as on", (value) => {
    expect(parseFlag(value)).toBe(true);
  });

  it.each([undefined, "", "false", "0", "no", "off", "maybe"])("treats %j as off", (value) => {
    expect(parseFlag(value)).toBe(false);
  });
});

describe("parseLaunchConfig", () => {
  it("defaults to waitlist mode with free publishing when nothing is set", () => {
    expect(parseLaunchConfig({})).toEqual(WAITLIST_MODE);
  });

  it("reads each flag independently", () => {
    expect(parseLaunchConfig({ appOpen: "true" })).toEqual(BUSINESS_ONLY);
    expect(parseLaunchConfig({ creatorsOpen: "true" })).toEqual(CREATORS_ONLY);
    expect(parseLaunchConfig({ publishRequiresCoupon: "1" })).toEqual({ ...WAITLIST_MODE, publishRequiresCoupon: true });
  });
});

describe("getStartedHref", () => {
  it("sends open audiences to sign-up with their role preselected", () => {
    expect(getStartedHref("business", ALL_OPEN)).toBe("/login?role=business");
    expect(getStartedHref("creator", ALL_OPEN)).toBe("/login?role=creator");
    expect(signUpHref("creator")).toBe(`${SIGN_IN_PATH}?role=creator`);
  });

  it("keeps closed audiences on the waitlist", () => {
    expect(getStartedHref("creator", BUSINESS_ONLY)).toBe("/waitlist?role=creator");
    expect(getStartedHref("business", CREATORS_ONLY)).toBe("/waitlist?role=business");
    expect(getStartedHref("business", WAITLIST_MODE)).toBe("/waitlist?role=business");
    expect(creatorWaitlistHref()).toBe("/waitlist?role=creator");
  });

  it("isAudienceOpen follows the matching flag", () => {
    expect(isAudienceOpen("creator", CREATORS_ONLY)).toBe(true);
    expect(isAudienceOpen("business", CREATORS_ONLY)).toBe(false);
  });
});

describe("sign-in and /signup destinations", () => {
  it("go to sign-in when either side is open", () => {
    for (const config of [ALL_OPEN, BUSINESS_ONLY, CREATORS_ONLY]) {
      expect(signInHref(config)).toBe(SIGN_IN_PATH);
      expect(signupDestination(config)).toBe(SIGN_IN_PATH);
    }
  });

  it("fall back to the waitlist / external form in waitlist mode", () => {
    expect(signInHref(WAITLIST_MODE)).toBe("/waitlist?role=business");
    expect(signupDestination(WAITLIST_MODE)).toBe(WAITLIST_SIGNUP_FORM_URL);
  });
});

describe("waitlistAudiences", () => {
  it("lists only roles that are still closed", () => {
    expect(waitlistAudiences(ALL_OPEN)).toEqual([]);
    expect(waitlistAudiences(BUSINESS_ONLY)).toEqual(["creator"]);
    expect(waitlistAudiences(CREATORS_ONLY)).toEqual(["business"]);
    expect(waitlistAudiences(WAITLIST_MODE)).toEqual(["creator", "business"]);
  });
});

describe("canPublishCampaign", () => {
  it("allows publishing without a coupon when coupons are not required", () => {
    expect(canPublishCampaign({ status: "idle" }, ALL_OPEN)).toBe(true);
    expect(canPublishCampaign({ status: "invalid", message: "nope" }, ALL_OPEN)).toBe(true);
  });

  it("requires a valid 100% coupon when coupons are required", () => {
    expect(canPublishCampaign({ status: "idle" }, COUPON_REQUIRED)).toBe(false);
    expect(canPublishCampaign({ status: "validating" }, COUPON_REQUIRED)).toBe(false);
    expect(canPublishCampaign({ status: "invalid", message: "x" }, COUPON_REQUIRED)).toBe(false);
    expect(canPublishCampaign({ status: "valid", discount: 50 }, COUPON_REQUIRED)).toBe(false);
    expect(canPublishCampaign({ status: "valid", discount: 100 }, COUPON_REQUIRED)).toBe(true);
  });
});
