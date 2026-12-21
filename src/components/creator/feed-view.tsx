"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { CreatorCampaignCard } from "@/components/creator/campaign-card";
import { availableCategories, filterByCategory, isForYou, type FeedCampaign } from "@/lib/feed";
import { createClient } from "@/utils/supabase/client";
import { cn } from "@/lib/utils";

export function FeedView({ campaigns, preferredCategories }: { campaigns: FeedCampaign[]; preferredCategories: string[] }) {
  const router = useRouter();
  const [category, setCategory] = useState<string | null>(null);
  const categories = useMemo(() => availableCategories(campaigns), [campaigns]);
  const visible = filterByCategory(campaigns, category);

  // New campaigns appear without a manual refresh (one channel, refetch on insert).
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("creator-feed")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "campaigns" }, () => router.refresh())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [router]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4">
      {categories.length > 1 ? (
        <div className="-mx-4 mb-4 overflow-x-auto px-4 [scrollbar-width:none]" role="tablist" aria-label="Filter by category">
          <div className="flex w-max gap-2">
            {[null, ...categories].map((c) => (
              <button
                key={c ?? "all"}
                type="button"
                role="tab"
                aria-selected={category === c}
                onClick={() => setCategory(c)}
                className={cn(
                  "min-h-10 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors",
                  category === c ? "border-fg bg-fg text-on-fg" : "border-line bg-surface text-fg-muted hover:text-fg",
                )}
              >
                {c ?? "All"}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="surface mt-6 rounded-card px-6 py-14 text-center">
          <p className="text-lg font-semibold text-fg">{campaigns.length ? "Nothing in this category yet" : "You're all caught up"}</p>
          <p className="mx-auto mt-2 max-w-[32ch] text-sm leading-relaxed text-fg-muted">
            {campaigns.length
              ? "Try another category, or check back soon."
              : "You've seen every live campaign. New ones show up here automatically."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {visible.map((c) => (
            <li key={c.id}>
              <CreatorCampaignCard campaign={c} forYou={isForYou(c, preferredCategories)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
