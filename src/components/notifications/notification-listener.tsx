"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { createClient } from "@/utils/supabase/client";
import { chatPathFor, isPitchMessage } from "@/lib/collab";
import { openLiveChannel } from "@/lib/live-channel";
import type { Role } from "@/lib/roles";

const MAX_TOASTS = 4;

// ── Audio ──────────────────────────────────────────────────────────────────────

function useNotificationAudio() {
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try { ctxRef.current = new AudioContext(); } catch { /* unavailable */ }
    return () => {
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
    };
  }, []);

  useEffect(() => {
    function resume() { ctxRef.current?.resume().catch(() => {}); }
    document.addEventListener("click", resume);
    document.addEventListener("keydown", resume);
    return () => {
      document.removeEventListener("click", resume);
      document.removeEventListener("keydown", resume);
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const ctx = ctxRef.current;
      if (!ctx || ctx.state !== "running") return;
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    }, 20_000);
    return () => clearInterval(id);
  }, []);

  function play() {
    const ctx = ctxRef.current;
    if (!ctx) return;
    function beep() {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.connect(gain);
      gain.connect(ctx!.destination);
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.1, ctx!.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx!.currentTime + 0.3);
      osc.start(ctx!.currentTime);
      osc.stop(ctx!.currentTime + 0.3);
    }
    if (ctx.state === "running") beep();
    else ctx.resume().then(beep).catch(() => {});
  }

  return play;
}

type NotificationType = "application" | "message" | "match";

const TOAST_COPY: Record<NotificationType, { icon: string; title: string; cta: string }> = {
  application: { icon: "💌", title: "New application", cta: "View applicants →" },
  message: { icon: "💬", title: "New message", cta: "Open chat →" },
  match: { icon: "🎉", title: "You've been matched", cta: "Open chat →" },
};

// ── Toast UI ───────────────────────────────────────────────────────────────────

function NotificationToast({
  id,
  message,
  type,
  href,
  onNavigate,
}: {
  id: string | number;
  message: string;
  type: NotificationType;
  href?: string;
  onNavigate?: () => void;
}) {
  const copy = TOAST_COPY[type];

  return (
    <div className="surface-raised relative flex w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-2xl">
      {/* Left accent bar */}
      <div className={`absolute left-0 top-0 h-full w-[3px] ${type === "message" ? "bg-brand-fg" : "bg-fg"}`} />

      {/* Body */}
      <div className="flex min-w-0 flex-1 items-start gap-3 py-4 pl-5 pr-4">
        {/* Icon badge */}
        <div
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-base bg-tile"
        >
          {copy.icon}
        </div>

        {/* Text */}
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold leading-snug text-fg">
            {copy.title}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-fg-muted">{message}</p>
          {href ? (
            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                toast.dismiss(id);
              }}
              className="-mb-2 mt-1 min-h-9 text-xs font-semibold text-fg-muted transition-opacity hover:opacity-70"
            >
              {copy.cta}
            </button>
          ) : null}
        </div>
      </div>

      {/* Dismiss */}
      <button
        type="button"
        onClick={() => toast.dismiss(id)}
        aria-label="Dismiss"
        className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-tile hover:text-fg"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M1 1l8 8M9 1L1 9" />
        </svg>
      </button>
    </div>
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

/**
 * Live sound + toast for new messages (both roles), new applications
 * (business) and new matches (creator). Mounted once in every signed-in
 * layout, so it runs on every page, including inside a chat.
 */
export function NotificationListener({ userId, role }: { userId: string; role: Role }) {
  const supabase = createClient();
  const play = useNotificationAudio();
  const router = useRouter();
  const pathname = usePathname();

  const pathnameRef = useRef(pathname);
  useEffect(() => { pathnameRef.current = pathname; }, [pathname]);

  // Track active toast IDs so we can enforce the MAX_TOASTS cap
  const toastIdsRef = useRef<(string | number)[]>([]);

  function showToast({
    message,
    type,
    href,
  }: {
    message: string;
    type: NotificationType;
    href?: string;
  }) {
    play();

    // Dismiss oldest if at cap
    if (toastIdsRef.current.length >= MAX_TOASTS) {
      toast.dismiss(toastIdsRef.current[0]);
      toastIdsRef.current = toastIdsRef.current.slice(1);
    }

    const id = `notif-${Date.now()}-${Math.random()}`;
    toastIdsRef.current.push(id);

    toast.custom(
      (t) => (
        <NotificationToast
          id={t}
          message={message}
          type={type}
          href={href}
          onNavigate={href ? () => router.push(href) : undefined}
        />
      ),
      {
        id,
        // On phones the bottom belongs to the tab bar / message box, so show at the top and clear away.
        ...(window.innerWidth < 1024
          ? { position: "top-center" as const, duration: 10_000 }
          : { duration: Infinity }),
        onDismiss: () => {
          toastIdsRef.current = toastIdsRef.current.filter((i) => i !== id);
        },
        onAutoClose: () => {
          toastIdsRef.current = toastIdsRef.current.filter((i) => i !== id);
        },
      },
    );
  }

  // ── New applications (business) ──────────────────────────────────────────
  useEffect(() => {
    if (role !== "business") return;
    return openLiveChannel(supabase, () => supabase
      .channel(`notify-swipes:${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "swipes" }, async (payload) => {
        const row = payload.new as { direction?: string; creator_id?: string; campaign_id?: string };
        if (row.direction !== "right" || !row.campaign_id || !row.creator_id) return;

        const [{ data: creator }, { data: campaign }] = await Promise.all([
          supabase.from("users").select("name").eq("id", row.creator_id).single(),
          supabase.from("campaigns").select("title, business_id").eq("id", row.campaign_id).single(),
        ]);
        if (campaign?.business_id !== userId) return;

        showToast({
          message: `${creator?.name ?? "A creator"} applied to your campaign${campaign.title ? ` "${campaign.title}"` : ""}`,
          type: "application",
          href: `/campaigns/${row.campaign_id}`,
        });
        router.refresh();
      }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, role]);

  // ── New matches (creator) ────────────────────────────────────────────────
  // Own channel: needs `matches` enabled for Realtime, and an invalid listener
  // would take every other listener on the same channel down with it.
  useEffect(() => {
    if (role !== "creator") return;
    return openLiveChannel(supabase, () => supabase
      .channel(`notify-matches:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "matches", filter: `creator_id=eq.${userId}` },
        async (payload) => {
          const row = payload.new as { id: string; business_id: string };
          const { data: brand } = await supabase
            .from("business_profiles")
            .select("brand_name")
            .eq("user_id", row.business_id)
            .single();
          showToast({
            message: `${brand?.brand_name ?? "A business"} accepted your pitch`,
            type: "match",
            href: chatPathFor("creator", row.id),
          });
          router.refresh();
        },
      ));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, role]);

  // ── New messages (both roles) ────────────────────────────────────────────
  useEffect(() => {
    return openLiveChannel(supabase, () => supabase
      .channel(`notify-messages:${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, async (payload) => {
        const row = payload.new as { sender_id?: string; match_id?: string; created_at?: string };
        if (!row.match_id || !row.sender_id || row.sender_id === userId) return;

        const { data: match } = await supabase
          .from("matches")
          .select("business_id, creator_id, created_at")
          .eq("id", row.match_id)
          .single();
        if (!match || (role === "business" ? match.business_id : match.creator_id) !== userId) return;
        if (isPitchMessage(row.created_at, match.created_at)) return;

        const href = chatPathFor(role, row.match_id);
        // Already reading this chat: the message is on screen, so just ping.
        if (pathnameRef.current === href) {
          play();
          return;
        }

        const { data: sender } =
          role === "business"
            ? await supabase.from("users").select("name").eq("id", row.sender_id).single()
            : await supabase.from("business_profiles").select("name:brand_name").eq("user_id", row.sender_id).single();
        showToast({
          message: `${sender?.name ?? (role === "business" ? "A creator" : "A business")} sent you a message`,
          type: "message",
          href,
        });
        router.refresh(); // unread badges and chat lists
      }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, role]);

  return null;
}
