import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { sendWelcomeEmail } from "@/lib/email";
import { isRole, ROLE_CONFLICT_ERROR } from "@/lib/roles";
import { createClient } from "@/utils/supabase/server";
import { postSignInPath, signInUser } from "@/lib/user-auth";

/**
 * OAuth / magic-link return. `?role=creator|business` carries the role picked
 * on the sign-in page (absent for plain "sign in").
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requested = searchParams.get("role");
  const requestedRole = isRole(requested) ? requested : null;

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    console.error("[auth/callback] Exchange error:", exchangeError.message);
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login?error=no_user`);
  }

  const result = await signInUser(supabase, user, requestedRole);

  // One role per email: refuse, sign out, and explain on /login.
  if (result.kind === "conflict") {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=${ROLE_CONFLICT_ERROR}&existing=${result.existingRole}`);
  }

  // Brand-new account: send the welcome email once (fire-and-forget, never block the redirect)
  if (result.kind === "ok" && result.isNewUser && user.email) {
    sendWelcomeEmail(user.email, undefined, result.role).catch((e) =>
      console.error("[auth/callback] welcome email failed:", e),
    );
  }

  return NextResponse.redirect(`${origin}${postSignInPath(result)}`);
}
