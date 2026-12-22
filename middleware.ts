import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { PRODUCTION_URL } from "@/lib/app-config";

// Signed-in only. Which *role* may use each area is enforced in the layouts (src/lib/session.ts).
const PROTECTED_ROUTES = [
  "/dashboard",
  "/campaigns",
  "/onboarding",
  "/matches",
  "/creators",
  "/creator",
  "/settings",
  "/welcome",
];

export async function middleware(request: NextRequest) {
  // One public address: send production traffic on *.vercel.app to the real domain.
  if (process.env.VERCEL_ENV === "production" && request.nextUrl.hostname.endsWith(".vercel.app")) {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, PRODUCTION_URL);
    return NextResponse.redirect(url, 308);
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: always use getUser() not getSession() — getUser validates the JWT server-side
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected = PROTECTED_ROUTES.some((route) => request.nextUrl.pathname.startsWith(route));

  if (isProtected && !user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Signed-in users skip the login page; /home routes them by role.
  if (request.nextUrl.pathname === "/login" && user) {
    return NextResponse.redirect(new URL("/home", request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
