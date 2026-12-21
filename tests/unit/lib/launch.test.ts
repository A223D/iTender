import { describe, it, expect } from "vitest";
import {
  BUSINESS_SIGN_IN_PATH,
  WAITLIST_SIGNUP_FORM_URL,
  canPublishCampaign,
  creatorWaitlistHref,
  getStartedHref,
  parseFlag,
  parseLaunchConfig,
  signupDestination,
  type LaunchConfig,
} from "@/lib/launch";

const OPEN: LaunchConfig = { appOpen: true, publishRequiresCoupon: false };
const WAITLIST_MODE: LaunchConfig = { appOpen: false, publishRequiresCoupon: false };
const COUPON_REQUIRED: LaunchConfig = { appOpen: true, publishRequiresCoupon: true };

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
    expect(parseLaunchConfig({})).toEqual({ appOpen: false, publishRequiresCoupon: false });
  });

  it("reads both flags independently", () => {
    expect(parseLaunchConfig({ appOpen: "true" })).toEqual({ appOpen: true, publishRequiresCoupon: false });
    expect(parseLaunchConfig({ publishRequiresCoupon: "1" })).toEqual({ appOpen: false, publishRequiresCoupon: true });
  });
});

describe("getStartedHref", () => {
  it("sends businesses to sign-in when the app is open", () => {
    expect(getStartedHref("business", OPEN)).toBe(BUSINESS_SIGN_IN_PATH);
  });

  it("keeps businesses on the waitlist in waitlist mode", () => {
    expect(getStartedHref("business", WAITLIST_MODE)).toBe("/waitlist?role=business");
  });

  it("always sends creators to the waitlist", () => {
    expect(getStartedHref("creator", OPEN)).toBe("/waitlist?role=creator");
    expect(getStartedHref("creator", WAITLIST_MODE)).toBe("/waitlist?role=creator");
    expect(creatorWaitlistHref()).toBe("/waitlist?role=creator");
  });
});

describe("signupDestination", () => {
  it("is the business sign-in when open, the external form otherwise", () => {
    expect(signupDestination(OPEN)).toBe(BUSINESS_SIGN_IN_PATH);
    expect(signupDestination(WAITLIST_MODE)).toBe(WAITLIST_SIGNUP_FORM_URL);
  });
});

describe("canPublishCampaign", () => {
  it("allows publishing without a coupon when coupons are not required", () => {
    expect(canPublishCampaign({ status: "idle" }, OPEN)).toBe(true);
    expect(canPublishCampaign({ status: "invalid", message: "nope" }, OPEN)).toBe(true);
  });

  it("requires a valid 100% coupon when coupons are required", () => {
    expect(canPublishCampaign({ status: "idle" }, COUPON_REQUIRED)).toBe(false);
    expect(canPublishCampaign({ status: "validating" }, COUPON_REQUIRED)).toBe(false);
    expect(canPublishCampaign({ status: "invalid", message: "x" }, COUPON_REQUIRED)).toBe(false);
    expect(canPublishCampaign({ status: "valid", discount: 50 }, COUPON_REQUIRED)).toBe(false);
    expect(canPublishCampaign({ status: "valid", discount: 100 }, COUPON_REQUIRED)).toBe(true);
  });
});
