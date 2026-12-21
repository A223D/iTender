import { NextResponse } from "next/server";

import { sendDueEmails } from "@/lib/email-notices";

/** Seconds. Enough for MAX_PER_RUN emails; 60 is allowed on every Vercel plan. */
export const maxDuration = 60;

/**
 * Called every 5 minutes by the Supabase job `scout-email-notices`
 * (supabase/migrations/20261221140000_grouped_emails.sql).
 */
export async function POST(request: Request) {
  const secret = request.headers.get("x-webhook-secret");
  if (!secret || secret !== process.env.SUPABASE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await sendDueEmails();
  return NextResponse.json(result, { status: result.failed ? 500 : 200 });
}
