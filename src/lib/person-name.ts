/**
 * A database trigger creates the `users` row at sign-up with the part of the
 * email before "@" as `name`. That is a placeholder, not a name anyone chose,
 * so it must not be prefilled as "Full name" or shown to other people.
 */
export function isPlaceholderName(name: string | null | undefined, email: string | null | undefined): boolean {
  const n = name?.trim().toLowerCase();
  if (!n) return true;
  const e = email?.trim().toLowerCase();
  return !!e && (n === e || n === e.split("@")[0]);
}

/** The person's name, or `fallback` when only the sign-up placeholder is stored. */
export function realName(name: string | null | undefined, email: string | null | undefined, fallback = ""): string {
  return isPlaceholderName(name, email) ? fallback : name!.trim();
}
