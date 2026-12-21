import { requireRole } from "@/lib/session";

export default async function BusinessOnboardingLayout({ children }: { children: React.ReactNode }) {
  // Business-only: creators are sent to their own home.
  await requireRole("business");
  return children;
}
