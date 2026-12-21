import type { Audience } from "@/lib/audience";

/**
 * Launch settings: decide whether the business app is open to the public and
 * whether publishing a campaign needs a coupon.
 *
 * Set in the environment (.env.local / hosting dashboard):
 *
 *   NEXT_PUBLIC_APP_OPEN=true                  Business CTAs go to sign-in. Off = waitlist mode.
 *   NEXT_PUBLIC_PUBLISH_REQUIRES_COUPON=true   Require a 100% coupon to publish. Off = free.
 *
 * NEXT_PUBLIC_* values are baked in at build time: redeploy after changing them.
 * Creators always go to the waitlist until the creator app launches.
 */

export type LaunchConfig = {
  /** Businesses can sign up and use the app from the public site. */
  appOpen: boolean;
  /** Publishing a campaign needs a valid 100% coupon (payments are not built yet). */
  publishRequiresCoupon: boolean;
};

/** External form used for sign-ups while the app is in waitlist mode. */
export const WAITLIST_SIGNUP_FORM_URL = "https://forms.gle/c4udK1WJFdwHa4Dy7";

export const BUSINESS_SIGN_IN_PATH = "/login";

export function parseFlag(value: string | undefined): boolean {
  return ["true", "1", "yes", "on"].includes((value ?? "").trim().toLowerCase());
}

export function parseLaunchConfig(raw: { appOpen?: string; publishRequiresCoupon?: string }): LaunchConfig {
  return {
    appOpen: parseFlag(raw.appOpen),
    publishRequiresCoupon: parseFlag(raw.publishRequiresCoupon),
  };
}

// Each variable must be referenced literally so Next.js can inline it into client bundles.
export const launchConfig: LaunchConfig = parseLaunchConfig({
  appOpen: process.env.NEXT_PUBLIC_APP_OPEN,
  publishRequiresCoupon: process.env.NEXT_PUBLIC_PUBLISH_REQUIRES_COUPON,
});

export function creatorWaitlistHref() {
  return "/waitlist?role=creator";
}

/** Where a "Get started / Join" call to action should take this audience. */
export function getStartedHref(audience: Audience, config: LaunchConfig = launchConfig): string {
  if (audience === "business" && config.appOpen) return BUSINESS_SIGN_IN_PATH;
  return `/waitlist?role=${audience}`;
}

/** Where /signup sends people. */
export function signupDestination(config: LaunchConfig = launchConfig): string {
  return config.appOpen ? BUSINESS_SIGN_IN_PATH : WAITLIST_SIGNUP_FORM_URL;
}

export type CouponCheck =
  | { status: "idle" | "validating" }
  | { status: "invalid"; message: string }
  | { status: "valid"; discount: number };

/** Whether the campaign builder may publish, given the launch settings and the applied coupon. */
export function canPublishCampaign(coupon: CouponCheck, config: LaunchConfig = launchConfig): boolean {
  if (!config.publishRequiresCoupon) return true;
  return coupon.status === "valid" && coupon.discount === 100;
}
