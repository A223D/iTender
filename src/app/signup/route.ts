import { NextResponse } from "next/server";

import { signupDestination } from "@/lib/launch";

// App open → business sign-in. Waitlist mode → the external sign-up form.
export function GET(request: Request) {
  return NextResponse.redirect(new URL(signupDestination(), request.url), 307);
}
