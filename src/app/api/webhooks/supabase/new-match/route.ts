import { NextResponse } from "next/server";

import { sendMatchEmail } from "@/lib/email";
import { createServiceClient } from "@/utils/supabase/service";
import { APP_URL } from "@/lib/app-config";
import { chatPathFor } from "@/lib/collab";

/**
 * Supabase DB webhook on `matches` INSERT (a business accepted a creator).
 * Emails the creator. Configure in Supabase: Database → Webhooks → table
 * `matches`, event INSERT, POST to /api/webhooks/supabase/new-match with the
 * `x-webhook-secret` header set to SUPABASE_WEBHOOK_SECRET.
 */
export async function POST(request: Request) {
  const secret = request.headers.get("x-webhook-secret");
  if (!secret || secret !== process.env.SUPABASE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  if (!payload?.record) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { id, campaign_id, creator_id, business_id } = payload.record;
  if (!id || !creator_id || !business_id) {
    return NextResponse.json({ ok: true });
  }

  const supabase = createServiceClient();

  const [creatorResult, brandResult, businessUserResult, campaignResult] = await Promise.all([
    supabase.from("users").select("email").eq("id", creator_id).single(),
    supabase.from("business_profiles").select("brand_name").eq("user_id", business_id).single(),
    supabase.from("users").select("name").eq("id", business_id).single(),
    campaign_id
      ? supabase.from("campaigns").select("title").eq("id", campaign_id).single()
      : Promise.resolve({ data: null }),
  ]);

  if (!creatorResult.data?.email) {
    console.error("[webhook/new-match] no email for creator:", creator_id);
    return NextResponse.json({ ok: true });
  }

  await sendMatchEmail({
    to: creatorResult.data.email,
    businessName: brandResult.data?.brand_name ?? businessUserResult.data?.name ?? "A business",
    campaignTitle: (campaignResult.data as { title?: string } | null)?.title ?? "",
    chatUrl: `${APP_URL}${chatPathFor("creator", id)}`,
  });

  return NextResponse.json({ ok: true });
}
