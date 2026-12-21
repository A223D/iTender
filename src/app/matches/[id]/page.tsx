import { redirect } from "next/navigation";

import { ChatView, type ChatCampaign, type ChatMessage } from "@/components/matches/chat-view";
import { requireRole } from "@/lib/session";
import { type RawCreatorJoin, extractProfilePhoto } from "@/types/models";

export default async function ChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user } = await requireRole("business");

  const [{ data: matchRaw }, { data: messagesRaw }] = await Promise.all([
    supabase
      .from("matches")
      .select(
        `id, status, creator_rating, business_rating,
         campaigns(title, description, compensation_type, compensation_details),
         creator:users!matches_creator_id_fkey(
           id, name, avatar_url,
           creator_profiles(profile_photo_url)
         )`,
      )
      .eq("id", id)
      .eq("business_id", user.id)
      .single(),
    supabase
      .from("messages")
      .select("id, match_id, sender_id, content, created_at")
      .eq("match_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (!matchRaw) redirect("/matches");

  // Flatten nested creator_profiles (may be array or object depending on Supabase join)
  const creator = matchRaw.creator as unknown as RawCreatorJoin | null;

  return (
    <ChatView
      viewer="business"
      userId={user.id}
      backHref="/matches"
      match={{
        id: matchRaw.id,
        status: matchRaw.status ?? "active",
        creator_rating: matchRaw.creator_rating ?? null,
        business_rating: matchRaw.business_rating ?? null,
      }}
      campaign={matchRaw.campaigns as unknown as ChatCampaign}
      partner={{
        kind: "creator",
        name: creator?.name ?? "Creator",
        photoUrl: creator ? (extractProfilePhoto(creator) ?? creator.avatar_url) : null,
        href: creator ? `/creators/${creator.id}` : "/matches",
        external: true,
      }}
      initialMessages={(messagesRaw ?? []) as ChatMessage[]}
    />
  );
}
