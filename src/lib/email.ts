import { Resend } from "resend";

import { APP_URL, MESSAGE_PREVIEW_MAX } from "@/lib/app-config";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_NAME = process.env.RESEND_FROM_NAME ?? "Scout for Business";
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL!;
const FROM = `${FROM_NAME} <${FROM_EMAIL}>`;
/** Creators shouldn't get mail from "Scout for Business". */
const CREATOR_FROM_NAME = "Scout";
const CREATOR_FROM = `${CREATOR_FROM_NAME} <${FROM_EMAIL}>`;
const APP_ORIGIN = APP_URL.replace(/\/$/, "");

type EmailAction = {
  label: string;
  href: string;
};

type EmailContent = {
  preheader: string;
  eyebrow: string;
  title: string;
  body: string[];
  action: EmailAction;
  note?: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(value: string) {
  return escapeHtml(value);
}

function absoluteUrl(path: string) {
  return `${APP_ORIGIN}${path}`;
}

function paragraph(text: string) {
  return `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#475569;">
      ${escapeHtml(text)}
    </p>
  `;
}

function textFallback(content: EmailContent) {
  return [
    content.title,
    "",
    ...content.body,
    "",
    `${content.action.label}: ${content.action.href}`,
    content.note ? ["", content.note] : [],
  ].flat().join("\n");
}

function renderEmail(content: EmailContent) {
  const safePreheader = escapeHtml(content.preheader);
  const safeEyebrow = escapeHtml(content.eyebrow);
  const safeTitle = escapeHtml(content.title);
  const safeActionLabel = escapeHtml(content.action.label);
  const safeActionHref = escapeAttr(content.action.href);
  const logoUrl = absoluteUrl("/logo-mark.png");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>${safeTitle}</title>
  </head>
  <body style="margin:0;padding:0;background:#fbf7ff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;line-height:1px;">
      ${safePreheader}
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fbf7ff;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;max-width:560px;">
            <tr>
              <td style="padding:0 0 14px;">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <img src="${escapeAttr(logoUrl)}" width="32" height="32" alt="Scout" style="display:block;border:0;border-radius:10px;">
                    </td>
                    <td style="vertical-align:middle;padding-left:10px;">
                      <div style="font-size:16px;font-weight:800;letter-spacing:-0.01em;color:#0f172a;">Scout</div>
                      <div style="font-size:12px;line-height:1.2;color:#64748b;">Creator partnerships, made clear</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="background:#fffffe;border:1px solid #ece7f3;border-radius:24px;box-shadow:0 18px 48px rgba(15,23,42,0.08);overflow:hidden;">
                <div style="height:6px;background:#0f172a;"></div>
                <div style="padding:34px 32px 30px;">
                  <div style="margin:0 0 14px;font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#0891b2;">
                    ${safeEyebrow}
                  </div>
                  <h1 style="margin:0 0 18px;font-size:28px;line-height:1.18;font-weight:800;letter-spacing:-0.03em;color:#0f172a;">
                    ${safeTitle}
                  </h1>
                  ${content.body.map(paragraph).join("")}

                  <table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:24px;">
                    <tr>
                      <td style="border-radius:999px;background:#0f172a;">
                        <a href="${safeActionHref}" style="display:inline-block;padding:14px 22px;font-size:14px;font-weight:800;line-height:1;color:#fffffe;text-decoration:none;border-radius:999px;">
                          ${safeActionLabel} &rarr;
                        </a>
                      </td>
                    </tr>
                  </table>

                  ${content.note ? `
                    <p style="margin:22px 0 0;font-size:13px;line-height:1.55;color:#64748b;">
                      ${escapeHtml(content.note)}
                    </p>
                  ` : ""}
                </div>
              </td>
            </tr>

            <tr>
              <td style="padding:18px 4px 0;text-align:center;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;">
                  Sent by Scout. Find creators that fit your brand.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendScoutEmail({
  to,
  subject,
  content,
  from = FROM,
  idempotencyKey,
}: {
  to: string;
  subject: string;
  content: EmailContent;
  from?: string;
  /** Resend sends at most one email per key within 24 hours. */
  idempotencyKey?: string;
}) {
  // Resend reports failures in `error` instead of throwing. Throw, so a refused
  // email shows up in the logs and as a failed webhook rather than vanishing.
  const { error } = await resend.emails.send({
    from,
    to,
    subject,
    html: renderEmail(content),
    text: textFallback(content),
  }, idempotencyKey ? { idempotencyKey } : undefined);
  // Same key, newer wording: the first version already went out.
  if (error?.name === "invalid_idempotent_request") return;
  if (error) {
    console.error(`[email] Resend refused "${subject}":`, error.name, error.message);
    throw new Error(`Email not sent: ${error.message}`);
  }
}

export async function sendWelcomeEmail(to: string, brandName?: string, role: "creator" | "business" = "business") {
  if (role === "creator") {
    await sendScoutEmail({
      to,
      from: CREATOR_FROM,
      subject: `Welcome to ${CREATOR_FROM_NAME}`,
      content: {
        preheader: "Your Scout creator account is ready.",
        eyebrow: "Welcome",
        title: "Welcome to Scout",
        body: [
          "Your creator account is set up. Finish your profile so businesses can see your platforms, categories, and best work.",
          "Then browse campaigns from local businesses and send a short pitch for the ones you love.",
        ],
        action: {
          label: "Find campaigns",
          href: `${APP_ORIGIN}/creator`,
        },
        note: "Questions? Reply to this email and we will help.",
      },
    });
    return;
  }

  const safeBrandName = brandName?.trim();
  const title = safeBrandName ? `${safeBrandName} is ready for Scout` : "Welcome to Scout";

  await sendScoutEmail({
    to,
    subject: `Welcome to ${FROM_NAME}`,
    content: {
      preheader: "Your Scout business account is ready.",
      eyebrow: "Welcome",
      title,
      body: [
        "Your account is set up. You can create campaigns, review creator applications, and keep every collaboration in one place.",
        "Start with a clear brief: deliverables, compensation, timeline, and the kind of creator who fits your brand.",
      ],
      action: {
        label: "Go to dashboard",
        href: `${APP_ORIGIN}/dashboard`,
      },
      note: "Questions? Reply to this email and we will help.",
    },
  });
}

/** "Maya", "Maya and Sam", "Maya, Sam and 3 more". */
function listNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "";
  const shown = names.length <= 3 ? names.slice(0, -1) : names.slice(0, 2);
  const last = names.length <= 3 ? names.at(-1) : `${names.length - 2} more`;
  return `${shown.join(", ")} and ${last}`;
}

/** One email for every applicant since the last one, across all campaigns. */
export async function sendApplicationsEmail({
  to,
  campaigns,
  url,
  idempotencyKey,
}: {
  to: string;
  campaigns: { title: string; names: string[] }[];
  url: string;
  idempotencyKey?: string;
}) {
  const total = campaigns.reduce((sum, c) => sum + c.names.length, 0);
  const single = campaigns.length === 1 ? campaigns[0] : null;
  const headline = total === 1 ? `${campaigns[0].names[0]} applied` : `${total} new applicants`;

  await sendScoutEmail({
    to,
    subject: single ? `${headline} ${total === 1 ? "to" : "for"} "${single.title}"` : `${headline} on Scout`,
    idempotencyKey,
    content: {
      preheader: campaigns.map((c) => `${c.title}: ${listNames(c.names)}`).join(" · "),
      eyebrow: total === 1 ? "New application" : "New applications",
      title: headline,
      body: [
        ...campaigns.map((c) => `${listNames(c.names)} applied to "${c.title}".`),
        `Review ${total === 1 ? "their profile and pitch" : "their profiles and pitches"}, then start a chat with ${total === 1 ? "them if they're a" : "anyone who's a"} good fit.`,
      ],
      action: { label: total === 1 ? "Review application" : "Review applicants", href: url },
      note: "We group new applicants into one email, at most once a day. Open Scout any time to see the latest.",
    },
  });
}

/** One email per chat, covering everything unread. */
export async function sendMessageEmail({
  to,
  senderName,
  messagePreview,
  chatUrl,
  unreadCount = 1,
  recipientRole = "business",
  idempotencyKey,
}: {
  to: string;
  /** Creator name or brand name of whoever sent the messages. */
  senderName: string;
  /** The latest unread message. */
  messagePreview: string;
  chatUrl: string;
  unreadCount?: number;
  recipientRole?: "creator" | "business";
  idempotencyKey?: string;
}) {
  const name = senderName.trim() || "Your collaborator";
  const text = messagePreview.trim();
  const preview = text.length > MESSAGE_PREVIEW_MAX ? `${text.slice(0, MESSAGE_PREVIEW_MAX).trimEnd()}...` : text;
  const what = unreadCount > 1 ? `${unreadCount} messages` : "a message";

  await sendScoutEmail({
    to,
    from: recipientRole === "creator" ? CREATOR_FROM : FROM,
    subject: `${name} sent you ${what}`,
    idempotencyKey,
    content: {
      preheader: preview ? `${name}: ${preview}` : `${name} sent you ${what}.`,
      eyebrow: unreadCount > 1 ? "Unread messages" : "Unread message",
      title: `${name} sent you ${what}`,
      body: [
        preview ? `${unreadCount > 1 ? "Latest: " : ""}"${preview}"` : "It's waiting for you in Scout.",
        "Open the conversation to reply and keep the collaboration moving.",
      ],
      action: { label: "Open conversation", href: chatUrl },
      note: "We won't email you about this chat again until you've opened it.",
    },
  });
}

/** Sent to a creator when a business accepts their application. */
export async function sendMatchEmail({
  to,
  businessName,
  campaignTitle,
  chatUrl,
}: {
  to: string;
  businessName: string;
  campaignTitle: string;
  chatUrl: string;
}) {
  const safeBusinessName = businessName.trim() || "A business";
  const safeCampaignTitle = campaignTitle.trim() || "their campaign";

  await sendScoutEmail({
    to,
    from: CREATOR_FROM,
    subject: `${safeBusinessName} wants to collab with you`,
    content: {
      preheader: `${safeBusinessName} accepted your pitch for ${safeCampaignTitle}.`,
      eyebrow: "New collab",
      title: "You've been matched",
      body: [
        `${safeBusinessName} accepted your pitch for "${safeCampaignTitle}".`,
        "Say hi, confirm the deliverables and timeline, and get creating.",
      ],
      action: {
        label: "Open chat",
        href: chatUrl,
      },
      note: "You are receiving this because you applied to this campaign on Scout.",
    },
  });
}
