import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { campaignFields } from "@/lib/campaign-publish";
import { launchConfig } from "@/lib/launch";
import { createClient } from "@/utils/supabase/server";
import { createServiceClient } from "@/utils/supabase/service";

/**
 * The only way to publish a campaign: the database refuses campaigns saved any
 * other way. When NEXT_PUBLIC_PUBLISH_REQUIRES_COUPON is on, a 100% coupon is
 * checked and spent in the same transaction (publish_campaign in
 * supabase/migrations/20261221150000_coupon_paywall.sql).
 */
export async function POST(request: Request) {
  const supabase = createClient(await cookies());
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const [{ data: profile }, body] = await Promise.all([
    supabase.from("business_profiles").select("user_id").eq("user_id", user.id).maybeSingle(),
    request.json().catch(() => null),
  ]);
  if (!profile) return NextResponse.json({ error: "Only businesses can publish campaigns." }, { status: 403 });

  const fields = campaignFields(body?.campaign);
  if (!fields) return NextResponse.json({ error: "Some campaign details are missing." }, { status: 400 });

  const { data: id, error } = await createServiceClient().rpc("publish_campaign", {
    p_business: user.id,
    p_fields: fields,
    p_coupon: typeof body?.couponCode === "string" ? body.couponCode : null,
    p_require_coupon: launchConfig.publishRequiresCoupon,
  });

  if (error) {
    if (error.message.includes("coupon_invalid")) {
      return NextResponse.json({ error: "That coupon code is no longer valid. Check it and try again." }, { status: 402 });
    }
    console.error("[campaigns/publish] failed:", error.code, error.message);
    return NextResponse.json({ error: "Something went wrong creating your campaign. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ id });
}
