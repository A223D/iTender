import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ScoutMark } from "@/components/ui/scout-logo";
import { createClient } from "@/utils/supabase/server";
import { isRole } from "@/lib/roles";
import { NO_INDEX_METADATA } from "@/lib/seo";
import { chooseRole } from "./actions";

export const metadata: Metadata = { ...NO_INDEX_METADATA, title: "Welcome" };

const OPTIONS = [
  { role: "creator", title: "I'm a creator", text: "Find paid collabs with local businesses, pitch in seconds, and chat once you match." },
  { role: "business", title: "I'm a business", text: "Post campaigns, review creators who apply, and manage every collab in one place." },
] as const;

export default async function WelcomePage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: row } = await supabase.from("users").select("role").eq("id", user.id).single();
  if (isRole((row as { role?: string } | null)?.role)) redirect("/home");

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <ScoutMark size={40} />
          <h1 className="text-2xl font-bold tracking-tight text-fg">How will you use Scout?</h1>
          <p className="max-w-[34ch] text-sm leading-6 text-fg-muted">
            Each email can be a creator or a business account, not both. You can only change this by deleting your account.
          </p>
        </div>
        <form action={chooseRole} className="grid gap-3">
          {OPTIONS.map((o) => (
            <button
              key={o.role}
              type="submit"
              name="role"
              value={o.role}
              className="surface flex min-h-[96px] flex-col items-start gap-1 rounded-card p-5 text-left transition-colors hover:border-accent/50"
            >
              <span className="text-lg font-semibold text-fg">{o.title}</span>
              <span className="text-sm leading-relaxed text-fg-muted">{o.text}</span>
            </button>
          ))}
        </form>
      </div>
    </main>
  );
}
