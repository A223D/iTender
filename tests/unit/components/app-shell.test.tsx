import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const path = vi.hoisted(() => ({ current: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.current, useRouter: () => ({}) }));
vi.mock("@/utils/supabase/client", () => ({ createClient: () => ({}) }));

import { activeTab, AppShell, hidesTabBar, isFullScreen } from "@/components/layout/app-shell";
import type { Role } from "@/lib/roles";

const render = (role: Role) =>
  renderToStaticMarkup(
    <AppShell role={role} identity={{ name: "Bloom Cafe", photoUrl: null }} unreadCount={12}>
      <p>page</p>
    </AppShell>,
  );
const hrefs = (markup: string) => [...new Set([...markup.matchAll(/href="([^"]+)"/g)].map((m) => m[1]))];

describe("AppShell", () => {
  beforeEach(() => { path.current = "/"; });

  it("gives each role its own three tabs and never links into the other area", () => {
    expect(hrefs(render("creator"))).toEqual(["/creator", "/creator/chats", "/creator/profile"]);
    expect(hrefs(render("business"))).toEqual(["/dashboard", "/matches", "/settings"]);
  });

  it.each(["creator", "business"] as const)("shows %s who they are, unread chats and a way to sign out", (role) => {
    const markup = render(role);
    expect(markup).toContain("Bloom Cafe");
    expect(markup).toContain("Sign out");
    expect(markup).toContain("9+");
  });

  it("leaves full-screen flows alone", () => {
    path.current = "/campaigns/new";
    expect(render("business")).toBe("<p>page</p>");
    expect(isFullScreen("/campaigns/abc")).toBe(false);
  });

  it("marks the section a page belongs to", () => {
    expect(activeTab("creator", "/creator/brands/1")).toBe("Discover");
    expect(activeTab("creator", "/creator/settings")).toBe("Profile");
    expect(activeTab("business", "/campaigns/1")).toBe("Campaigns");
    expect(activeTab("business", "/creators/1")).toBe("Campaigns");
    expect(activeTab("business", "/matches/1")).toBe("Chats");
  });

  it("hides the phone tab bar where the page owns the bottom edge", () => {
    for (const p of ["/creator/chats/abc", "/matches/abc", "/creator/campaigns/abc", "/creator/profile/edit"]) expect(hidesTabBar(p)).toBe(true);
    for (const p of ["/creator", "/creator/chats", "/creator/profile", "/matches", "/dashboard", "/campaigns/abc", "/settings"]) expect(hidesTabBar(p)).toBe(false);
  });
});
