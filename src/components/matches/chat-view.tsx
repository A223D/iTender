"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createClient } from "@/utils/supabase/client";
import { openLiveChannel } from "@/lib/live-channel";
import { COMP_LABELS } from "@/lib/campaign-constants";
import {
  canMarkDelivered,
  canRate,
  collabBanner,
  deliveredUpdate,
  MATCH_STATUS_LABEL,
  needsCompletion,
  ratingUpdate,
  type MatchProgress,
  type MatchStatus,
} from "@/lib/collab";
import type { Role } from "@/lib/roles";
import { BrandAvatar } from "@/components/creator/brand-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreatorAvatar } from "@/components/ui/creator-avatar";
import { Sheet } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export type ChatMessage = {
  id: string;
  match_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export type ChatCampaign = {
  title: string | null;
  description: string | null;
  compensation_type: string | null;
  compensation_details: string | null;
} | null;

/** The other person in the conversation. */
export type ChatPartner = {
  kind: Role;
  name: string;
  photoUrl: string | null;
  /** Profile link (creator profile for businesses, brand page for creators). */
  href: string;
  external?: boolean;
};

export type ChatMatchInfo = MatchProgress & { id: string };

function MessageBubble({ msg, isMe }: { msg: ChatMessage; isMe: boolean }) {
  const [showTime, setShowTime] = useState(false);
  const time = new Date(msg.created_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

  return (
    <div className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
      <button
        type="button"
        onClick={() => setShowTime((v) => !v)}
        className={cn(
          "max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-left text-[15px] leading-relaxed transition-opacity focus:outline-none sm:text-sm",
          isMe ? "rounded-br-sm bg-fg text-on-fg" : "rounded-bl-sm border border-line bg-tile text-fg",
          msg.id.startsWith("temp-") && "opacity-40",
        )}
      >
        {msg.content}
      </button>
      {showTime ? <p className="mt-1 px-1 text-[10px] text-fg-subtle">{time}</p> : null}
    </div>
  );
}

function CampaignBrief({ campaign }: { campaign: ChatCampaign }) {
  const [open, setOpen] = useState(false);
  if (!campaign) return null;

  return (
    <div className="border-b border-line bg-surface">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between px-4 py-2.5 text-left"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-xs" aria-hidden>📣</span>
          <span className="truncate text-xs font-semibold text-fg-muted">{campaign.title ?? "Campaign brief"}</span>
        </span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-fg-subtle transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M2 4l4 4 4-4" />
        </svg>
      </button>

      {open ? (
        <div className="border-t border-line px-4 pb-3 pt-2">
          {campaign.description ? <p className="line-clamp-4 text-xs leading-relaxed text-fg-muted">{campaign.description}</p> : null}
          {campaign.compensation_type ? (
            <p className="mt-1.5 text-xs font-semibold text-brand-fg">
              {COMP_LABELS[campaign.compensation_type] ?? campaign.compensation_type}
              {campaign.compensation_details ? ` · ${campaign.compensation_details}` : ""}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Stars({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Rating" className="flex justify-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className="flex h-12 w-12 items-center justify-center rounded-xl text-3xl transition-transform active:scale-90"
        >
          <span className={n <= value ? "text-warning" : "text-line-strong"}>★</span>
        </button>
      ))}
    </div>
  );
}

/** Delivery + rating controls ("collab" progress) for either side. */
function CollabBar({
  viewer,
  match,
  onChange,
}: {
  viewer: Role;
  match: ChatMatchInfo;
  onChange: (next: Partial<ChatMatchInfo>) => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [rateOpen, setRateOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const banner = collabBanner(viewer, match);
  const showDeliver = canMarkDelivered(viewer, match);
  const showRate = canRate(viewer, match);
  if (!banner && !showDeliver && !showRate) return null;

  async function markDelivered() {
    setBusy(true);
    setError(null);
    const update = deliveredUpdate();
    const { error: dbError } = await createClient().from("matches").update(update).eq("id", match.id);
    setBusy(false);
    if (dbError) return setError("Couldn't update. Please try again.");
    onChange(update as Partial<ChatMatchInfo>);
    setConfirmOpen(false);
  }

  async function submitRating() {
    if (!stars) return setError("Choose a rating.");
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const update = ratingUpdate(viewer, match, stars);
    const { error: dbError } = await supabase.from("matches").update(update).eq("id", match.id);
    if (dbError) {
      setBusy(false);
      return setError("Couldn't save your rating. Please try again.");
    }
    // Re-read: the other side may have rated since this screen loaded.
    const { data: fresh } = await supabase
      .from("matches")
      .select("status, creator_rating, business_rating")
      .eq("id", match.id)
      .single();
    let next: Partial<ChatMatchInfo> = { ...update, ...(fresh ?? {}) };
    if (fresh && needsCompletion(fresh)) {
      await supabase.from("matches").update({ status: "completed" }).eq("id", match.id);
      next = { ...next, status: "completed" };
    }
    setBusy(false);
    onChange(next);
    setRateOpen(false);
  }

  return (
    <div className="flex flex-col gap-2 border-b border-line bg-canvas-subtle px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
        <Badge tone={match.status === "completed" ? "success" : match.status === "delivered" ? "accent" : "neutral"} size="sm" className="shrink-0">
          {MATCH_STATUS_LABEL[(match.status as MatchStatus) ?? "active"] ?? "In progress"}
        </Badge>
        {banner ? <p className="min-w-0 flex-1 text-xs leading-snug text-fg-muted">{banner}</p> : null}
      </div>
      {showDeliver || showRate ? (
        <div className="flex gap-2">
          {showDeliver ? (
            <Button size="sm" className="flex-1 sm:flex-none" onClick={() => { setError(null); setConfirmOpen(true); }}>
              Mark delivered
            </Button>
          ) : null}
          {showRate ? (
            <Button size="sm" variant="brand" className="flex-1 sm:flex-none" onClick={() => { setError(null); setRateOpen(true); }}>
              Rate
            </Button>
          ) : null}
        </div>
      ) : null}

      <Sheet
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Mark as delivered?"
        description="Let the business know your content is done. They'll review it and you'll both rate the collab."
      >
        {error ? <p role="alert" className="mb-3 text-sm text-danger">{error}</p> : null}
        <div className="flex gap-3">
          <Button variant="secondary" size="lg" onClick={() => setConfirmOpen(false)} className="flex-none">
            Cancel
          </Button>
          <Button size="lg" className="min-w-0 flex-1" onClick={markDelivered} disabled={busy}>
            {busy ? "Saving…" : "Yes, delivered"}
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={rateOpen}
        onOpenChange={setRateOpen}
        title={viewer === "creator" ? "Rate this business" : "Rate this creator"}
        description="Ratings help everyone on Scout find great collaborators."
      >
        <Stars value={stars} onChange={(n) => { setStars(n); setError(null); }} />
        {error ? <p role="alert" className="mt-3 text-center text-sm text-danger">{error}</p> : null}
        <Button size="lg" fullWidth className="mt-5" onClick={submitRating} disabled={busy || !stars}>
          {busy ? "Saving…" : "Submit rating"}
        </Button>
      </Sheet>
    </div>
  );
}

export function ChatView({
  match: initialMatch,
  campaign,
  partner,
  viewer,
  userId,
  backHref,
  initialMessages,
}: {
  match: ChatMatchInfo;
  campaign: ChatCampaign;
  partner: ChatPartner;
  viewer: Role;
  userId: string;
  backHref: string;
  initialMessages: ChatMessage[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const [match, setMatch] = useState<ChatMatchInfo>(initialMatch);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  /** The match no longer exists: the other person deleted their account. */
  const [ended, setEnded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /** Server time of the newest message on screen (never this device's clock). */
  const newestRef = useRef(initialMessages.at(-1)?.created_at ?? null);

  // Only counts as read while the chat is actually visible: a chat left open in
  // a background tab must still show as unread, and still trigger an email.
  const markAsRead = useCallback(async () => {
    if (document.visibilityState !== "visible" || !newestRef.current) return;
    await supabase.from("match_reads").upsert({
      match_id: match.id,
      user_id: userId,
      last_read_at: newestRef.current,
    });
  }, [match.id, userId, supabase]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    bottomRef.current?.scrollIntoView({ behavior, block: "end" });
  }, []);

  useEffect(() => {
    // Refresh after marking read so unread badges in the surrounding layout clear.
    markAsRead().then(() => router.refresh());
    scrollToBottom("instant");

    const onVisible = () => {
      if (document.visibilityState === "visible") markAsRead().then(() => router.refresh());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [markAsRead, scrollToBottom, router]);

  useEffect(() => {
    const closeMessages = openLiveChannel(supabase, () => supabase
      .channel(`chat:${match.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `match_id=eq.${match.id}` },
        (payload) => {
          const msg = payload.new as ChatMessage;
          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            const tempIdx = prev.findIndex((m) => m.id.startsWith("temp-") && m.sender_id === msg.sender_id && m.content === msg.content);
            if (tempIdx !== -1) {
              const next = [...prev];
              next[tempIdx] = msg;
              return next;
            }
            return [...prev, msg];
          });
          newestRef.current = msg.created_at;
          markAsRead();
          scrollToBottom();
        },
      ));

    // Separate channel on purpose: if `matches` isn't enabled for Realtime,
    // Supabase rejects the whole channel, and messages must never depend on it.
    const closeProgress = openLiveChannel(supabase, () => supabase
      .channel(`collab:${match.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "matches", filter: `id=eq.${match.id}` },
        (payload) => {
          const row = payload.new as Partial<ChatMatchInfo>;
          setMatch((prev) => ({
            ...prev,
            status: row.status ?? prev.status,
            creator_rating: row.creator_rating ?? prev.creator_rating,
            business_rating: row.business_rating ?? prev.business_rating,
          }));
        },
      ));

    return () => {
      closeMessages();
      closeProgress();
    };
  }, [match.id, supabase, markAsRead, scrollToBottom]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  async function handleSend() {
    const text = input.trim();
    if (!text || sending) return;

    const tempId = `temp-${Date.now()}`;
    const tempMsg: ChatMessage = { id: tempId, match_id: match.id, sender_id: userId, content: text, created_at: new Date().toISOString() };

    setInput("");
    setSending(true);
    setSendError(null);
    setMessages((prev) => [...prev, tempMsg]);
    scrollToBottom();

    const { error } = await supabase.from("messages").insert({ match_id: match.id, sender_id: userId, content: text });

    if (error) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(text);
      const { data: stillThere, error: lookupError } = await supabase.from("matches").select("id").eq("id", match.id).maybeSingle();
      if (!lookupError && !stillThere) setEnded(true);
      else setSendError("Failed to send. Try again.");
    }
    setSending(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends on desktop; on touch keyboards Enter inserts a newline (send with the button).
    if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-2 border-b border-line bg-canvas-subtle px-2 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] sm:px-4">
        <Link
          href={backHref}
          className={cn("flex h-11 w-11 items-center justify-center rounded-xl text-fg-muted transition hover:bg-tile hover:text-fg", viewer === "business" && "lg:hidden")}
          aria-label="Back"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12.5 15l-5-5 5-5" />
          </svg>
        </Link>

        <Link
          href={partner.href}
          target={partner.external ? "_blank" : undefined}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 transition hover:opacity-80"
        >
          {partner.kind === "business" ? (
            <BrandAvatar name={partner.name} logoUrl={partner.photoUrl} size={36} />
          ) : (
            <CreatorAvatar name={partner.name} photoUrl={partner.photoUrl} size="sm" />
          )}
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-fg">{partner.name}</span>
            <span className="block text-xs text-fg-subtle">View profile</span>
          </span>
        </Link>
      </header>

      <CampaignBrief campaign={campaign} />
      <CollabBar viewer={viewer} match={match} onChange={(next) => setMatch((prev) => ({ ...prev, ...next }))} />

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {messages.length === 0 ? (
          <p className="mx-auto mt-10 max-w-[30ch] text-center text-sm leading-relaxed text-fg-subtle">
            {viewer === "creator"
              ? `You matched with ${partner.name}. Say hi and confirm the deliverables.`
              : `Say hi to ${partner.name} and share the details of the collab.`}
          </p>
        ) : null}
        <div className="space-y-2">
          {messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} isMe={msg.sender_id === userId} />
          ))}
        </div>
        <div ref={bottomRef} className="h-2" />
      </div>

      <div className="border-t border-line bg-canvas-subtle px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:px-4">
        {sendError ? <p role="alert" className="mb-2 text-center text-xs text-danger">{sendError}</p> : null}
        {ended ? (
          <p role="status" className="py-2 text-center text-sm leading-relaxed text-fg-muted">
            {partner.name} is no longer on Scout, so this chat has ended.{" "}
            <a href={backHref} className="font-semibold text-fg underline underline-offset-2">Back to chats</a>
          </p>
        ) : (
          <>
            <div className="flex items-end gap-2">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message…"
                aria-label="Message"
                className="field max-h-[120px] flex-1 resize-none py-2.5 text-base sm:text-sm"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim() || sending}
                aria-label="Send"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fg text-on-fg transition hover:opacity-80 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sending ? (
                  <Spinner className="h-4 w-4" />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M14 2L2 8l5 2 2 5 5-13z" />
                  </svg>
                )}
              </button>
            </div>
            <div className="mt-2 hidden items-center gap-3 font-mono text-[10px] text-fg-subtle lg:flex">
              <span><kbd className="kbd">Enter</kbd> send</span>
              <span><kbd className="kbd">Shift+Enter</kbd> newline</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
