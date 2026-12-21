import type { Audience } from "@/lib/audience";

/**
 * Launch settings: which side of Scout is open to the public, and whether
 * publishing a campaign needs a coupon.
 *
 * Set in the environment (.env.local / hosting dashboard):
 *
 *   NEXT_PUBLIC_APP_OPEN=true                  Businesses can sign up. Off = business waitlist.
 *   NEXT_PUBLIC_CREATORS_OPEN=true             Creators can sign up. Off = creator waitlist.
 *   NEXT_PUBLIC_PUBLISH_REQUIRES_COUPON=true   Require a 100% coupon to publish. Off = free.
 *
 * NEXT_PUBLIC_* values are baked in at build time: redeploy after changing them.
 */

export type LaunchConfig = {
  /** Businesses can sign up and use the app from the public site. */
  appOpen: boolean;
  /** Creators can sign up and use the creator portal. */
  creatorsOpen: boolean;
  /** Publishing a campaign needs a valid 100% coupon (payments are not built yet). */
  publishRequiresCoupon: boolean;
};

/** External form used for sign-ups while the app is in waitlist mode. */
export const WAITLIST_SIGNUP_FORM_URL = "https://forms.gle/c4udK1WJFdwHa4Dy7";

export const SIGN_IN_PATH = "/login";
/** @deprecated use SIGN_IN_PATH */
export const BUSINESS_SIGN_IN_PATH = SIGN_IN_PATH;

export function parseFlag(value: string | undefined): boolean {
  return ["true", "1", "yes", "on"].includes((value ?? "").trim().toLowerCase());
}

export function parseLaunchConfig(raw: { appOpen?: string; creatorsOpen?: string; publishRequiresCoupon?: string }): LaunchConfig {
  return {
    appOpen: parseFlag(raw.appOpen),
    creatorsOpen: parseFlag(raw.creatorsOpen),
    publishRequiresCoupon: parseFlag(raw.publishRequiresCoupon),
  };
}

// Each variable must be referenced literally so Next.js can inline it into client bundles.
export const launchConfig: LaunchConfig = parseLaunchConfig({
  appOpen: process.env.NEXT_PUBLIC_APP_OPEN,
  creatorsOpen: process.env.NEXT_PUBLIC_CREATORS_OPEN,
  publishRequiresCoupon: process.env.NEXT_PUBLIC_PUBLISH_REQUIRES_COUPON,
});

/** Whether this audience can sign up right now. */
export function isAudienceOpen(audience: Audience, config: LaunchConfig = launchConfig): boolean {
  return audience === "creator" ? config.creatorsOpen : config.appOpen;
}

/** Sign-up page with the role preselected. */
export function signUpHref(audience: Audience): string {
  return `${SIGN_IN_PATH}?role=${audience}`;
}

export function creatorWaitlistHref() {
  return "/waitlist?role=creator";
}

/** Where a "Get started / Join" call to action should take this audience. */
export function getStartedHref(audience: Audience, config: LaunchConfig = launchConfig): string {
  return isAudienceOpen(audience, config) ? signUpHref(audience) : `/waitlist?role=${audience}`;
}

/** Where "Log in" buttons go: sign-in when anyone can use the app, else the business waitlist. */
export function signInHref(config: LaunchConfig = launchConfig): string {
  return config.appOpen || config.creatorsOpen ? SIGN_IN_PATH : "/waitlist?role=business";
}

/** Where /signup sends people. */
export function signupDestination(config: LaunchConfig = launchConfig): string {
  return config.appOpen || config.creatorsOpen ? SIGN_IN_PATH : WAITLIST_SIGNUP_FORM_URL;
}

/** Roles still collecting a waitlist (both open = the waitlist is retired). */
export function waitlistAudiences(config: LaunchConfig = launchConfig): Audience[] {
  return (["creator", "business"] as Audience[]).filter((a) => !isAudienceOpen(a, config));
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
