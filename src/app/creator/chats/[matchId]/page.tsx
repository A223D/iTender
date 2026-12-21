import { redirect } from "next/navigation";

import { ChatView, type ChatCampaign, type ChatMessage } from "@/components/matches/chat-view";
import { requireRole } from "@/lib/session";

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

export default async function CreatorChatPage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  const { supabase, user } = await requireRole("creator");

  const [{ data: matchRaw }, { data: messagesRaw }] = await Promise.all([
    supabase
      .from("matches")
      .select(
        `id, status, creator_rating, business_rating, business_id,
         campaigns(title, description, compensation_type, compensation_details),
         business:users!matches_business_id_fkey(name, business_profiles(brand_name, logo_url))`,
      )
      .eq("id", matchId)
      .eq("creator_id", user.id)
      .single(),
    supabase
      .from("messages")
      .select("id, match_id, sender_id, content, created_at")
      .eq("match_id", matchId)
      .order("created_at", { ascending: true }),
  ]);

  if (!matchRaw) redirect("/creator/chats");

  const business = one(matchRaw.business as unknown as { name?: string; business_profiles?: unknown } | null);
  const bp = one(business?.business_profiles as { brand_name?: string; logo_url?: string | null } | null);

  return (
    // Full-height on phones: the tab bar is hidden on chat routes (see CreatorShell).
    <div className="flex h-[100dvh] flex-col lg:h-screen">
      <ChatView
        viewer="creator"
        userId={user.id}
        backHref="/creator/chats"
        match={{
          id: matchRaw.id,
          status: matchRaw.status ?? "active",
          creator_rating: matchRaw.creator_rating ?? null,
          business_rating: matchRaw.business_rating ?? null,
        }}
        campaign={one(matchRaw.campaigns as unknown as ChatCampaign | ChatCampaign[])}
        partner={{
          kind: "business",
          name: bp?.brand_name?.trim() || business?.name || "Business",
          photoUrl: bp?.logo_url ?? null,
          href: `/creator/brands/${matchRaw.business_id}`,
        }}
        initialMessages={(messagesRaw ?? []) as ChatMessage[]}
      />
    </div>
  );
}
