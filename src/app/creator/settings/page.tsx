import { PageHeader } from "@/components/layout/app-shell";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { requireRole } from "@/lib/session";

export default async function CreatorSettingsPage() {
  const { supabase, user } = await requireRole("creator");
  const { data: userRow } = await supabase.from("users").select("name, created_at").eq("id", user.id).single();

  const name = (userRow as { name?: string } | null)?.name?.trim() || user.email || "your account";
  const createdAt = (userRow as { created_at?: string } | null)?.created_at;
  const memberSince = createdAt ? new Date(createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null;

  return (
    <>
      <PageHeader title="Settings" backHref="/creator/profile" />
      <div className="mx-auto w-full max-w-3xl space-y-8 px-4 pb-10 pt-6">
        <section className="surface space-y-1 rounded-card p-5">
          <p className="eyebrow">Account</p>
          <p className="break-all text-sm font-semibold text-fg">{user.email}</p>
          <p className="text-sm text-fg-muted">Creator account{memberSince ? ` · member since ${memberSince}` : ""}</p>
          <div className="pt-3 lg:hidden">
            <SignOutButton className="min-h-11 rounded-xl border border-line px-4 text-sm font-semibold text-fg-muted transition hover:border-line-strong hover:text-fg" />
          </div>
        </section>

        <section className="surface rounded-card border-danger/25 p-5">
          <p className="eyebrow text-danger">Danger zone</p>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Deleting your account removes your profile, applications and chats. Each email can be a creator or a business; deleting is also how you switch to a business account.
          </p>
          <DeleteAccountForm userId={user.id} confirmText={name} role="creator" />
        </section>
      </div>
    </>
  );
}
