import { LoginForm } from "@/components/auth/login-form";
import { isRole, ROLE_CONFLICT_ERROR } from "@/lib/roles";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; error?: string; existing?: string }>;
}) {
  const { role, error, existing } = await searchParams;

  return (
    <LoginForm
      initialRole={isRole(role) ? role : null}
      conflictRole={error === ROLE_CONFLICT_ERROR && isRole(existing) ? existing : null}
    />
  );
}
