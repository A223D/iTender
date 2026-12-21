"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createServiceClient } from "@/utils/supabase/service";
import { executeUserDeletion } from "@/lib/delete-user";
import { AdminUserSearch } from "./search";
import { buttonVariants } from "@/components/ui/button";

// ── Server Actions ─────────────────────────────────────────────────────────────

async function authenticateAdmin(formData: FormData) {
  "use server";
  const secret = formData.get("secret")?.toString() ?? "";
  const cookieStore = await cookies();
  if (secret === process.env.ADMIN_SECRET) {
    cookieStore.set("admin_session", process.env.ADMIN_SECRET!, {
      httpOnly: true,
      sameSite: "strict",
      maxAge: 3600,
      path: "/admin",
    });
  }
  redirect("/admin/users");
}

async function searchUser(email: string) {
  "use server";
  const service = createServiceClient();
  const { data } = await service
    .from("users")
    .select("id, name, role, created_at, email")
    .ilike("email", email.trim())
    .limit(1)
    .single();
  return data ?? null;
}

async function deleteUserAsAdmin(userId: string) {
  "use server";
  return executeUserDeletion(userId);
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const [cookieStore, params] = await Promise.all([cookies(), searchParams]);
  const session = cookieStore.get("admin_session");
  const isAuthenticated =
    session && session.value === process.env.ADMIN_SECRET;
  const hasError = (await params)?.error === "invalid";

  if (!isAuthenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-tile text-sm font-bold text-fg">
              S
            </div>
            <div>
              <p className="text-lg font-semibold text-fg">Admin Access</p>
              <p className="mt-1 text-sm text-fg-subtle">Enter the admin secret to continue</p>
            </div>
          </div>

          <form action={authenticateAdmin} className="space-y-4">
            <input
              type="password"
              name="secret"
              autoFocus
              placeholder="Admin secret"
              className="field w-full text-sm"
            />
            {hasError ? (
              <p className="rounded-xl bg-danger/[0.07] px-4 py-2.5 text-sm text-danger">
                Incorrect secret. Try again.
              </p>
            ) : null}
            <button
              type="submit"
              className={buttonVariants({ shape: "rounded", size: "lg", fullWidth: true })}
            >
              Continue →
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-12">
      <div className="mx-auto max-w-xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-line bg-tile text-xs font-bold text-fg">
            S
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold text-fg">User Management</h1>
          <p className="mt-1 text-sm text-fg-subtle">Search for an account and delete all associated data.</p>
        </div>

        <div className="surface rounded-3xl p-6 sm:p-8">
          <AdminUserSearch
            searchUser={searchUser}
            deleteUser={deleteUserAsAdmin}
          />
        </div>

        <p className="mt-6 text-center text-xs text-fg-subtle">
          Deletions are permanent and cannot be undone.
        </p>
      </div>
    </main>
  );
}

