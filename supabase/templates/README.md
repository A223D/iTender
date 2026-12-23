# Sign-in code emails

Scout signs people in with a 6-digit code (`signInWithOtp` + `verifyOtp`). Supabase sends
these emails, so the templates live in the Supabase dashboard, not in the app:
Authentication → Emails → Templates.

| Template | Used for | Subject | Body |
|---|---|---|---|
| Magic Link | existing accounts | `{{ .Token }} is your Scout code` | [magic-link.html](magic-link.html) |
| Confirm signup | first sign-in of a new email | `{{ .Token }} is your Scout code` | [confirm-signup.html](confirm-signup.html) |

Why this shape: Gmail (and iOS/Android notifications) offer "Copy code" when an email is
short, says "verification code", and shows one clearly separated code. Putting the code first
in the subject makes it visible in the notification itself. Keep the body free of links and
of other numbers, so the code is the only candidate.

Delivery: set Authentication → Emails → SMTP Settings to Resend (host `smtp.resend.com`,
port 465, user `resend`, password = a Resend API key, sender on `mail.getscout.now`).
Supabase's built-in mailer only allows a few emails per hour and is meant for testing.
