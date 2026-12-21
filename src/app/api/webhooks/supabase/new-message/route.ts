import { NextResponse } from "next/server";

import { sendMessageEmail } from "@/lib/email";
import { createServiceClient } from "@/utils/supabase/service";
import { APP_URL, MESSAGE_PREVIEW_MAX } from "@/lib/app-config";
import { chatPathFor, isPitchMessage } from "@/lib/collab";
import { realName } from "@/lib/person-name";

/**
 * Supabase DB webhook on `messages` INSERT. Emails the other participant:
 * creator → business, and business → creator.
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

  const { match_id, sender_id, content, created_at } = payload.record;

  if (!match_id || !sender_id) {
    return NextResponse.json({ ok: true });
  }

  // Service-role client: server-side only, never exposed to browser
  const supabase = createServiceClient();

  const { data: match } = await supabase
    .from("matches")
    .select("business_id, creator_id, created_at")
    .eq("id", match_id)
    .single();

  if (!match) {
    console.error("[webhook/new-message] match not found:", match_id);
    return NextResponse.json({ ok: true });
  }

  const fromCreator = sender_id === match.creator_id;
  const fromBusiness = sender_id === match.business_id;
  if (!fromCreator && !fromBusiness) {
    return NextResponse.json({ ok: true });
  }

  // Accepting a creator auto-posts their pitch; the business has just read it.
  if (isPitchMessage(created_at, match.created_at)) {
    return NextResponse.json({ ok: true });
  }

  const recipientId = fromCreator ? match.business_id : match.creator_id;

  const [recipientResult, senderResult, brandResult] = await Promise.all([
    supabase.from("users").select("email").eq("id", recipientId).single(),
    supabase.from("users").select("name, email").eq("id", sender_id).single(),
    fromBusiness
      ? supabase.from("business_profiles").select("brand_name").eq("user_id", sender_id).single()
      : Promise.resolve({ data: null }),
  ]);

  if (!recipientResult.data?.email) {
    console.error("[webhook/new-message] no email for recipient:", recipientId);
    return NextResponse.json({ ok: true });
  }

  const senderName =
    (brandResult.data as { brand_name?: string } | null)?.brand_name ??
    realName(senderResult.data?.name, senderResult.data?.email, fromCreator ? "A creator" : "A business");
  const preview = typeof content === "string"
    ? content.slice(0, MESSAGE_PREVIEW_MAX) + (content.length > MESSAGE_PREVIEW_MAX ? "…" : "")
    : "";

  await sendMessageEmail({
    to: recipientResult.data.email,
    senderName,
    messagePreview: preview,
    recipientRole: fromCreator ? "business" : "creator",
    chatUrl: `${APP_URL}${chatPathFor(fromCreator ? "business" : "creator", match_id)}`,
  });

  return NextResponse.json({ ok: true });
}
