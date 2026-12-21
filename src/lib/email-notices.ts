import { APP_URL } from "@/lib/app-config";
import { chatPathFor } from "@/lib/collab";
import { sendApplicationsEmail, sendMessageEmail } from "@/lib/email";
import { realName } from "@/lib/person-name";
import type { Role } from "@/lib/roles";
import { createServiceClient } from "@/utils/supabase/service";

/** Kept low enough to finish within the route's time limit; the rest go out on the next run. */
export const MAX_PER_RUN = 40;
/** Resend accepts 2 requests per second. */
const PAUSE_MS = 600;

type DueMessages = {
  match_id: string;
  recipient_id: string;
  recipient_email: string | null;
  recipient_role: Role;
  sender_name: string | null;
  sender_email: string | null;
  sender_brand: string | null;
  unread_count: number;
  latest_content: string | null;
  first_unread_at: string;
  latest_unread_at: string;
};

type DueApplications = {
  business_id: string;
  business_email: string | null;
  applicants: { name: string | null; email: string | null; campaign_id: string; campaign_title: string | null }[];
  first_at: string;
  latest_at: string;
};

type Notice = {
  user_id: string;
  kind: "messages" | "applications";
  ref_id: string;
  covered_until: string;
  send: () => Promise<void>;
};

function messageNotice(row: DueMessages): Notice {
  return {
    user_id: row.recipient_id,
    kind: "messages",
    ref_id: row.match_id,
    covered_until: row.latest_unread_at,
    send: () =>
      sendMessageEmail({
        to: row.recipient_email!,
        senderName:
          row.sender_brand?.trim() ||
          realName(row.sender_name, row.sender_email, row.recipient_role === "creator" ? "A business" : "A creator"),
        messagePreview: row.latest_content ?? "",
        unreadCount: Number(row.unread_count),
        recipientRole: row.recipient_role,
        chatUrl: `${APP_URL}${chatPathFor(row.recipient_role, row.match_id)}`,
        idempotencyKey: `messages/${row.match_id}/${row.recipient_id}/${row.first_unread_at}`,
      }),
  };
}

function applicationsNotice(row: DueApplications): Notice {
  const campaigns = new Map<string, { title: string; names: string[] }>();
  for (const a of row.applicants) {
    const campaign = campaigns.get(a.campaign_id) ?? { title: a.campaign_title?.trim() || "your campaign", names: [] };
    campaign.names.push(realName(a.name, a.email, "A creator"));
    campaigns.set(a.campaign_id, campaign);
  }
  const ids = [...campaigns.keys()];
  return {
    user_id: row.business_id,
    kind: "applications",
    ref_id: row.business_id,
    covered_until: row.latest_at,
    send: () =>
      sendApplicationsEmail({
        to: row.business_email!,
        campaigns: [...campaigns.values()],
        url: `${APP_URL}${ids.length === 1 ? `/campaigns/${ids[0]}` : "/dashboard"}`,
        idempotencyKey: `applications/${row.business_id}/${row.first_at}`,
      }),
  };
}

/**
 * Sends every email that is due. The database decides what is due; this only
 * writes and records it. A refused email isn't recorded, so the next run
 * retries it, and the idempotency key stops Resend from sending one twice.
 */
export async function sendDueEmails({ pauseMs = PAUSE_MS } = {}): Promise<{ sent: number; failed: number }> {
  // Service-role client: server-side only, never exposed to browser
  const supabase = createServiceClient();

  const [messages, applications] = await Promise.all([
    supabase.rpc("due_message_emails"),
    supabase.rpc("due_application_emails"),
  ]);

  let sent = 0;
  let failed = 0;
  for (const { error } of [messages, applications]) {
    if (!error) continue;
    console.error("[email-notices] lookup failed:", error.message);
    failed++;
  }

  const notices = [
    ...((messages.data ?? []) as DueMessages[]).filter((r) => r.recipient_email).map(messageNotice),
    ...((applications.data ?? []) as DueApplications[]).filter((r) => r.business_email).map(applicationsNotice),
  ].slice(0, MAX_PER_RUN);

  for (const [i, { send, ...record }] of notices.entries()) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, pauseMs));
    try {
      await send();
      const { error } = await supabase.from("email_notices").upsert({ ...record, sent_at: new Date().toISOString() });
      if (error) throw new Error(`sent but not recorded: ${error.message}`);
      sent++;
    } catch (error) {
      console.error(`[email-notices] ${record.kind} email failed:`, error);
      failed++;
    }
  }

  return { sent, failed };
}
