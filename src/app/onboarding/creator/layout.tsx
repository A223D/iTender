import { requireRole } from "@/lib/session";

export default async function CreatorOnboardingLayout({ children }: { children: React.ReactNode }) {
  // Creator-only: businesses are sent to their own home.
  await requireRole("creator");
  return children;
}
