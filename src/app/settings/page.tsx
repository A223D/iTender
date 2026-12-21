import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandAvatar } from "@/components/creator/brand-avatar";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { HeaderSignOut, PageHeader } from "@/components/layout/app-shell";
import { createClient } from "@/utils/supabase/server";

export default async function SettingsPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: userRow }] = await Promise.all([
    supabase.from("business_profiles").select("brand_name, logo_url, website_url, industry").eq("user_id", user.id).single(),
    supabase.from("users").select("name, city, created_at").eq("id", user.id).single(),
  ]);

  if (!profile) redirect("/onboarding/business");

  const memberSince = userRow?.created_at
    ? new Date(userRow.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : null;

  return (
    <>
      <PageHeader title="Profile" action={<HeaderSignOut />} />
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6">

        {/* Profile summary */}
        <section className="mb-10">
          <h2 className="mb-4 font-display text-base font-semibold text-fg">Brand profile</h2>
          <div className="surface overflow-hidden rounded-2xl">
            <div className="flex items-center gap-4 border-b border-line px-5 py-5">
              <BrandAvatar name={profile.brand_name} logoUrl={profile.logo_url} size={56} />
              <div>
                <p className="font-semibold text-fg">{profile.brand_name}</p>
                {profile.industry ? <p className="text-sm text-fg-muted">{profile.industry}</p> : null}
              </div>
              <Link
                href="/onboarding/business"
                className="ml-auto rounded-xl border border-line px-3 py-1.5 text-xs font-semibold text-fg-muted transition hover:border-line-strong hover:text-fg"
              >
                Edit profile
              </Link>
            </div>

            <div className="divide-y divide-line">
              {[
                { label: "Email", value: user.email },
                { label: "City", value: userRow?.city ?? null },
                { label: "Website", value: profile.website_url ?? null },
                { label: "Member since", value: memberSince },
              ].map(({ label, value }) =>
                value ? (
                  <div key={label} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <span className="text-xs font-semibold text-fg-muted">{label}</span>
                    <span className="min-w-0 break-all text-right text-sm text-fg-muted">{value}</span>
                  </div>
                ) : null,
              )}
            </div>
          </div>
        </section>

        {/* Danger Zone */}
        <section>
          <h2 className="mb-4 font-display text-base font-semibold text-fg">Danger zone</h2>
          <div className="surface rounded-2xl px-6 py-6">
            <p className="font-semibold text-fg-muted">Delete account</p>
            <p className="mt-1 text-sm leading-relaxed text-fg-muted">
              Permanently delete your brand profile, all campaigns, creator matches, messages,
              and uploaded files. Your login access will be removed. This cannot be undone.
            </p>
            <DeleteAccountForm userId={user.id} confirmText={profile.brand_name} role="business" />
          </div>
        </section>

      </div>
    </>
  );
}
